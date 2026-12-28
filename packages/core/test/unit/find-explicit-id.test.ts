import { expect, test } from "vitest";
import { findExplicitId } from "../../src/ids/find-explicit-id.ts";
import type { BuildNode } from "../../src/parse/tree-node.ts";

/** A text that records the longest slice, and counts indexed reads and other method calls. */
function watchText(text: string): { watched: string; longest: () => number; reads: () => number } {
  let longest = 0;
  let reads = 0;
  // A Proxy needs an object, so it wraps a String object, which reads like the string.
  const watched = new Proxy(new String(text), {
    get(target, key) {
      if (key === "slice") {
        return (start: number, end: number) => {
          longest = Math.max(longest, end - start);
          return target.slice(start, end);
        };
      }
      if (typeof key === "string" && /^\d+$/.test(key)) reads += 1;
      const field: unknown = Reflect.get(target, key);
      if (typeof field !== "function") return field;
      reads += 1;
      return field.bind(target);
    },
  });
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the String object reads like the text
  return { watched: watched as unknown as string, longest: () => longest, reads: () => reads };
}

test("the ATX test reads at most 10 characters, even in a CR-only file", () => {
  const text = `#\r${"#\r".repeat(10_000)}`;
  const heading: BuildNode = { type: "heading", startUnit: 0, endUnit: 1, children: [] };
  const { watched, longest, reads } = watchText(text);
  expect(findExplicitId(heading, watched)).toBeUndefined();
  expect(longest()).toBeLessThanOrEqual(10);
  expect(reads()).toBe(0);
});

test("a legacy ending reads a bounded slice, then only the spaces before it", () => {
  const text = `## A${"b".repeat(10_000)}   {#abc}`;
  const last: BuildNode = {
    type: "text",
    value: text.slice(3),
    startUnit: 3,
    endUnit: text.length,
  };
  const heading: BuildNode = {
    type: "heading",
    startUnit: 0,
    endUnit: text.length,
    children: [last],
  };
  const { watched, longest, reads } = watchText(text);
  expect(findExplicitId(heading, watched)).toEqual({
    id: "abc",
    source: "legacy",
    ending: "   {#abc}",
  });
  expect(longest()).toBeLessThanOrEqual(68);
  expect(reads()).toBeLessThanOrEqual(4);
});
