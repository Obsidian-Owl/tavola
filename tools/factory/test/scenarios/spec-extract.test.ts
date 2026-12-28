import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const EXTRACT = join(REPO_ROOT, "tools/spec-extract/src/cli.ts");

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

interface ExtractRun {
  status: number | null;
  output: string;
}

function runExtract(root: string, extra: string[] = []): ExtractRun {
  const run = spawnSync(process.execPath, [EXTRACT, "--root", root, ...extra], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: childEnvironment(),
    timeout: 30_000,
  });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
}

const TAB_EXAMPLE = [
  "````example id=syn-demo-tab-001 requirement=R-SYN-101",
  "a→b",
  "```js",
  "x",
  "```",
  ".",
  '{"type": "root", "mode": "plain"}',
  ".",
  "[]",
  "````",
].join("\n");

const FILE_EXAMPLE = [
  "````example id=pkg-demo-002 requirement=R-PKG-001 classes=parser,validator file=case.md",
  "# Title",
  ".",
  '{"type": "root"}',
  ".",
  '[{"rule": "id.missing", "severity": "error", "location": {"startLine": 1, "startColumn": 1}}]',
  "````",
].join("\n");

const GONE_EXAMPLE = [
  "````example id=syn-demo-gone-001 requirement=R-SYN-102",
  "gone",
  ".",
  '{"type": "root"}',
  ".",
  "[]",
  "````",
].join("\n");

// An example form inside a text fence, as conformance §1 shows it: it is text, not an example.
const NESTED_TEXT = [
  "`````text",
  "````example id=syn-demo-nested-001 requirement=R-SYN-103",
  "nested",
  ".",
  '{"type": "root"}',
  ".",
  "[]",
  "````",
  "`````",
].join("\n");

const HAND_CASE = {
  id: "syn-hand-001",
  requirement: "R-SYN-104",
  classes: ["parser"],
  since: "1.0",
  input: { text: "hand\n", fileName: "case.md" },
  expect: { treeMatch: "subset", tree: { type: "root" }, diagnostics: [] },
};

/** A root folder with spec files and one hand-written case. */
function buildRoot(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "tavola-spec-extract-"));
  mkdirSync(join(root, "docs/spec"), { recursive: true });
  mkdirSync(join(root, "conformance/cases/syn"), { recursive: true });
  for (const [name, text] of Object.entries(files)) {
    writeFileSync(join(root, "docs/spec", name), text);
  }
  writeFileSync(
    join(root, "conformance/cases/syn/syn-hand-001.json"),
    `${JSON.stringify(HAND_CASE)}\n`,
  );
  return root;
}

function readCase(root: string, path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(root, "conformance/cases", path), "utf8"));
}

