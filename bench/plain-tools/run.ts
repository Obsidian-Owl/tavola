// Runs every cloud check of SL-06 and writes one JSON line for each (research row "Results").
// `node run.ts --out FILE` runs the checks. `node run.ts --report FILE...` prints the report tables.
// Throw-away harness for SL-06: this branch never merges.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildCases, buildNonCanonicalInputs, shapes, type TavolaValue } from "./cases.ts";
import { formatYaml, renderCanonicalYaml, setExtraHazardForms, timestampForm } from "./canonical-writer.ts";
import { buildSaveResult, formatWithMdformat, formatWithPrettier } from "./format.ts";
import { loadWithJsYaml } from "./read-js.ts";
import { renderWithGitHub, renderWithMarkdownIt, renderWithMicromark, renderWithVsCodeStandIn } from "./render.ts";
import { renderReport } from "./report.ts";
import { findProbes, readSample, writeSamples } from "./samples.ts";
import { buildSlugRows } from "./slugs.ts";
import { findVisibleComments, openBrowser } from "./visible-text.ts";

const here = import.meta.dirname;
const displayFiles = ["quarterly-review.tavola.md", "headings.tavola.md", "table.tavola.md", "rich-blocks.tavola.md", "two-assets.tavola.md"];

function getVersion(name: string): string {
  return JSON.parse(readFileSync(join(here, "node_modules", name, "package.json"), "utf8")).version;
}

function isSameValue(actual: unknown, expected: unknown): boolean {
  if (typeof actual === "number" && typeof expected === "number") return actual === expected;
  if (Array.isArray(actual) && Array.isArray(expected)) {
    return actual.length === expected.length && actual.every((item, index) => isSameValue(item, expected[index]));
  }
  if (actual && expected && typeof actual === "object" && typeof expected === "object" && !Array.isArray(actual)) {
    const actualKeys = Object.keys(actual).sort();
    const expectedKeys = Object.keys(expected).sort();
    return (
      actualKeys.join() === expectedKeys.join() &&
      actualKeys.every((key) => isSameValue((actual as Record<string, unknown>)[key], (expected as Record<string, unknown>)[key]))
    );
  }
  return actual === expected;
}

// The first path where a reader's value differs from the Tavola value.
function findDifference(actual: unknown, expected: unknown, path = ""): { path: string; actual: unknown; expected: unknown } | undefined {
  if (isSameValue(actual, expected)) return undefined;
  if (actual && expected && typeof actual === "object" && typeof expected === "object") {
    for (const key of Object.keys(expected)) {
      const found = findDifference((actual as Record<string, unknown>)[key], (expected as Record<string, unknown>)[key], `${path}/${key}`);
      if (found) return found;
    }
  }
  return { path: path || "/", actual, expected };
}

