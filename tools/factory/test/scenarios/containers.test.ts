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

/** Assert that the 33rd nested container becomes one paragraph of its source text (FR-011). */
function assertDepthFallback(parse: Parse): void {
  const deep = timeParse(parse, `${":::a\n".repeat(40)}deep\n`).result;
  assert.equal(containerDepth(deep.tree), 32);
  let innermost = deep.tree;
  for (let level = 0; level < 32; level += 1) innermost = firstChild(innermost);
  const cut = firstChild(innermost);
  assert.equal(cut.type, "paragraph");
  assert.equal(cut.children?.length, 1);
  assert.ok(firstChild(cut).value?.startsWith(":::a\n"), "the cut keeps its source text");
  const hits = deep.diagnostics.filter((diagnostic) => diagnostic.rule === "limit.exceeded");
  assert.equal(hits.length, 1);
}

describe("reserved containers", () => {
  it("017/S-005 containers give container nodes with name, label, id, attributes and children", () => {
    assertCasesPass(["syn-container-00"]);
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
    const nested = timeParse(parse, ":::a\n".repeat(BODY_BYTES / 5));
    assert.ok(containerDepth(nested.result.tree) <= 32);
    assert.ok(nested.millis < bound, `nested openers: ${nested.millis} ms, bound ${bound} ms`);
    const content = timeParse(parse, `${":::a\n".repeat(32)}${"x\n".repeat(BODY_BYTES / 2 - 80)}`);
    assert.equal(containerDepth(content.result.tree), 32);
    assert.ok(
      content.millis < bound,
      `content at depth 32: ${content.millis} ms, bound ${bound} ms`,
    );
    const unpaired = timeParse(parse, "<sub>".repeat(BODY_BYTES / 5));
    assert.equal(countType(unpaired.result.tree, "html"), BODY_BYTES / 5);
    assert.ok(unpaired.millis < bound, `unpaired tags: ${unpaired.millis} ms, bound ${bound} ms`);
    const nestedPairs = timeParse(parse, `x ${"<sub>".repeat(10_000)}y${"</sub>".repeat(10_000)}`);
    assert.equal(countType(nestedPairs.result.tree, "subscript"), 32);
    const pairHits = nestedPairs.result.diagnostics.filter((hit) => hit.rule === "limit.exceeded");
    assert.equal(pairHits.length, 1);
    assert.ok(
      nestedPairs.millis < bound,
      `nested pairs: ${nestedPairs.millis} ms, bound ${bound} ms`,
    );
    const pairs = timeParse(parse, "<sub>x</sub>".repeat(BODY_BYTES / 12));
    assert.equal(countType(pairs.result.tree, "subscript"), Math.floor(BODY_BYTES / 12));
    assert.ok(pairs.millis < bound, `tag pairs: ${pairs.millis} ms, bound ${bound} ms`);
  });
});
