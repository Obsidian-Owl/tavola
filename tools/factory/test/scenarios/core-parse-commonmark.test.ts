import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import { REPO_ROOT } from "./names-fixture.ts";

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const NODE_ADAPTER = join(REPO_ROOT, "tools/conformance/src/node-adapter.ts");
const CORE_ENTRY = join(REPO_ROOT, "packages/core/src/index.ts");

/**
 * Examples that the comparison leaves out. 96 and 98 start with front matter at byte 0, which
 * format §6 reads as front matter. In 606, a character escape splits an email literal, and only
 * the text transform of mdast-util-gfm-autolink-literal joins it (research §1).
 */
const LEFT_OUT_EXAMPLES = new Set([96, 98, 606]);

/** The `html` values that the HTML mapper of SL-55 changes: the mapped tags and whole comments. */
const MAPPED_TAG = /^(?:<br>|<br\/>|<br \/>|<\/?(?:sub|sup|kbd)>)$/;

/**
 * True when the reference tree holds an `html` node that the mapper changes. Those trees differ
 * from mdast by design, and the SL-55 cases prove them (017 research §1).
 */
function hasMappedHtml(node: TreeNode): boolean {
  if (node.type === "html" && typeof node.value === "string") {
    const value = node.value;
    const isComment = value.startsWith("<!--") && value.indexOf("-->", 2) + 3 === value.length;
    if (isComment || MAPPED_TAG.test(value)) return true;
  }
  const children = Array.isArray(node.children) ? node.children.filter(isNode) : [];
  return children.some(hasMappedHtml);
}

/** A copy of a Tavola tree without the heading id fields, which mdast lacks (SL-59). */
function dropHeadingIds(node: TreeNode): TreeNode {
  const copy: TreeNode = { ...node };
  if (node.type === "heading") {
    delete copy.id;
    delete copy.slug;
    delete copy.idSource;
  }
  if (Array.isArray(node.children))
    copy.children = node.children.filter(isNode).map(dropHeadingIds);
  return copy;
}

interface Point {
  line: number;
  column: number;
  offset: number;
}

interface SpecExample {
  markdown: string;
  number: number;
}

type TreeNode = { [key: string]: unknown };

function isNode(value: unknown): value is TreeNode {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPoint(value: unknown): value is Point {
  return isNode(value) && typeof value.offset === "number" && typeof value.line === "number";
}

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

/** The examples of the pinned CommonMark specification, with each tab arrow as a tab. */
function readExamples(): SpecExample[] {
  const spec: { tests: SpecExample[] } = createRequire(import.meta.url)("commonmark-spec");
  return spec.tests.map((test) => ({
    number: test.number,
    markdown: test.markdown.replaceAll("→", "\t"),
  }));
}

/** The UTF-8 byte offset of each UTF-16 code unit of a text, and the code unit of each line start. */
function mapBytes(text: string): { bytes: number[]; lineStarts: number[] } {
  const bytes: number[] = [];
  let offset = 0;
  for (let unit = 0; unit < text.length; unit += 1) {
    bytes[unit] = offset;
    const code = text.charCodeAt(unit);
    if (code >= 0xd800 && code < 0xdc00 && unit + 1 < text.length) {
      bytes[unit + 1] = offset;
      unit += 1;
      offset += 4;
    } else {
      offset += code < 0x80 ? 1 : code < 0x800 ? 2 : 3;
    }
  }
  bytes[text.length] = offset;
  const lineStarts = [0];
  for (let unit = 0; unit < text.length; unit += 1) {
    const isLineEnd = text[unit] === "\n" || (text[unit] === "\r" && text[unit + 1] !== "\n");
    if (isLineEnd) lineStarts.push(unit + 1);
  }
  return { bytes, lineStarts };
}

/** The reference tree: mdast with byte positions, no `data` field and no absent optional field. */
function buildReferenceTree(text: string): TreeNode {
  const { bytes, lineStarts } = mapBytes(text);
  const toBytes = (point: Point): Point => ({
    line: point.line,
    column: (bytes[point.offset] ?? 0) - (bytes[lineStarts[point.line - 1] ?? 0] ?? 0) + 1,
    offset: bytes[point.offset] ?? 0,
  });
  const convert = (node: TreeNode): TreeNode => {
    const copy: TreeNode = {};
    for (const [key, field] of Object.entries(node)) {
      if (key === "data" || field === null || field === undefined) continue;
      if (key === "position" && isNode(field) && isPoint(field.start) && isPoint(field.end)) {
        copy.position = { start: toBytes(field.start), end: toBytes(field.end) };
      } else if (key === "children" && Array.isArray(field)) {
        copy.children = field.filter(isNode).map(convert);
      } else {
        copy[key] = field;
      }
    }
    return copy;
  };
  const tree = fromMarkdown(text, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
  return convert({ ...tree });
}

/** Run the base syntax cases of the repository through the Node adapter. */
function runBaseCases(): { ids: string[]; results: { id: string; outcome: string }[] } {
  const suite = mkdtempSync(join(tmpdir(), "tavola-core-base-"));
  mkdirSync(join(suite, "cases"));
  const ids: string[] = [];
  for (const file of readdirSync(join(REPO_ROOT, "conformance/cases/syn"))) {
    if (!file.startsWith("syn-base-")) continue;
    cpSync(join(REPO_ROOT, "conformance/cases/syn", file), join(suite, "cases", file));
    ids.push(file.replace(/\.json$/, ""));
  }
  const run = spawnSync(
    process.execPath,
    [HARNESS, "run", "--suite", suite, "--adapter", `node ${NODE_ADAPTER}`, "--classes", "parser"],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 60_000 },
  );
  assert.ok(
    run.status === 0 || run.status === 1,
    `the harness stopped: ${run.stdout}${run.stderr}`,
  );
  const results: { cases: { id: string; outcome: string }[] } = JSON.parse(
    readFileSync(join(suite, "results/tavola-core/0.0.0.json"), "utf8"),
  );
  return { ids, results: results.cases };
}

describe("core parse: base syntax", () => {
  it("013/S-003 each base syntax node has its mdast type and fields, with UTF-8 byte positions", async () => {
    const { ids, results } = runBaseCases();
    assert.deepEqual(results.map((result) => result.id).toSorted(), ids.toSorted());
    for (const result of results) assert.equal(result.outcome, "pass", result.id);

    const core: {
      parse?: (bytes: Uint8Array, options: { fileName: string }) => { tree: TreeNode };
    } = await import(CORE_ENTRY);
    const { parse } = core;
    assert.ok(parse !== undefined, "@tavola/core exports parse");
    const mismatches: number[] = [];
    for (const example of readExamples()) {
      if (LEFT_OUT_EXAMPLES.has(example.number)) continue;
      const bytes = new TextEncoder().encode(example.markdown);
      const { tree } = parse(bytes, { fileName: "case.md" });
      const reference = buildReferenceTree(example.markdown);
      if (hasMappedHtml(reference)) continue;
      try {
        assert.deepEqual(dropHeadingIds(tree).children, reference.children);
        assert.deepEqual(tree.position, reference.position);
      } catch {
        mismatches.push(example.number);
      }
    }
    assert.deepEqual(mismatches, [], "CommonMark examples whose tree differs from the reference");
  });
});
