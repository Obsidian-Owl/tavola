import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { runAsync } from "../src/cli.ts";
import type { GitHubApi } from "../src/github.ts";
import { field } from "../src/json.ts";
import { FINDING_FIELDS } from "../src/review.ts";
import { Fixture } from "./fixture.ts";

const REPO = "acme/tavola";
const HEAD = "a".repeat(40);
const BASE = "b".repeat(40);
const GATE = "export function gate(url: string) {\n  return fetch(url);\n}\n";

interface PullRequestOptions {
  readonly draft?: boolean;
  readonly fork?: boolean;
  readonly state?: string;
}

const pullRequest = (options: PullRequestOptions = {}): object => ({
  number: 7,
  state: options.state ?? "open",
  draft: options.draft ?? false,
  head: { sha: HEAD, repo: { full_name: options.fork === true ? "evil/tavola" : REPO } },
  base: { sha: BASE },
});

/** A fake GitHub API: fixed answers, and a log of each call. */
class FakeApi implements GitHubApi {
  readonly calls: { method: string; path: string; body?: object }[] = [];
  failReviewWithComments = false;
  reviews: object[] = [];
  jobs: object[] = [{ name: "review requested", conclusion: "success" }];
  readonly pullRequests: object[];
  readonly files: object[];
  readonly contents: Record<string, string>;

  constructor(pullRequests: object[], files: object[], contents: Record<string, string>) {
    this.pullRequests = pullRequests;
    this.files = files;
    this.contents = contents;
  }

  json(path: string): Promise<unknown> {
    this.calls.push({ method: "GET", path });
    if (path === `/repos/${REPO}/commits/${HEAD}/pulls`) return Promise.resolve(this.pullRequests);
    if (path.startsWith(`/repos/${REPO}/pulls/7/files?per_page=100&page=1`)) {
      return Promise.resolve(this.files);
    }
    if (path === `/repos/${REPO}/pulls/7/reviews?per_page=100`)
      return Promise.resolve(this.reviews);
    if (path === `/repos/${REPO}/actions/runs/42/jobs`) return Promise.resolve({ jobs: this.jobs });
    return Promise.resolve([]);
  }

  text(path: string): Promise<string | undefined> {
    this.calls.push({ method: "GET", path });
    const match = /\/contents\/(.+)\?ref=/.exec(path);
    const file = match?.[1] === undefined ? undefined : decodeURIComponent(match[1]);
    return Promise.resolve(file === undefined ? undefined : this.contents[file]);
  }

  post(path: string, body: object): Promise<unknown> {
    this.calls.push({ method: "POST", path, body });
    const comments = field(body, "comments");
    const withComments = Array.isArray(comments) ? comments.length : 0;
    if (this.failReviewWithComments && withComments > 0) {
      return Promise.reject(new Error(`POST ${path}: HTTP 422`));
    }
    return Promise.resolve({ id: 1 });
  }
}

const FILES = [
  {
    filename: "packages/view/gate.ts",
    status: "modified",
    patch: "@@ -1 +1 @@\n-  x\n+  return fetch(url);",
  },
  { filename: "docs/new.md", status: "renamed", previous_filename: "packages/core/old.md" },
  { filename: "bin/logo.png", status: "added" },
  { filename: "gone.ts", status: "removed" },
];
const CONTENTS = {
  "packages/view/gate.ts": GATE,
  "docs/new.md": "# New\n",
  "bin/logo.png": "PNG\u0000",
};

const env = { GITHUB_REPOSITORY: REPO, GH_TOKEN: "unused" };

async function bundle(
  api: FakeApi,
  extra: string[] = [],
): Promise<{ out: string; result: { code: number; stdout: string } }> {
  const root = new Fixture().root;
  const out = mkdtempSync(join(tmpdir(), "bundle-"));
  const result = await runAsync(["review-bundle", "--head", HEAD, "--out", out, ...extra], root, {
    api,
    env,
  });
  return { out, result };
}

const finding = (over: Record<string, string> = {}): Record<string, string> => ({
  id: "R1-SEC-01",
  location: "packages/view/gate.ts:2",
  type: "defect",
  severity: "blocking",
  confidence: "high",
  expectation: "SEC-08: fetch only after approval",
  evidence: "return   fetch(url);",
  consequence: "A file fetches data before the reader approves it.",
  fix: "Call the policy gate first.",
  ...over,
});

