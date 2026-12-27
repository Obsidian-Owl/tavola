import type { Node } from "@tavola/schemas";
import { expect, test } from "vitest";
import { parse } from "../../src/index.ts";

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

/** The depth of the deepest node under `node`. */
function depthOf(node: Node): number {
  const children: unknown = Reflect.get(node, "children");
  if (!Array.isArray(children)) return 1;
  return 1 + Math.max(0, ...children.map((child: Node) => depthOf(child)));
}

test("1,000 nested list levels are cut at the limit before the list pass", () => {
  const started = performance.now();
  const { tree, diagnostics } = parse(encode(`${"- ".repeat(1_000)}x\n`));
  expect(performance.now() - started).toBeLessThan(2_000);
  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
  expect(depthOf(tree)).toBeLessThan(100);
});

test("nested footnote definitions count toward the block limit", () => {
  const { tree, diagnostics } = parse(encode(`${"[^a]: ".repeat(40)}x\n`));
  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
  expect(depthOf(tree)).toBeLessThan(100);
});

test("a U+FEFF at the body start stays in the body and keeps the offsets", () => {
  const text = "---\na: 1\n---\n\uFEFF# Hi\n";
  const { tree } = parse(encode(text));
  // U+FEFF is not white space in CommonMark, so the line is a paragraph that keeps it.
  expect(tree.children[1]).toMatchObject({
    type: "paragraph",
    position: { start: { offset: 13 }, end: { offset: encode(text).length - 1 } },
    children: [{ type: "text", value: "\uFEFF# Hi" }],
  });
});

test("a 32 MiB file of line ends parses within a bounded heap", () => {
  const before = process.memoryUsage().heapUsed;
  const { diagnostics } = parse(new Uint8Array(32 * 1024 * 1024).fill(0x0a));
  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
  expect(process.memoryUsage().heapUsed - before).toBeLessThan(400 * 1024 * 1024);
  // A 32 MiB parse takes about 3 s on a laptop, and more under CI coverage.
}, 30_000);
