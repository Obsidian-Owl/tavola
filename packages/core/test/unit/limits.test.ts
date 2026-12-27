import type { Node } from "@tavola/schemas";
import { expect, test } from "vitest";
import { parse } from "../../src/index.ts";
import { DEPTH_LIMIT } from "../../src/parse/build-tree.ts";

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

test("nested images count toward the inline limit, so their labels are not joined at each level", () => {
  const text = `${"![".repeat(500)}${"x".repeat(200_000)}${"](u)".repeat(500)}\n`;
  const started = performance.now();
  const { tree, diagnostics } = parse(encode(text));
  expect(performance.now() - started).toBeLessThan(5_000);
  expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
  expect(depthOf(tree)).toBeLessThan(DEPTH_LIMIT + 5);
}, 30_000);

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

/** The heap and the array buffers in use, in bytes. */
function used(): number {
  const memory = process.memoryUsage();
  return memory.heapUsed + memory.arrayBuffers;
}

test("a 32 MiB file of line ends parses within a bounded memory", () => {
  const before = used();
  const result = parse(new Uint8Array(32 * 1024 * 1024).fill(0x0a));
  // Nothing is collected yet, so every array that parse made counts: about 13 bytes for each
  // file byte. Growable number arrays took more than twice that.
  expect(used() - before).toBeLessThan(512 * 1024 * 1024);
  expect(result.diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
  // A 32 MiB parse takes about 3 s on a laptop, and more under CI coverage.
}, 30_000);