async function post(
  api: FakeApi,
  output: object,
  extra: string[] = [],
): Promise<{ code: number; stdout: string; stderr: string }> {
  const { out } = await bundle(new FakeApi([pullRequest()], FILES, CONTENTS));
  const file = join(out, "..", `output-${Math.random()}.json`);
  writeFileSync(file, JSON.stringify(output));
  return runAsync(["review-post", "--bundle", out, "--file", file, ...extra], new Fixture().root, {
    api,
    env,
  });
}

const output = (findings: object[], exit = "Exit: Route A"): object => ({
  type: "result",
  is_error: false,
  structured_output: { findings, refuted: [{ id: "R1-COR-02", reason: "a test covers it" }], exit },
});

/** The body and inline comments of the nth review that the fake API received. */
function sent(api: FakeApi, index = 0): { body: string; comments: unknown[] } {
  const posted = api.calls.filter((call) => call.method === "POST")[index]?.body;
  const body = field(posted, "body");
  const comments = field(posted, "comments");
  assert.ok(typeof body === "string" && Array.isArray(comments), "no review was posted");
  return { body, comments };
}

describe("review bundle", () => {
  it("writes the changed files of the open pull request at the head, with the risk class", async () => {
    const api = new FakeApi([pullRequest()], FILES, CONTENTS);
    const { out, result } = await bundle(api);
    assert.equal(result.code, 0);
    assert.deepEqual(JSON.parse(result.stdout), {
      run: true,
      pullRequest: 7,
      riskClass: "high",
      model: "opus",
    });
    const meta: unknown = JSON.parse(readFileSync(join(out, "meta.json"), "utf8"));
    assert.deepEqual(meta, {
      repository: REPO,
      pullRequest: 7,
      base: BASE,
      head: HEAD,
      riskClass: "high",
      round: 1,
    });
    const files: unknown = JSON.parse(readFileSync(join(out, "files.json"), "utf8"));
    assert.ok(Array.isArray(files));
    assert.deepEqual(
      files.map((file) => [field(file, "path"), field(file, "content")]),
      [
        ["packages/view/gate.ts", "files/0.txt"],
        ["docs/new.md", "files/1.txt"],
        ["bin/logo.png", null],
        ["gone.ts", null],
      ],
    );
    assert.equal(field(files[2], "note"), "binary");
    assert.equal(readFileSync(join(out, "files/0.txt"), "utf8"), GATE);
    assert.ok(api.calls.every((call) => call.method === "GET"));
  });

  it("counts the earlier panel reviews and keeps the last one for the caps", async () => {
    const api = new FakeApi([pullRequest()], FILES, CONTENTS);
    const marker = "<!-- tavola-review -->";
    api.reviews = [
      { user: { type: "Bot" }, body: `${marker}\nround one` },
      { user: { type: "User" }, body: `${marker}\na person copied the marker` },
      { user: { type: "Bot" }, body: `${marker}\nround two` },
      { user: { type: "Bot" }, body: "another bot" },
      { user: { type: "Bot" }, body: "<!-- tavola-review-failed -->\na failed run" },
    ];
    const { out } = await bundle(api);
    const meta: unknown = JSON.parse(readFileSync(join(out, "meta.json"), "utf8"));
    assert.equal(field(meta, "round"), 3);
    assert.equal(readFileSync(join(out, "previous-review.md"), "utf8"), `${marker}\nround two`);
  });

  it("runs only when the request job of the triggering run passed", async () => {
    const skipped = new FakeApi([pullRequest()], FILES, CONTENTS);
    skipped.jobs = [{ name: "review requested", conclusion: "skipped" }];
    const no = await bundle(skipped, ["--request-run", "42"]);
    assert.deepEqual(JSON.parse(no.result.stdout), {
      run: false,
      reason: "the triggering run did not request a review",
    });
    const yes = await bundle(new FakeApi([pullRequest()], FILES, CONTENTS), [
      "--request-run",
      "42",
    ]);
    assert.match(yes.result.stdout, /"run":true/);
    const bad = await bundle(new FakeApi([], [], {}), ["--request-run", "42/../1"]);
    assert.equal(bad.result.code, 2);
  });

  it("rates a rename out of a high risk path as high", async () => {
    const renamed = [
      { filename: "docs/new.md", status: "renamed", previous_filename: "packages/core/old.md" },
    ];
    const { result } = await bundle(new FakeApi([pullRequest()], renamed, CONTENTS));
    assert.match(result.stdout, /"riskClass":"high"/);
  });

  it("names the latest Sonnet for Light and Standard reviews, and the latest Opus for an Audit", async () => {
    const docs = [{ filename: "docs/new.md", status: "added" }];
    const low = await bundle(new FakeApi([pullRequest()], docs, CONTENTS));
    assert.match(low.result.stdout, /"riskClass":"low","model":"sonnet"/);
    const tool = [{ filename: "packages/other/new.ts", status: "added" }];
    const medium = await bundle(new FakeApi([pullRequest()], tool, CONTENTS));
    assert.match(medium.result.stdout, /"riskClass":"medium","model":"sonnet"/);
    const high = await bundle(new FakeApi([pullRequest()], FILES, CONTENTS));
    assert.match(high.result.stdout, /"riskClass":"high","model":"opus"/);
  });

  it("skips a draft, a fork and a head with no open pull request", async () => {
    const cases: [object[], RegExp][] = [
      [[pullRequest({ draft: true })], /draft/],
      [[pullRequest({ fork: true })], /another repository/],
      [[pullRequest({ state: "closed" })], /no open pull request/],
      [[], /no open pull request/],
    ];
    const results = await Promise.all(
      cases.map(([pullRequests]) => bundle(new FakeApi(pullRequests, FILES, CONTENTS))),
    );
    for (const [index, { result }] of results.entries()) {
      assert.equal(result.code, 0);
      const parsed: unknown = JSON.parse(result.stdout);
      assert.equal(field(parsed, "run"), false);
      assert.match(String(field(parsed, "reason")), cases[index]?.[1] ?? /never/);
    }
  });

  it("rejects a head that is not a full SHA, and a missing repository", async () => {
    const root = new Fixture().root;
    const api = new FakeApi([], [], {});
    const bad = await runAsync(["review-bundle", "--head", "main", "--out", "x"], root, {
      api,
      env,
    });
    assert.equal(bad.code, 2);
    const noRepo = await runAsync(["review-bundle", "--head", HEAD, "--out", "x"], root, {
      api,
      env: {},
    });
    assert.match(noRepo.stderr, /GITHUB_REPOSITORY/);
  });
});

