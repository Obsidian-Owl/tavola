import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import type { FactoryConfig } from "../src/config.ts";
import { loadLexicon } from "../src/lexicon.ts";
import { checkNames, checkRatchet, type NameProblem } from "../src/names.ts";
import { BASE_CONFIG, Repo } from "./helpers.ts";

const REPOSITORY = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const NAMES_CONFIG: FactoryConfig = {
  ...BASE_CONFIG,
  names: {
    paths: [{ glob: "docs/**/*.md", case: "kebab-case" }],
    exclude: [],
    schemaCases: {},
    externalKeys: [],
  },
};

function faultsOf(files: Record<string, string>): string[] {
  const repo = new Repo(
    {
      ...files,
      "docs/factory/names.md": readFileSync(join(REPOSITORY, "docs/factory/names.md"), "utf8"),
      "docs/glossary.md": readFileSync(join(REPOSITORY, "docs/glossary.md"), "utf8"),
    },
    NAMES_CONFIG,
  );
  const lexicon = loadLexicon(repo.root);
  return checkNames(repo.root, NAMES_CONFIG, lexicon, Object.keys(files)).map(
    (problem) => problem.name,
  );
}

const fault = (name: string): NameProblem => ({
  file: "src/a.ts",
  line: 1,
  rule: "names §3",
  name,
  fix: "use a verb",
});

describe("ratchet", () => {
  it("passes a rename that keeps the count of a rule", () => {
    const baseline = [{ rule: "names §3", file: "src/a.ts", name: "handleOld" }];
    const result = checkRatchet([fault("handleNew")], baseline);
    assert.deepEqual(result.failures, []);
    assert.deepEqual(result.advice, []);
  });

  it("lists every fault of a rule above the baseline when each one is in it", () => {
    const baseline = [{ rule: "names §3", file: "src/a.ts", name: "handleOld" }];
    const result = checkRatchet([fault("handleOld"), fault("handleOld")], baseline);
    assert.equal(result.failures.length, 2);
  });
});

describe("name checks", () => {
  it("checks the property names of a class and an interface", () => {
    const text =
      "export interface Result {\n  parse_tree: string;\n}\nexport class Tree {\n  max_depth = 1;\n}\n";
    assert.deepEqual(faultsOf({ "src/result.ts": text }), ["parse_tree", "max_depth"]);
  });

  it("gives no fault for a file that does not parse", () => {
    assert.deepEqual(faultsOf({ "src/broken.ts": "const parse_tree = (;\n" }), []);
  });

  it("checks each dot-separated part of a file name", () => {
    assert.deepEqual(faultsOf({ "docs/delivery.Roadmap.md": "# Roadmap\n" }), ["Roadmap"]);
  });
});