async function runChecks(): Promise<Record<string, unknown>[]> {
  writeSamples();
  const rows: Record<string, unknown>[] = [];
  const browser = await openBrowser();
  const setUps = [
    { tool: "GitHub", version: "github.com, 26 December 2026", view: "file view", render: (name: string, _text: string) => renderWithGitHub(name) },
    { tool: "markdown-it", version: getVersion("markdown-it"), view: "defaults", render: (_name: string, text: string) => renderWithMarkdownIt(text) },
    { tool: "micromark", version: getVersion("micromark"), view: "defaults with GFM", render: (_name: string, text: string) => renderWithMicromark(text) },
    { tool: "VS Code stand-in", version: `markdown-it ${getVersion("markdown-it")}`, view: "html and linkify on", render: (_name: string, text: string) => renderWithVsCodeStandIn(text) },
  ];
  for (const setUp of setUps) {
    for (const name of displayFiles) {
      const text = readSample(name);
      const probes = findProbes(text);
      const visibility = await findVisibleComments(browser, setUp.render(name, text), probes);
      rows.push({
        check: "display", scenario: ["S-001", "S-004"], tool: setUp.tool, version: setUp.version, view: setUp.view, input: name,
        verdict: visibility.shownProbes.length === 0 ? "hidden" : "shown",
        evidence: { probes: probes.length, shownProbes: visibility.shownProbes, escapedLines: visibility.escapedLines.slice(0, 3) },
      });
    }
  }
  await browser.close();

  const slugText = readSample("slugs.tavola.md");
  for (const row of buildSlugRows(slugText, renderWithGitHub("slugs.tavola.md"))) {
    rows.push({ check: "slug", scenario: ["S-003"], tool: "GitHub", version: "github.com, 26 December 2026", view: "file view", input: row.heading, verdict: row.equal ? "equal" : "differs", evidence: row });
  }

  const mdformatVersion = execFileSync(join(here, ".venv/bin/python"), ["-I", "-c", "import mdformat;print(mdformat.__version__)"], { encoding: "utf8" }).trim();
  for (const name of displayFiles) {
    const text = readSample(name);
    for (const [tool, version, format] of [
      ["Prettier", getVersion("prettier"), formatWithPrettier],
      ["mdformat", mdformatVersion, formatWithMdformat],
    ] as const) {
      const result = buildSaveResult(text, await format(text));
      const kept = result.lostComments.length === 0 && result.assetSectionKept !== false;
      rows.push({ check: "save", scenario: ["S-002"], tool, version, view: "defaults", input: name, verdict: kept ? "kept" : "changed", evidence: result });
    }
  }

  const cases = buildCases();
  const texts = JSON.stringify(cases.map((yamlCase) => yamlCase.yaml));
  const readers = [
    { tool: "js-yaml", version: getVersion("js-yaml"), results: loadWithJsYaml(JSON.parse(texts)) },
    { tool: "PyYAML", version: "6.0.5", results: JSON.parse(execFileSync(join(here, ".venv/bin/python"), ["-I", join(here, "read_py.py")], { input: texts, encoding: "utf8" })) },
    { tool: "go-yaml", version: "go.yaml.in/yaml/v4 v4.0.0", results: JSON.parse(execFileSync(join(here, "out/read-go"), [], { input: texts, encoding: "utf8" })) },
  ];
  for (const reader of readers) {
    cases.forEach((yamlCase, index) => {
      const result = reader.results[index] as { value?: TavolaValue; error?: string };
      const difference = result.error ? { path: "/", actual: result.error, expected: "a value" } : findDifference(result.value, yamlCase.expected);
      rows.push({ check: "yaml-values", scenario: ["S-005"], tool: reader.tool, version: reader.version, view: "default safe load", input: yamlCase.id, verdict: difference ? "differs" : "same", evidence: difference ?? {} });
    });
  }

  // FR-010: the same cases, with the proposed fix that quotes the YAML 1.1 timestamp form.
  setExtraHazardForms([timestampForm]);
  const fixedTexts = JSON.stringify(cases.map((yamlCase) => renderCanonicalYaml(yamlCase.expected, shapes[yamlCase.block])));
  setExtraHazardForms([]);
  const fixedReaders = [
    { tool: "js-yaml", version: getVersion("js-yaml"), results: loadWithJsYaml(JSON.parse(fixedTexts)) },
    { tool: "PyYAML", version: "6.0.5", results: JSON.parse(execFileSync(join(here, ".venv/bin/python"), ["-I", join(here, "read_py.py")], { input: fixedTexts, encoding: "utf8" })) },
    { tool: "go-yaml", version: "go.yaml.in/yaml/v4 v4.0.0", results: JSON.parse(execFileSync(join(here, "out/read-go"), [], { input: fixedTexts, encoding: "utf8" })) },
  ];
  for (const reader of fixedReaders) {
    cases.forEach((yamlCase, index) => {
      const result = reader.results[index] as { value?: TavolaValue; error?: string };
      const difference = result.error ? { path: "/", actual: result.error, expected: "a value" } : findDifference(result.value, yamlCase.expected);
      rows.push({ check: "yaml-values-fixed", scenario: ["S-005"], tool: reader.tool, version: reader.version, view: "timestamps quoted", input: yamlCase.id, verdict: difference ? "differs" : "same", evidence: difference ?? {} });
    });
  }

  const formatInputs = [
    ...cases.map((yamlCase) => ({ id: yamlCase.id, block: yamlCase.block, yaml: yamlCase.yaml })),
    ...buildNonCanonicalInputs().map((input, index) => ({ id: `input-${String(index + 1).padStart(2, "0")}`, ...input })),
  ];
  for (const input of formatInputs) {
    const first = formatYaml(input.yaml, shapes[input.block]);
    const second = formatYaml(first, shapes[input.block]);
    rows.push({ check: "format", scenario: ["S-006"], tool: "throw-away canonical writer", version: "branch", view: "two runs", input: input.id, verdict: first === second ? "stable" : "changed", evidence: { firstRunChangedInput: first !== input.yaml } });
  }
  return rows;
}

const args = process.argv.slice(2);
if (args[0] === "--report") {
  const rows = args.slice(1).flatMap((file) => readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line)));
  process.stdout.write(renderReport(rows));
} else {
  const out = args[args.indexOf("--out") + 1] ?? "results-cloud.jsonl";
  const rows = await runChecks();
  writeFileSync(out, `${rows.map((row) => JSON.stringify(row)).join("\n")}\n`);
  process.stdout.write(`${rows.length} result lines in ${out}\n`);
}
