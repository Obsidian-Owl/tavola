import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import type { FactoryConfig } from "../src/config.ts";
import { loadLexicon } from "../src/lexicon.ts";
import { checkNames, checkRatchet, findSymbols, type NameProblem } from "../src/names.ts";
import { BASE_CONFIG, Fixture } from "./fixture.ts";
import { namesRepo, runNames } from "./scenarios/names-fixture.ts";

const REPOSITORY = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const NAMES_CONFIG: FactoryConfig = {
  ...BASE_CONFIG,
  names: {
    paths: [
      { glob: "src/**/*.ts", case: "kebab-case" },
      { glob: "docs/**/*.md", case: "kebab-case" },
      { glob: "features/*/", case: "NNN-kebab-case" },
    ],
    exclude: ["docs/archive/**"],
    schemaCases: { "schemas/deck.schema.json": "kebab-case" },
    externalKeys: [],
  },
};

function rulesRepo(files: Record<string, string>): Fixture {
  return new Fixture(
    {
      ...files,
      "docs/factory/names.md": readFileSync(join(REPOSITORY, "docs/factory/names.md"), "utf8"),
      "docs/glossary.md": readFileSync(join(REPOSITORY, "docs/glossary.md"), "utf8"),
    },
    NAMES_CONFIG,
  );
}

function faultsOf(files: Record<string, string>): string[] {
  const fixture = rulesRepo(files);
  const lexicon = loadLexicon(fixture.root);
  return checkNames(fixture.root, NAMES_CONFIG, lexicon, Object.keys(files)).map(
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
});

describe("name checks", () => {
  it("checks the property names of a class and an interface", () => {
    const text =
      "export interface Result {\n  parse_tree: string;\n}\nexport class Tree {\n  max_depth = 1;\n}\n";
    assert.deepEqual(faultsOf({ "src/result.ts": text }), ["parse_tree", "max_depth"]);
  });

  it("gives no fault, not even a path fault, for a file that does not parse", () => {
    assert.deepEqual(faultsOf({ "src/BrokenFile.ts": "const parse_tree = (;\n" }), []);
    assert.deepEqual(faultsOf({ "src/GoodFile.ts": "export const ONE = 1;\n" }), ["GoodFile"]);
  });

  it("needs UPPER_SNAKE for a module constant asserted as const", () => {
    const text =
      'export const defaultOptions = { depth: 1 } as const;\nconst stepNames = ["red"] as const;\nexport const parseOptions = { depth: 1 };\n';
    assert.deepEqual(faultsOf({ "src/options.ts": text }), ["defaultOptions", "stepNames"]);
  });

  it("finds a module let or var as a symbol", () => {
    const fixture = rulesRepo({
      "src/state.ts": "export let documentState = 1;\nvar documentCount = 0;\n",
    });
    const names = findSymbols(fixture.root, NAMES_CONFIG, "document").map((symbol) => symbol.name);
    assert.deepEqual(names, ["documentState", "documentCount"]);
  });

  it("reports a schema that is not valid JSON, which the hook skips", () => {
    assert.deepEqual(faultsOf({ "schemas/deck.schema.json": "{\n" }), ["schemas/deck.schema.json"]);
    const fixture = rulesRepo({ "schemas/deck.schema.json": "{\n" });
    const input = JSON.stringify({ tool_input: { file_path: "schemas/deck.schema.json" } });
    const run = runNames(fixture, ["--hook"], input);
    assert.equal(run.code, 0, run.output);
    assert.equal(run.output.trim(), "");
  });

  it("checks each dot-separated part of a file name", () => {
    assert.deepEqual(faultsOf({ "docs/delivery.Roadmap.md": "# Roadmap\n" }), ["Roadmap"]);
  });
});

describe("more name checks", () => {
  it("needs the NNN- prefix on a feature folder", () => {
    const faults = faultsOf({
      "features/name-checks/brief.md": "# Brief\n",
      "features/002-name-checks/brief.md": "# Brief\n",
    });
    assert.deepEqual(faults, ["name-checks"]);
  });

  it("reports a schema that names.schemaCases does not list", () => {
    const faults = faultsOf({
      "schemas/deck.schema.json": "{}",
      "schemas/chart.schema.json": "{}",
    });
    assert.deepEqual(faults, ["schemas/chart.schema.json"]);
  });

  it("counts the ratchet by rule, not in total", () => {
    const baseline = [{ rule: "names §3", file: "src/a.ts", name: "handleOld" }];
    const swapped = { ...fault("dataValue"), rule: "names §4" };
    const result = checkRatchet([swapped], baseline);
    assert.deepEqual(result.failures, [swapped]);
    assert.deepEqual(result.advice, [
      "names §3: 0 faults, and the baseline holds 1. Run factory:names --write to lower the baseline to 0, and commit it.",
    ]);
  });
});

const PLAN = `# Plan

| New public name | Glossary term | Existing names searched |
|---|---|---|
| \`loadPresentation\` | Deck | None |
`;

describe("plan Names check", () => {
  it("reads an absolute plan path, and reports a synonym in a row", () => {
    const fixture = namesRepo({ "features/001-fixture/plan.md": PLAN });
    const run = runNames(fixture, ["--plan", join(fixture.root, "features/001-fixture/plan.md")]);
    assert.equal(run.code, 1, run.output);
    assert.match(run.output, /loadPresentation: "presentation" is a synonym/);
  });

  it("names the missing glossary word on its own", () => {
    const plan = PLAN.replace("loadPresentation", "loadZorble");
    const fixture = namesRepo({ "features/001-fixture/plan.md": plan });
    const run = runNames(fixture, ["--plan", "features/001-fixture/plan.md"]);
    assert.match(run.output, /loadZorble: "zorble" has no glossary row/);
  });

  it("stops with a usage error for a missing plan or a plan with no Names table", () => {
    const fixture = namesRepo({ "features/001-fixture/plan.md": "# Plan\n" });
    assert.equal(runNames(fixture, ["--plan", "features/001-fixture/nope.md"]).code, 2);
    const run = runNames(fixture, ["--plan", "features/001-fixture/plan.md"]);
    assert.equal(run.code, 2);
    assert.match(run.output, /has no Names table/);
  });
});

describe("baseline", () => {
  it("counts each key, so a second fault of a known name still fails", () => {
    const baseline = [{ rule: "names §3", file: "src/a.ts", name: "handleOld" }];
    const result = checkRatchet([fault("handleOld"), fault("handleOld")], baseline);
    assert.equal(result.failures.length, 1);
  });

  it("lets the hook skip a baseline fault and an excluded file, and report a new fault", () => {
    const text = "export function handleOld(): void {}\nexport function handleNew(): void {}\n";
    const fixture = rulesRepo({
      "src/old.ts": text,
      "docs/archive/Old.md": "# Old\n",
      "tools/factory/names-baseline.json": JSON.stringify([
        { rule: "names §3", file: "src/old.ts", name: "handleOld" },
      ]),
    });
    const hook = (file: string) =>
      runNames(fixture, ["--hook"], JSON.stringify({ tool_input: { file_path: file } }));
    const run = hook(join(fixture.root, "src/old.ts"));
    assert.equal(run.code, 2, run.output);
    assert.match(run.output, /handleNew/);
    assert.doesNotMatch(run.output, /handleOld/);
    assert.equal(hook("docs/archive/Old.md").code, 0);
  });
});
