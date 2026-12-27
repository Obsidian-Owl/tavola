import { expect, test } from "vitest";
import * as core from "../../src/index.ts";

test("@tavola/core exports parse only", () => {
  expect(Object.keys(core)).toEqual(["parse"]);
});

test("parse gives a plain-mode root for a Markdown file", () => {
  const { tree, diagnostics } = core.parse(new TextEncoder().encode("# Hi\n"), {
    fileName: "a.md",
  });
  expect(tree.mode).toBe("plain");
  expect(tree.children.map((child) => child.type)).toEqual(["heading"]);
  expect(diagnostics).toEqual([]);
});
