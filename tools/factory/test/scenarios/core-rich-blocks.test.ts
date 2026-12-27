import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "./names-fixture.ts";

/** The parts of the built @tavola/core that these tests call (plan §3 of feature 018). */
interface TreeNode {
  type: string;
  children?: TreeNode[];
  [field: string]: unknown;
}
interface Diagnostic {
  rule: string;
  severity: string;
  location: { startLine: number; startColumn: number };
}
interface Core {
  parse: (
    bytes: Uint8Array,
    options?: { fileName?: string },
  ) => { tree: TreeNode; diagnostics: Diagnostic[] };
}

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const NODE_ADAPTER = join(REPO_ROOT, "tools/conformance/src/node-adapter.ts");
const CASES = join(REPO_ROOT, "conformance/cases/syn");
const FRONT_MATTER =
  '---\ntavola: "1.0"\ntitle: Q4 review\ndescription: Revenue for Q4 2026.\ndate: 2026-12-11\n---\n\n';
/** The time budget of one core parse in pins §9, with room for a slow CI runner. */
const PARSE_BUDGET_MS = 2000;

let coreModule: unknown;

function isCore(value: unknown): value is Core {
  return typeof value === "object" && value !== null && "parse" in value;
}

/** The built @tavola/core. */
function getCore(): Core {
  assert.ok(isCore(coreModule), "@tavola/core exports no parse");
  return coreModule;
}

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

/** The `run` line of one `mise` task. */
function findTaskRun(task: string): string | undefined {
  const mise = readFileSync(join(REPO_ROOT, "mise.toml"), "utf8");
  const header = `[tasks.${task}]\n`;
  if (!mise.includes(header)) return undefined;
  const rest = mise.slice(mise.indexOf(header) + header.length);
  const end = rest.search(/^\[/m);
  return /^run = "(.+)"$/m.exec(end === -1 ? rest : rest.slice(0, end))?.[1];
}

/** Build the workspace with the `run` line of the types task, then load the built core. */
before(async () => {
  const run = findTaskRun("types");
  assert.ok(run !== undefined, "mise.toml has no run line for the task types");
  const build = spawnSync("sh", ["-c", run], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: childEnvironment(),
  });
  assert.equal(build.status, 0, `types failed:\n${build.stdout}\n${build.stderr}`);
  coreModule = await import(pathToFileURL(join(REPO_ROOT, "packages/core/dist/index.js")).href);
});

/** A new suite folder with the repository cases whose id starts with one of the prefixes. */
function makeSuite(prefixes: string[]): string {
  const suite = mkdtempSync(join(tmpdir(), "tavola-rich-blocks-"));
  mkdirSync(join(suite, "cases"), { recursive: true });
  cpSync(join(REPO_ROOT, "conformance/files"), join(suite, "files"), { recursive: true });
  const files = readdirSync(CASES).filter((file) =>
    prefixes.some((prefix) => file.startsWith(prefix)),
  );
  assert.ok(files.length > 0, `no case starts with ${prefixes.join(" or ")}`);
  for (const file of files) cpSync(join(CASES, file), join(suite, "cases", file));
  return suite;
}

/** Run the parser cases of a suite through the Node adapter, and assert that each one passes. */
function assertAllPass(prefixes: string[]): void {
  const suite = makeSuite(prefixes);
  const run = spawnSync(
    process.execPath,
    [HARNESS, "run", "--suite", suite, "--adapter", `node ${NODE_ADAPTER}`, "--classes", "parser"],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 120_000 },
  );
  const folder = join(suite, "results", "tavola-core");
  const [file] = existsSync(folder) ? readdirSync(folder) : [];
  assert.ok(file !== undefined, `the harness wrote no results file: ${run.stdout}${run.stderr}`);
  const results: { cases: { id: string; outcome: string; differences: string[] }[] } = JSON.parse(
    readFileSync(join(folder, file), "utf8"),
  );
  assert.equal(results.cases.length, readdirSync(join(suite, "cases")).length);
  for (const result of results.cases) {
    assert.equal(result.outcome, "pass", `${result.id}: ${result.differences.join("; ")}`);
  }
}

/** Parse a text as a Tavola mode file. */
function parseText(text: string, fileName = "case.tavola.md") {
  return getCore().parse(new TextEncoder().encode(text), { fileName });
}

/** The nodes of a tree, in document order. */
function findNodes(tree: TreeNode, type: string): TreeNode[] {
  const found: TreeNode[] = [];
  const stack = [tree];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) break;
    if (node.type === type) found.push(node);
    stack.push(...(node.children ?? []).toReversed());
  }
  return found;
}

function firstNode(tree: TreeNode, type: string): TreeNode {
  const [node] = findNodes(tree, type);
  assert.ok(node !== undefined, `the tree has no ${type} node`);
  return node;
}

