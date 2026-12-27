import { expect, test } from "vitest";
import * as core from "../../src/index.ts";

test("@tavola/core exports parse and the Tavola YAML parser", () => {
  expect(Object.keys(core).toSorted()).toEqual(["parse", "parseTavolaYaml", "toJsonValue"]);
});

test("parse gives a plain-mode root for a Markdown file", () => {
  const { tree, diagnostics } = core.parse(new TextEncoder().encode("# Hi\n"), {
    fileName: "a.md",
  });
  expect(tree.mode).toBe("plain");
  expect(tree.children.map((child) => child.type)).toEqual(["heading"]);
  expect(diagnostics).toEqual([]);
});