describe("spec-extract", () => {
  it("025/S-001 writes each example as a case with its exact input, tree, diagnostics and source", () => {
    const root = buildRoot({
      "a.md": `# A\n\nText.\n\n${TAB_EXAMPLE}\n\n${NESTED_TEXT}\n`,
      "b.md": `# B\n\n${FILE_EXAMPLE}\n`,
      "c.md":
        "# C\n\n````example id=syn-demo-empty-001 requirement=R-SYN-101\n.\n{}\n.\n[]\n````\n",
    });
    const run = runExtract(root);
    assert.equal(run.status, 0, run.output);
    const empty = readCase(root, "syn/syn-demo-empty-001.json");
    assert.deepEqual(
      empty.input,
      { text: "", fileName: "case.tavola.md" },
      "an empty input stays empty",
    );

    assert.deepEqual(readCase(root, "syn/syn-demo-tab-001.json"), {
      id: "syn-demo-tab-001",
      requirement: "R-SYN-101",
      classes: ["parser"],
      since: "1.0",
      source: "docs/spec/a.md",
      input: { text: "a\tb\n```js\nx\n```\n", fileName: "case.tavola.md" },
      expect: { treeMatch: "subset", tree: { type: "root", mode: "plain" }, diagnostics: [] },
    });
    assert.deepEqual(readCase(root, "pkg/pkg-demo-002.json"), {
      id: "pkg-demo-002",
      requirement: "R-PKG-001",
      classes: ["parser", "validator"],
      since: "1.0",
      source: "docs/spec/b.md",
      input: { text: "# Title\n", fileName: "case.md" },
      expect: {
        treeMatch: "subset",
        tree: { type: "root" },
        diagnostics: [
          { rule: "id.missing", severity: "error", location: { startLine: 1, startColumn: 1 } },
        ],
      },
    });
    assert.ok(
      !existsSync(join(root, "conformance/cases/syn/syn-demo-nested-001.json")),
      "an example form inside a text fence is text",
    );

    const before = readFileSync(join(root, "conformance/cases/syn/syn-demo-tab-001.json"));
    const again = runExtract(root);
    assert.equal(again.status, 0, again.output);
    assert.deepEqual(
      readFileSync(join(root, "conformance/cases/syn/syn-demo-tab-001.json")),
      before,
      "a second run changes no byte",
    );
  });

  it("025/S-002 the check names an edited case, a changed example and an orphan case, and passes after a write", () => {
    const root = buildRoot({
      "a.md": `# A\n\n${TAB_EXAMPLE}\n\n${GONE_EXAMPLE}\n`,
      "b.md": `# B\n\n${FILE_EXAMPLE}\n`,
    });
    const first = runExtract(root);
    assert.equal(first.status, 0, first.output);
    assert.equal(runExtract(root, ["--check"]).status, 0, "a fresh write passes the check");

    const tabPath = join(root, "conformance/cases/syn/syn-demo-tab-001.json");
    const edited = readCase(root, "syn/syn-demo-tab-001.json");
    edited.expect = {
      treeMatch: "subset",
      tree: { type: "root", mode: "tavola" },
      diagnostics: [],
    };
    writeFileSync(tabPath, `${JSON.stringify(edited, null, 2)}\n`);
    writeFileSync(join(root, "docs/spec/a.md"), `# A\n\n${TAB_EXAMPLE}\n`);
    writeFileSync(
      join(root, "docs/spec/b.md"),
      `# B\n\n${FILE_EXAMPLE.replace("# Title", "# New title")}\n`,
    );

    const check = runExtract(root, ["--check"]);
    assert.equal(check.status, 1, check.output);
    for (const name of ["syn-demo-tab-001.json", "pkg-demo-002.json", "syn-demo-gone-001.json"]) {
      assert.match(check.output, new RegExp(name.replace(".", "\\.")), `the check names ${name}`);
    }
    assert.match(check.output, /mise run spec:extract/);

    const write = runExtract(root);
    assert.equal(write.status, 0, write.output);
    const after = runExtract(root, ["--check"]);
    assert.equal(after.status, 0, after.output);
    assert.ok(!existsSync(join(root, "conformance/cases/syn/syn-demo-gone-001.json")));
    assert.deepEqual(
      readCase(root, "syn/syn-hand-001.json"),
      HAND_CASE,
      "a hand-written case stays",
    );
  });

  it("025/S-003 stops on broken examples with the file, the line and the fault of each, and writes no case", () => {
    const missing = "````example id=syn-bad-one-001 requirement=R-SYN-101\ntext\n.\n{}\n````";
    const notJson =
      "````example id=syn-bad-two-001 requirement=R-SYN-101\ntext\n.\n{oops\n.\n[]\n````";
    const unknown =
      "````example id=syn-bad-three-001 requirement=R-SYN-101 colour=red\ntext\n.\n{}\n.\n[]\n````";
    const repeated = "````example id=syn-hand-001 requirement=R-SYN-101\ntext\n.\n{}\n.\n[]\n````";
    const occupied = "````example id=syn-held-001 requirement=R-SYN-101\ntext\n.\n{}\n.\n[]\n````";
    const root = buildRoot({
      "a.md": `# A\n\n${missing}\n`,
      "b.md": `# B\n\nText.\n\n${notJson}\n`,
      "c.md": `# C\n\n${unknown}\n`,
      "d.md": `# D\n\n${repeated}\n`,
      "e.md": `# E\n\n${occupied}\n`,
    });
    // A hand-written case at the output path, under another id, is never replaced.
    const heldPath = join(root, "conformance/cases/syn/syn-held-001.json");
    writeFileSync(heldPath, `${JSON.stringify({ ...HAND_CASE, id: "syn-other-001" })}\n`);
    const run = runExtract(root);
    assert.equal(run.status, 2, run.output);
    assert.match(run.output, /docs\/spec\/a\.md:3\b.*section/i);
    assert.match(run.output, /docs\/spec\/b\.md:5\b.*JSON/i);
    assert.match(run.output, /docs\/spec\/c\.md:3\b.*colour/i);
    assert.match(run.output, /docs\/spec\/d\.md:3\b.*syn-hand-001/i);
    assert.match(run.output, /docs\/spec\/e\.md:3\b.*syn-held-001\.json/i);
    for (const id of ["syn-bad-one-001", "syn-bad-two-001", "syn-bad-three-001"]) {
      assert.ok(
        !existsSync(join(root, `conformance/cases/syn/${id}.json`)),
        `${id} is not written`,
      );
    }
    assert.deepEqual(readCase(root, "syn/syn-hand-001.json"), HAND_CASE);
    assert.deepEqual(readCase(root, "syn/syn-held-001.json"), {
      ...HAND_CASE,
      id: "syn-other-001",
    });
  });
});