describe("rich blocks and front matter fields", () => {
  it("018/S-001 parse fills front matter fields with schema types, and leaves them absent on error", () => {
    assertAllPass(["syn-fields-"]);
    const noFields = [
      "+++\ntitle = 'TOML'\n+++\n\nText.\n",
      '---\ntitle: "unclosed\n---\n\nText.\n',
      "---\n- a\n- b\n---\n\nText.\n",
      "---\na: &x 1\nb: *x\n---\n\nText.\n",
      "---\n---\n\nText.\n",
    ];
    for (const text of noFields) {
      const { tree, diagnostics } = parseText(text);
      const frontMatter = firstNode(tree, "frontmatter");
      assert.equal(Object.hasOwn(frontMatter, "fields"), false, `fields for:\n${text}`);
      assert.deepEqual(diagnostics, [], `the parser gives no field diagnostic for:\n${text}`);
    }
    const proto = parseText("---\n__proto__: kept\n---\n").tree;
    const fields = firstNode(proto, "frontmatter").fields;
    assert.ok(typeof fields === "object" && fields !== null);
    assert.equal(Object.hasOwn(fields, "__proto__"), true, "__proto__ stays an own key");
  });

  it("018/S-002 parse turns chart and dataset fences into mapping rich blocks", () => {
    assertAllPass(["syn-rich-chart-", "syn-rich-dataset-", "syn-rich-json-", "syn-rich-typed-"]);
  });

  it("018/S-003 parse turns mermaid fences into payload rich blocks with their header", () => {
    assertAllPass(["syn-rich-mermaid-"]);
    const open = parseText(`${FRONT_MATTER}\`\`\`mermaid\n---\nid: open\nflowchart LR\n\`\`\`\n`);
    const block = firstNode(open.tree, "richBlock");
    assert.equal(Object.hasOwn(block, "params"), false, "an unclosed header gives no params");
    assert.equal(Object.hasOwn(block, "id"), false, "an unclosed header gives no id");
  });

  it("018/S-004 parse keeps other fences as code, and finds listed extensions in containers", () => {
    assertAllPass(["syn-rich-code-", "syn-rich-plain-", "syn-rich-extension-", "syn-rich-nested-"]);
    const plain = parseText("```chart\nid: plain\n```\n", "case.md");
    assert.equal(findNodes(plain.tree, "richBlock").length, 0, "plain mode makes no rich block");
    const indented = parseText(`${FRONT_MATTER}   \`\`\`chart\n   id: three\n   \`\`\`\n`);
    assert.equal(
      firstNode(indented.tree, "richBlock").id,
      "three",
      "three spaces still open a fence",
    );
    const badExtensions = parseText(
      '---\ntavola: "1.0"\nextensions:\n  - acme.waterfall\n---\n\n```acme.waterfall\nid: w\n```\n',
    );
    assert.equal(findNodes(badExtensions.tree, "richBlock").length, 0, "a list lists no names");
  });

  it("018/S-005 parse marks bodies that fail as invalid, and gives only fence.info-params", () => {
    assertAllPass(["syn-rich-invalid-", "syn-rich-info-", "syn-rich-unclosed-"]);
    const failing = [
      'id: broken\ntitle: "unclosed',
      "id: anchored\ntitle: &t Sales",
      "- id: listed",
      "",
      "id: dup\nid: dup",
    ];
    for (const body of failing) {
      const { tree, diagnostics } = parseText(`${FRONT_MATTER}\`\`\`chart\n${body}\n\`\`\`\n`);
      const block = firstNode(tree, "richBlock");
      assert.equal(block.status, "invalid", `status for:\n${body}`);
      assert.equal(Object.hasOwn(block, "params"), false, `params for:\n${body}`);
      assert.equal(Object.hasOwn(block, "id"), false, `id for:\n${body}`);
      assert.deepEqual(diagnostics, [], `the parser gives no body diagnostic for:\n${body}`);
    }
    const listId = parseText(`${FRONT_MATTER}\`\`\`chart\nid:\n  - a\n\`\`\`\n`);
    const listBlock = firstNode(listId.tree, "richBlock");
    assert.equal(listBlock.status, "invalid", "a list id fails the schema");
    assert.equal(Object.hasOwn(listBlock, "id"), false, "a list id leaves id absent");
  });

  it("018/S-006 parse reads 200 large rich blocks within the time budget", () => {
    // Fixed-width rows, so the file comes to about 93% of the body limit.
    const rows = Array.from(
      { length: 150 },
      (_value, index) => `  k${String(index).padStart(3, "0")}: value-${index % 10}`,
    ).join("\n");
    const blocks = Array.from(
      { length: 200 },
      (_value, index) => `\`\`\`chart\nid: block-${index}\nhints:\n${rows}\n\`\`\`\n`,
    ).join("\n");
    const text = `${FRONT_MATTER}${blocks}`;
    const limit = 512 * 1024;
    assert.ok(text.length < limit, "the file stays inside the body limit");
    assert.ok(text.length > 0.9 * limit, "the file comes close to the body limit");
    const started = performance.now();
    const { tree } = parseText(text);
    const elapsed = performance.now() - started;
    assert.equal(findNodes(tree, "richBlock").length, 200);
    assert.ok(elapsed < PARSE_BUDGET_MS, `parse took ${Math.round(elapsed)} ms`);
  });
});