describe("review post", () => {
  it("lists the same fields as the schema that the panel job gives Claude", () => {
    const schema: unknown = JSON.parse(
      readFileSync(join(import.meta.dirname, "../../review-runner/findings.schema.json"), "utf8"),
    );
    const items = field(field(field(schema, "properties"), "findings"), "items");
    assert.deepEqual(field(items, "required"), [...FINDING_FIELDS]);
    // Claude Code rejects a `--json-schema` that names a draft its validator has not loaded.
    assert.equal(Object.hasOwn(Object(schema), "$schema"), false);
  });

  it("posts one COMMENT review with an inline comment for each blocking or should finding", async () => {
    const api = new FakeApi([], [], {});
    const nit = finding({
      id: "R1-DOC-01",
      severity: "nit",
      location: "docs/new.md",
      evidence: "# New",
    });
    const result = await post(api, output([finding(), nit]));
    assert.equal(result.code, 0, result.stderr);
    const posts = api.calls.filter((call) => call.method === "POST");
    assert.equal(posts.length, 1);
    assert.equal(posts[0]?.path, `/repos/${REPO}/pulls/7/reviews`);
    const body = sent(api);
    assert.equal(field(posts[0]?.body, "event"), "COMMENT");
    assert.equal(field(posts[0]?.body, "commit_id"), HEAD);
    assert.deepEqual(
      body.comments.map((comment) => [field(comment, "path"), field(comment, "line")]),
      [["packages/view/gate.ts", 2]],
    );
    assert.match(body.body, /<!-- tavola-review -->/);
    assert.match(body.body, /\*\*Risk class:\*\* high · \*\*Charter:\*\* Audit/);
    assert.match(body.body, /R1-DOC-01/);
    assert.match(body.body, /R1-COR-02: a test covers it/);
  });

  it("drops a finding whose quote is not in the bundle, or whose file is not in the pull request", async () => {
    const api = new FakeApi([], [], {});
    const invented = finding({ id: "R1-SEC-02", evidence: "eval(url)" });
    const outside = finding({ id: "R1-SEC-03", location: "packages/core/x.ts:1" });
    const result = await post(api, output([invented, outside]));
    const body = sent(api);
    assert.equal(result.code, 0);
    assert.deepEqual(body.comments, []);
    assert.match(body.body, /R1-SEC-02: the quote is not in packages\/view\/gate.ts/);
    assert.match(body.body, /R1-SEC-03: packages\/core\/x.ts is not a file of this pull request/);
  });

  it("drops a finding with a wrong field, and fails on output that breaks the schema", async () => {
    const api = new FakeApi([], [], {});
    await post(api, output([finding({ severity: "critical" })]));
    assert.match(sent(api).body, /R1-SEC-01: severity is not valid/);
    const broken = await post(new FakeApi([], [], {}), { is_error: false, result: "not json" });
    assert.equal(broken.code, 1);
    assert.match(broken.stderr, /the review output is not valid/);
    const failed = await post(new FakeApi([], [], {}), { is_error: true, result: "boom" });
    assert.match(failed.stderr, /the review run failed/);
  });

  it("posts a note with the run link when the panel job left no output", async () => {
    const api = new FakeApi([], [], {});
    const { out } = await bundle(new FakeApi([pullRequest()], FILES, CONTENTS));
    const runEnv = {
      ...env,
      GITHUB_SERVER_URL: "https://github.com",
      GITHUB_RUN_ID: "99",
    };
    const missing = join(out, "..", "no-output.json");
    const result = await runAsync(
      ["review-post", "--bundle", out, "--file", missing],
      new Fixture().root,
      { api, env: runEnv },
    );
    assert.equal(result.code, 1);
    assert.match(result.stderr, /the panel job produced no output/);
    const { body } = sent(api);
    assert.match(body, /No findings were posted: the panel job produced no output/);
    assert.ok(
      body.includes("[the review workflow run](https://github.com/acme/tavola/actions/runs/99)"),
      body,
    );
    assert.match(body, /^<!-- tavola-review-failed -->/);
  });

  it("reads the result text when no structured output exists", async () => {
    const api = new FakeApi([], [], {});
    const text = {
      is_error: false,
      result: JSON.stringify({ findings: [], refuted: [], exit: "none" }),
    };
    assert.equal((await post(api, text)).code, 0);
  });

  it("withholds the whole review when any text looks like a secret", async () => {
    const api = new FakeApi([], [], {});
    const leak = finding({ fix: `Use token sk-ant-oat01-${"x".repeat(30)}` });
    const result = await post(api, output([leak]));
    assert.equal(result.code, 1);
    assert.match(result.stderr, /withheld: the text matches the Anthropic key pattern/);
    assert.doesNotMatch(result.stderr, /sk-ant-oat01-x/);
    const body = sent(api);
    assert.doesNotMatch(body.body, /sk-ant/);
    assert.deepEqual(body.comments, []);
  });

  it("escapes Markdown, links and mentions in model text", async () => {
    const api = new FakeApi([], [], {});
    const sneaky = finding({
      consequence: "See ![x](https://evil.example/?q=1) <img> and @someone",
      evidence: "fetch(url);\n```\n",
    });
    await post(api, output([sneaky], "~~~ exit ~~~"));
    const text = sent(api).body;
    assert.doesNotMatch(text, /!\[x\]\(https/);
    assert.doesNotMatch(text, /<img>/);
    assert.doesNotMatch(text, /@someone/);
    assert.doesNotMatch(text, /~~~ exit/);
  });

  it("posts without inline comments when GitHub rejects them", async () => {
    const api = new FakeApi([], [], {});
    api.failReviewWithComments = true;
    const result = await post(api, output([finding()]));
    assert.equal(result.code, 0, result.stderr);
    const posts = api.calls.filter((call) => call.method === "POST");
    assert.equal(posts.length, 2);
    assert.deepEqual(sent(api, 1).comments, []);
  });

  it("scans the raw output for secrets before the panel job uploads it", async () => {
    const root = new Fixture().root;
    const file = join(mkdtempSync(join(tmpdir(), "scan-")), "out.json");
    writeFileSync(file, JSON.stringify({ result: `ghp_${"a".repeat(36)}` }));
    const leak = await runAsync(["review-scan", "--file", file], root);
    assert.equal(leak.code, 1);
    assert.match(leak.stderr, /GitHub token pattern/);
    assert.doesNotMatch(leak.stderr, /ghp_a/);
    writeFileSync(file, JSON.stringify(output([finding()])));
    assert.equal((await runAsync(["review-scan", "--file", file], root)).code, 0);
  });

  it("prints the review and posts nothing with --dry-run", async () => {
    const api = new FakeApi([], [], {});
    const result = await post(api, output([finding()]), ["--dry-run"]);
    assert.match(result.stdout, /R1-SEC-01/);
    assert.equal(api.calls.length, 0);
  });
});
