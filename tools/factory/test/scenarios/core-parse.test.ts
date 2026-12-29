import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const NODE_ADAPTER = join(REPO_ROOT, "tools/conformance/src/node-adapter.ts");
const CASES = join(REPO_ROOT, "conformance/cases/syn");
const KIB = 1024;

interface CaseResult {
  id: string;
  outcome: string;
  differences: string[];
}

interface Results {
  classes: string[];
  passed: number;
  failed: number;
  cases: CaseResult[];
}

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

/** A new suite folder with the repository cases whose id starts with one of the prefixes. */
function makeSuite(prefixes: string[]): string {
  const suite = mkdtempSync(join(tmpdir(), "tavola-core-parse-"));
  mkdirSync(join(suite, "cases"), { recursive: true });
  cpSync(join(REPO_ROOT, "conformance/files"), join(suite, "files"), { recursive: true });
  for (const file of readdirSync(CASES)) {
    if (prefixes.some((prefix) => file.startsWith(prefix))) {
      cpSync(join(CASES, file), join(suite, "cases", file));
    }
  }
  return suite;
}

/** Run the parser class of a suite through the Node adapter, and read its results file. */
function runParserCases(suite: string): Results {
  const run = spawnSync(
    process.execPath,
    [HARNESS, "run", "--suite", suite, "--adapter", `node ${NODE_ADAPTER}`, "--classes", "parser"],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 120_000 },
  );
  const folder = join(suite, "results", "tavola-core");
  const [file] = existsSync(folder) ? readdirSync(folder) : [];
  assert.ok(file !== undefined, `the harness wrote no results file: ${run.stdout}${run.stderr}`);
  return JSON.parse(readFileSync(join(folder, file), "utf8"));
}

/** Assert that every case of the suite ran in the parser class and passed. */
function assertAllPass(suite: string): void {
  const ids = readdirSync(join(suite, "cases")).map((file) => file.replace(/\.json$/, ""));
  const results = runParserCases(suite);
  assert.deepEqual(
    results.cases.map((result) => result.id).toSorted(),
    ids.toSorted(),
    "each case runs in the parser class, so the adapter must claim parser",
  );
  for (const result of results.cases) {
    assert.equal(result.outcome, "pass", `${result.id}: ${result.differences.join("; ")}`);
  }
}

/** Write a text case to a suite. */
function writeCase(suite: string, id: string, text: string, tree: object, diagnostics: object[]) {
  const body = {
    id,
    requirement: "R-SYN-001",
    classes: ["parser"],
    since: "1.0",
    input: { text, fileName: "case.md" },
    expect: { treeMatch: "subset", tree, diagnostics },
  };
  writeFileSync(join(suite, "cases", `${id}.json`), JSON.stringify(body));
}

function exceeded(startLine: number, startColumn: number): object {
  return { rule: "limit.exceeded", severity: "error", location: { startLine, startColumn } };
}

describe("core parse", () => {
  it("013/S-001 parse reads the front matter region, its line 2 and the raw version line", () => {
    assertAllPass(makeSuite(["syn-front-matter-", "syn-version-"]));
  });

  it("013/S-002 parse sets the mode from the version line, the suffix and the major version", () => {
    assertAllPass(makeSuite(["syn-mode-"]));
  });

  it("013/S-004 parse gives footnote nodes, the five alerts, and block quotes for the rest", () => {
    assertAllPass(makeSuite(["syn-footnote-", "syn-alert-"]));
  });

  it("013/S-005 parse reports invalid UTF-8 and each limit, applies the fallback and returns", () => {
    const suite = makeSuite(["syn-encoding-"]);
    const body = "word ".repeat((512 * KIB) / 5 + 1);
    writeCase(suite, "syn-limit-body-001", body, { type: "root", children: [] }, [exceeded(1, 1)]);
    const frontMatter = `---\ntitle: ${"x".repeat(64 * KIB)}\n---\n\nText.\n`;
    const plain = [{ type: "thematicBreak" }, { type: "heading", depth: 2 }, { type: "paragraph" }];
    writeCase(
      suite,
      "syn-limit-front-matter-001",
      frontMatter,
      { mode: "plain", children: plain },
      [exceeded(1, 1)],
    );
    const deep = `${">".repeat(33)} deep\n`;
    let quote: object = { type: "paragraph", children: [{ type: "text", value: "> deep" }] };
    for (let level = 0; level < 32; level += 1) quote = { type: "blockquote", children: [quote] };
    writeCase(suite, "syn-limit-block-depth-001", deep, { children: [quote] }, [exceeded(1, 33)]);
    let inline = "x";
    for (let level = 0; level < 33; level += 1) {
      const marker = level % 2 === 0 ? "*" : "~~";
      inline = `${marker}a ${inline} a${marker}`;
    }
    // Levels 1 to 32 keep their nodes. Level 33, the innermost emphasis, becomes its source text.
    let span: object = { type: "text", value: "*a x a*" };
    for (let level = 32; level >= 1; level -= 1) {
      const type = level % 2 === 1 ? "emphasis" : "delete";
      span = { type, children: [{ type: "text" }, span, { type: "text" }] };
    }
    const paragraph = { type: "paragraph", children: [span] };
    writeCase(suite, "syn-limit-inline-depth-001", `${inline}\n`, { children: [paragraph] }, [
      exceeded(1, 113),
    ]);
    assertAllPass(suite);
  });

  it("013/S-007 the Node adapter claims parser and validator, and every parser case passes", () => {
    const hello = spawnSync(process.execPath, [NODE_ADAPTER], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: childEnvironment(),
      input: `${JSON.stringify({ protocol: 1, type: "hello" })}\n`,
      timeout: 10_000,
    });
    const answer: { classes: string[] } = JSON.parse(hello.stdout.trim().split("\n")[0] ?? "{}");
    assert.deepEqual(answer.classes, ["parser", "validator"]);
    const suite = makeSuite([""]);
    assertAllPass(suite);
    const results = runParserCases(suite);
    assert.equal(results.failed, 0);
    assert.equal(results.passed, readdirSync(CASES).length);
  });
});
