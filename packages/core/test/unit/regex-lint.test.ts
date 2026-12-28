import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseSync } from "oxc-parser";
import { expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../../../..");
const FIXTURE = "packages/core/test/lint/fixtures/slow-regexes.ts";
const SOURCES = ["packages/core/src", "packages/assets/src", "packages/cli/src"];
const DIRECTIVE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?=\s|$)([\s\S]*)$/u;
const RULES = ["regexp/no-super-linear-backtracking", "regexp/no-super-linear-move"];

interface Config {
  [key: string]: unknown;
  overrides: { files: string[]; rules: Record<string, unknown> }[];
}

/** True when a comment's text is a lint disable that names a regexp rule, or names no rule. */
function turnsOffRegexRules(comment: string): boolean {
  const directive = DIRECTIVE.exec(comment);
  if (directive === null) return false;
  // A rule list ends at "--", where the reason starts. An empty list turns off every rule.
  const rules = (directive[1] ?? "").split("--")[0]?.trim() ?? "";
  return rules === "" || /regexp\/|no-super-linear/u.test(rules);
}

/** The comments of a TypeScript source, read by a parser, so a string or regex holds none. */
function findRegexDisables(source: string): string[] {
  return parseSync("source.ts", source)
    .comments.map((comment) => comment.value)
    .filter(turnsOffRegexRules);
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
  // A probe in each folder of a copy of the tree proves that no ignore pattern or override skips
  // the folder. The copy keeps the real source folders untouched while other tests read them.
  const copy = mkdtempSync(join(tmpdir(), "tavola-regex-tree-"));
  const plugin = createRequire(join(ROOT, "package.json")).resolve("eslint-plugin-regexp");
  const { $schema: _schema, ...config } = readConfig();
  writeFileSync(join(copy, ".oxlintrc.json"), JSON.stringify({ ...config, jsPlugins: [plugin] }));
  const probes = SOURCES.map((folder) => `${folder}/regex-lint-probe.ts`);
  for (const [index, folder] of SOURCES.entries()) {
    mkdirSync(join(copy, folder), { recursive: true });
    writeFileSync(join(copy, probes[index] ?? ""), "export const blanks = /[ \\t]+$/;\n");
  }
  const oxlint = join(ROOT, "node_modules/.bin/oxlint");
  const run = spawnSync(oxlint, ["-c", ".oxlintrc.json", "-f", "json", ...probes], {
    cwd: copy,
    encoding: "utf8",
  });
  const report: { diagnostics: { code: string; filename: string }[] } = JSON.parse(run.stdout);
  const flagged = report.diagnostics
    .filter((diagnostic) => diagnostic.code === "regexp(no-super-linear-move)")
    .map((diagnostic) => diagnostic.filename);
  expect(flagged.toSorted()).toEqual(probes.toSorted());
});

test.each([
  "// oxlint-disable-next-line",
  "/* oxlint-disable */",
  "// eslint-disable-line",
  "// oxlint-disable-next-line -- a reason only",
  "/* eslint-disable -- why */",
  "// oxlint-disable-next-line regexp/no-super-linear-move",
  "// eslint-disable-line id-length, regexp/no-super-linear-backtracking -- why",
  "/* oxlint-disable-next-line\n   regexp/no-super-linear-move */",
  "// oxlint-disable-next-line no-super-linear-move",
])("the disable check finds %j", (comment) => {
  expect(findRegexDisables(`${comment}\nconst blanks = 1;\n`)).toHaveLength(1);
});

test.each([
  "// oxlint-disable-next-line id-length",
  "// oxlint-disable-next-line id-length -- regexp is named in the reason only",
  "// see https://example.org/oxlint-disable",
  "/* a comment about regexp rules */",
  'const open = "/*"; const close = "*/";',
])("the disable check passes %j", (comment) => {
  expect(findRegexDisables(`${comment}\nconst blanks = 1;\n`)).toEqual([]);
});

test("a string that holds a comment start hides no disable", () => {
  const source =
    'const open = "/*";\n// oxlint-disable-next-line\nconst blanks = 1;\nconst close = "*/";\n';
  expect(findRegexDisables(source)).toHaveLength(1);
});

test("no lint config but the root .oxlintrc.json exists, since one could turn the rules off", () => {
  const skipped = /(?:^|\/)(?:node_modules|\.git|dist|\.stryker-tmp)(?:\/|$)/u;
  const listed = readdirSync(ROOT, { recursive: true, encoding: "utf8" }).filter(
    (file) => !skipped.test(file),
  );
  const nested = listed.filter(
    (file) =>
      file !== ".oxlintrc.json" &&
      /(?:^|\/)\.?(?:oxlint|eslint)(?:rc|\.config)(?:\.\w+)*$/u.test(file),
  );
  expect(listed.length).toBeGreaterThan(100);
  expect(nested).toEqual([]);
});

test("no source file turns off a regexp rule, or every rule, with a lint comment", () => {
  const disabled = SOURCES.flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => findRegexDisables(readFileSync(join(ROOT, folder, file), "utf8")).length),
  );
  expect(disabled).toEqual([]);
});
