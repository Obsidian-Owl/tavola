import { setFlagsFromString } from "node:v8";
import { runInNewContext } from "node:vm";
import type { Node } from "@tavola/schemas";
import { expect, test, vi } from "vitest";
import { parse } from "../../src/index.ts";
import { buildBody, DEPTH_LIMIT } from "../../src/parse/build-tree.ts";
import { ByteMap } from "../../src/parse/byte-map.ts";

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

setFlagsFromString("--expose-gc");
/** The garbage collector, which the flag above exposes to new contexts. */
const gc: unknown = runInNewContext("gc");

function collect(): void {
  if (typeof gc !== "function") throw new Error("the garbage collector is not exposed");
  Reflect.apply(gc, undefined, []);
}

/** The heap and the array buffers in use, in bytes. */
function used(): number {
  const memory = process.memoryUsage();
  return memory.heapUsed + memory.arrayBuffers;
}

test("a 32 MiB file of line ends parses within a bounded memory", () => {
  const file = new Uint8Array(32 * 1024 * 1024).fill(0x0a);
  collect();
  const before = used();
  const result = parse(file);
  // A collection during the parse can lower this figure, so it bounds what parse keeps at the
  // end: the result and any garbage not yet collected. Growable number arrays took twice as much.
  expect(used() - before).toBeLessThan(512 * 1024 * 1024);
  expect(result.diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["limit.exceeded"]);
  // A 32 MiB parse takes about 3 s on a laptop, and more under CI coverage.
}, 30_000);

test("a 32 MiB line of astral characters with a late bad byte parses in bounded time", () => {
  const smile = new TextEncoder().encode("\u{1F600}");
  const file = new Uint8Array(32 * 1024 * 1024);
  for (let at = 0; at + 4 <= file.length; at += 4) file.set(smile, at);
  file[file.length - 4] = 0xff;
  collect();
  const before = used();
  const started = performance.now();
  const result = parse(file);
  expect(performance.now() - started).toBeLessThan(10_000);
  expect(used() - before).toBeLessThan(512 * 1024 * 1024);
  expect(result.diagnostics.map((diagnostic) => diagnostic.rule)).toContain("limit.exceeded");
}, 30_000);

test("alert quotes read again with many labels cost no more than other alert quotes", () => {
  const labels = [...Array.from({ length: 25_000 }).keys()]
    .map((index) => `[d${index}]: u\n`)
    .join("");
  /** The time to parse 2,000 copies of `quote` and the labels, and the count of alerts. */
  function time(quote: string): { millis: number; alerts: number } {
    const started = performance.now();
    const { tree } = parse(encode(`${quote.repeat(2_000)}${labels}`));
    const alerts = tree.children.filter((node) => node.type === "alert").length;
    return { millis: performance.now() - started, alerts };
  }
  // Long runs of quotes are slow in micromark itself (O46), so the bound is against a control.
  const control = time("> [!NOTE]\n> x\n\n");
  const again = time("> [!NOTE]\n> -\n\n");
  expect(again.alerts).toBe(2_000);
  expect(again.millis).toBeLessThan(control.millis * 2 + 500);
}, 30_000);

test("a second read shares the label lists of the first read, with no copy", () => {
  const known = { defined: ["A"], footnotes: ["n"] };
  const text = "> x\n";
  const result = buildBody(text, 0, text.length, known);
  expect(result.known.defined).toBe(known.defined);
  expect(result.known.footnotes).toBe(known.footnotes);
});

test("the code point column of a long astral line takes linear time and no strings", () => {
  const text = "\u{1F600}".repeat(8 * 1024 * 1024);
  const map = new ByteMap(text, new Uint32Array(text.length + 1));
  // A string for each character is what made this slow: the column must build none.
  const spies = [vi.spyOn(String.prototype, "match"), vi.spyOn(String.prototype, "slice")];
  const started = performance.now();
  for (let call = 0; call < 10; call += 1) {
    expect(map.lineAndCodePointColumn(text.length).column).toBe(8 * 1024 * 1024 + 1);
  }
  const elapsed = performance.now() - started;
  for (const spy of spies) {
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  }
  // The loop takes about 0.6 s on a laptop and 4 s under CI coverage, so this bound is loose.
  expect(elapsed).toBeLessThan(20_000);
}, 60_000);
