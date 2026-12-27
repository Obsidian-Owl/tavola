import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertCasesPass, CORE_ENTRY } from "./parser-cases.ts";

interface TreeNode {
  type: string;
  value?: string;
  children?: TreeNode[];
}

interface ParseResult {
  tree: TreeNode;
  diagnostics: { rule: string }[];
}

type Parse = (bytes: Uint8Array, options: { fileName: string }) => ParseResult;

const BODY_BYTES = 500_000;

async function loadParse(): Promise<Parse> {
  const core: { parse?: Parse } = await import(CORE_ENTRY);
  assert.ok(core.parse !== undefined, "@tavola/core exports parse");
  return core.parse;
}

/** The result of `parse` on a text, and the time it took. */
function timeParse(parse: Parse, text: string): { result: ParseResult; millis: number } {
  const bytes = new TextEncoder().encode(text);
  const started = performance.now();
  const result = parse(bytes, { fileName: "case.md" });
  return { result, millis: performance.now() - started };
}

/** The count of nested `container` nodes on the path of first children from `node`. */
function containerDepth(node: TreeNode): number {
  let depth = 0;
  let current: TreeNode | undefined = node.children?.[0];
  while (current?.type === "container") {
    depth += 1;
    current = current.children?.[0];
  }
  return depth;
}

function countType(node: TreeNode, type: string): number {
  let count = node.type === type ? 1 : 0;
  for (const child of node.children ?? []) count += countType(child, type);
  return count;
}

/** The first child of a node, which must exist. */
function firstChild(node: TreeNode): TreeNode {
  const child = node.children?.[0];
  assert.ok(child !== undefined, `${node.type} has a child`);
  return child;
}

/** Assert that the 33rd block level of `text` becomes one paragraph of its source text (FR-011). */
function assertCut(parse: Parse, text: string): TreeNode {
  const deep = timeParse(parse, text).result;
  let innermost = deep.tree;
  for (let level = 0; level < 32; level += 1) innermost = firstChild(innermost);
  const cut = firstChild(innermost);
  assert.equal(cut.type, "paragraph");
  assert.equal(cut.children?.length, 1);
  assert.ok(firstChild(cut).value?.startsWith(":::a\n"), "the cut keeps its source text");
  const hits = deep.diagnostics.filter((diagnostic) => diagnostic.rule === "limit.exceeded");
  assert.equal(hits.length, 1);
  return deep.tree;
}

/** Assert the fallback for nested containers, and for containers inside block quotes. */
function assertDepthFallback(parse: Parse): void {
  assert.equal(containerDepth(assertCut(parse, `${":::a\n".repeat(40)}deep\n`)), 32);
  const quotes = "> ".repeat(20);
  const mixed = assertCut(parse, `${`${quotes}:::a\n`.repeat(20)}${quotes}deep\n`);
  assert.equal(countType(mixed, "blockquote"), 20);
  assert.equal(countType(mixed, "container"), 12);
}

/** A paragraph of `levels` nested emphasis runs around `x`. */
function deepEmphasis(levels: number): string {
  let open = "";
  let close = "";
  for (let level = 0; level < levels; level += 1) {
    const mark = level % 2 === 0 ? "*" : "_";
    open += `${mark}a `;
    close = ` a${mark}${close}`;
  }
  return `${open}x${close}`;
}

/** The count of `limit.exceeded` diagnostics for `text`. */
function countHits(parse: Parse, text: string): number {
  const { result } = timeParse(parse, text);
  return result.diagnostics.filter((hit) => hit.rule === "limit.exceeded").length;
}

/** Assert that `text` parses within `bound` ms, and give its result. */
function assertWithin(parse: Parse, label: string, text: string, bound: number): ParseResult {
  const { result, millis } = timeParse(parse, text);
  assert.ok(millis < bound, `${label}: ${millis} ms, bound ${bound} ms`);
  return result;
}

describe("reserved containers", () => {
  it("017/S-005 containers give container nodes with name, label, id, attributes and children", async () => {
    const parse = await loadParse();
    assertCasesPass(["syn-container-00"]);
    const { result } = timeParse(
      parse,
      ':::note{#intro .wide tone=warm title="A b"}\nx\n:::\n\n::: tip\ny\n:::\n',
    );
    const containers = (result.tree.children ?? []).map(
      (node) => node as TreeNode & { attributes?: object },
    );
    assert.deepEqual(
      containers.map((node) => node.attributes),
      [{ tone: "warm", title: "A b" }, {}],
    );
  });

  it("017/S-006 nesting, closing, unclosed containers and near-miss lines follow the grammar", () => {
    assertCasesPass(["syn-container-edge-"]);
  });

  it("017/S-007 deep containers take the depth fallback, and hostile bodies parse in linear time", async () => {
    const parse = await loadParse();

    assertDepthFallback(parse);

    // micromark itself is slow on long inputs (O46), so each bound is against a control body.
    const control = timeParse(parse, "x\n".repeat(BODY_BYTES / 2)).millis;
    const bound = control * 3 + 500;
    const nested = assertWithin(parse, "nested openers", ":::a\n".repeat(BODY_BYTES / 5), bound);
    assert.ok(containerDepth(nested.tree) <= 32);
    const body = `${":::a\n".repeat(32)}${"x\n".repeat(BODY_BYTES / 2 - 80)}`;
    assert.equal(containerDepth(assertWithin(parse, "content at depth 32", body, bound).tree), 32);
    assertWithin(parse, "fence of spaces", `:::a{${" ".repeat(BODY_BYTES - 7)}!\n`, bound);
    const unpaired = assertWithin(parse, "unpaired tags", "<sub>".repeat(BODY_BYTES / 5), bound);
    assert.equal(countType(unpaired.tree, "html"), BODY_BYTES / 5);
    const deepPairs = `x ${"<sub>".repeat(10_000)}y${"</sub>".repeat(10_000)}`;
    const nestedPairs = assertWithin(parse, "nested pairs", deepPairs, bound);
    assert.equal(countType(nestedPairs.tree, "subscript"), 32);
    assert.equal(countType(nestedPairs.tree, "html"), 2 * (10_000 - 32));
    const pairHits = nestedPairs.diagnostics.filter((hit) => hit.rule === "limit.exceeded");
    assert.equal(pairHits.length, 1);
    assert.equal(countHits(parse, `${deepEmphasis(40)}\n\n${deepPairs}`), 1);
    const pairs = assertWithin(parse, "tag pairs", "<sub>x</sub>".repeat(BODY_BYTES / 12), bound);
    assert.equal(countType(pairs.tree, "subscript"), Math.floor(BODY_BYTES / 12));
  });
});
