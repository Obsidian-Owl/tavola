import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../../../..");
const FIXTURE = "packages/core/test/lint/fixtures/slow-regexes.ts";
const SOURCES = ["packages/core/src", "packages/assets/src", "packages/cli/src"];
/** A disable comment that names a regexp rule, or names no rule and so turns off every rule. */
const DISABLE =
  /(?:oxlint|eslint)-disable(?:[^\n]*regexp|(?:-next-line|-line)?[ \t]*(?:\*\/|--|$))/mu;
const RULES = ["regexp/no-super-linear-backtracking", "regexp/no-super-linear-move"];

interface Config {
  [key: string]: unknown;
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
  expect(config["jsPlugins"]).toEqual(expect.arrayContaining(["eslint-plugin-regexp"]));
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

test("the root lint config reports a slow regex in each of the three source folders", () => {
  // A probe file in each folder proves that no ignore pattern or override skips the folder.
  const probes = SOURCES.map((folder) => `${folder}/regex-lint-probe.ts`);
  // A run killed before its cleanup leaves a probe behind, so clear any first.
  for (const probe of probes) rmSync(join(ROOT, probe), { force: true });
  try {
    for (const probe of probes)
      writeFileSync(join(ROOT, probe), "export const blanks = /[ \\t]+$/;\n");
    const run = spawnSync("pnpm", ["exec", "oxlint", "-f", "json", ...probes], {
      cwd: ROOT,
      encoding: "utf8",
    });
    const report: { diagnostics: { code: string; filename: string }[] } = JSON.parse(run.stdout);
    const flagged = report.diagnostics
      .filter((diagnostic) => diagnostic.code === "regexp(no-super-linear-move)")
      .map((diagnostic) => diagnostic.filename);
    expect(flagged.toSorted()).toEqual(probes.toSorted());
  } finally {
    for (const probe of probes) rmSync(join(ROOT, probe), { force: true });
  }
});

test("no source file turns off a regexp rule, or every rule, with a lint comment", () => {
  const disabled = SOURCES.flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => DISABLE.test(readFileSync(join(ROOT, folder, file), "utf8"))),
  );
  expect(disabled).toEqual([]);
});
