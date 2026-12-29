import { expect, test } from "vitest";
import * as core from "../../src/index.ts";

test("@tavola/core exports parse, validate, the rule registry, the Tavola YAML parser and the dataset CSV reader", () => {
  expect(Object.keys(core).toSorted()).toEqual([
    "FILE_LIMIT",
    "RULE_ROWS",
    "buildFileDiagnostic",
    "findSettingFault",
    "parse",
    "parseDatasetCsv",
    "parseTavolaYaml",
    "toJsonValue",
    "toRuleUrl",
    "validate",
  ]);
});

test("parse gives a plain-mode root for a Markdown file", () => {
  const { tree, diagnostics } = core.parse(new TextEncoder().encode("# Hi\n"), {
    fileName: "a.md",
  });
  expect(tree.mode).toBe("plain");
  expect(tree.children.map((child) => child.type)).toEqual(["heading"]);
  expect(diagnostics).toEqual([]);
});
