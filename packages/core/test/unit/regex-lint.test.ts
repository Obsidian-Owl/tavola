import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../../../..");
const FIXTURE = "packages/core/test/lint/fixtures/slow-regexes.ts";
const RULES = ["regexp/no-super-linear-backtracking", "regexp/no-super-linear-move"];

interface Config {
  jsPlugins: string[];
  overrides: { files: string[]; rules: Record<string, unknown> }[];
}

function readConfig(): Config {
  return JSON.parse(readFileSync(join(ROOT, ".oxlintrc.json"), "utf8"));
}

function regexOverrides(config: Config): Config["overrides"] {
  return config.overrides.filter((override) => RULES.some((rule) => rule in override.rules));
}

test("lint bans slow regexes in the core, assets and cli sources", () => {
  const config = readConfig();
  expect(config.jsPlugins).toContain("eslint-plugin-regexp");
  const overrides = regexOverrides(config);
  expect(overrides.map((override) => override.files)).toEqual([
    ["packages/core/src/**/*.ts", "packages/assets/src/**/*.ts", "packages/cli/src/**/*.ts"],
  ]);
  for (const rule of RULES) expect(overrides[0]?.rules[rule]).toBe("error");
});

test("the regex rules report each slow line of the seeded file, and no other line", () => {
  const [ban] = regexOverrides(readConfig());
  // A config in a temporary folder can't find the plugin by name, so give its full path.
  const plugin = createRequire(join(ROOT, "package.json")).resolve("eslint-plugin-regexp");
  const configPath = join(mkdtempSync(join(tmpdir(), "tavola-regex-lint-")), "oxlintrc.json");
  writeFileSync(configPath, JSON.stringify({ jsPlugins: [plugin], rules: ban?.rules }));
  const run = spawnSync(
    "pnpm",
    ["exec", "oxlint", "--disable-nested-config", "-c", configPath, "-f", "json", FIXTURE],
    { cwd: ROOT, encoding: "utf8" },
  );
  const report: { diagnostics: { code: string; labels: { span: { line: number } }[] }[] } =
    JSON.parse(run.stdout);
  const lines = new Set(report.diagnostics.map((diagnostic) => diagnostic.labels[0]?.span.line));
  const slowLines = readFileSync(join(ROOT, FIXTURE), "utf8")
    .split("\n")
    .flatMap((text, index) => (text.endsWith("// slow") ? [index + 1] : []));
  expect(slowLines).toHaveLength(3);
  expect([...lines].toSorted((left = 0, right = 0) => left - right)).toEqual(slowLines);
  expect(new Set(report.diagnostics.map((diagnostic) => diagnostic.code))).toEqual(
    new Set(RULES.map((rule) => `regexp(${rule.slice("regexp/".length)})`)),
  );
});
