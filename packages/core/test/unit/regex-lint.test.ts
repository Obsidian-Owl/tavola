import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseSync } from "oxc-parser";
import { expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../../../..");
const FIXTURE = "packages/core/test/lint/fixtures/quadratic-regexes.ts";
const SOURCES = ["packages/core/src", "packages/assets/src", "packages/cli/src"];
const DIRECTIVE = /^\s*(?:oxlint|eslint)-disable(?:-next-line|-line)?(?=\s|$)([\s\S]*)$/u;
// A config in a temporary folder can't find the plugin by name, so give its full path.
const PLUGIN = createRequire(join(ROOT, "package.json")).resolve("eslint-plugin-regexp");
/** Folders that lint skips too: node_modules anywhere, and the root paths below. */
const SKIPPED = /^(?:\.git|\.stryker-tmp|packages\/[^/]+\/dist)$|(?:^|\/)node_modules$/u;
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

interface Report {
  diagnostics: { code: string; filename: string; labels: { span: { line: number } }[] }[];
}

/** Runs oxlint with one config on some files, in a folder, and gives its JSON report. */
function lint(folder: string, configPath: string, files: string[]): Report {
  const oxlint = join(ROOT, "node_modules/.bin/oxlint");
  const args = ["--disable-nested-config", "-c", configPath, "-f", "json", ...files];
  return JSON.parse(spawnSync(oxlint, args, { cwd: folder, encoding: "utf8" }).stdout);
}

/** The files of the repository below a folder, without entering the folders that lint skips. */
function listFiles(folder: string): string[] {
  return readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = folder === "" ? entry.name : `${folder}/${entry.name}`;
    if (!entry.isDirectory()) return [path];
    return SKIPPED.test(path) ? [] : listFiles(path);
  });
}

function git(args: string[]) {
  return spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });
}

function readConfig(): Config {
  return JSON.parse(readFileSync(join(ROOT, ".oxlintrc.json"), "utf8"));
}

function regexOverrides(config: Config): Config["overrides"] {
  return config.overrides.filter((override) => RULES.some((rule) => rule in override.rules));
}

test("lint bans quadratic regexes in the core, assets and cli sources", () => {
  const config = readConfig();
  expect(config["jsPlugins"]).toEqual(expect.arrayContaining(["eslint-plugin-regexp"]));
  const overrides = regexOverrides(config);
  expect(overrides.map((override) => override.files)).toEqual([
    ["packages/core/src/**/*.ts", "packages/assets/src/**/*.ts", "packages/cli/src/**/*.ts"],
  ]);
  for (const rule of RULES) expect(overrides[0]?.rules[rule]).toBe("error");
});

test("the regex rules report each quadratic line of the seeded file, and no other line", () => {
  const [ban] = regexOverrides(readConfig());
  const configPath = join(mkdtempSync(join(tmpdir(), "tavola-regex-lint-")), "oxlintrc.json");
  writeFileSync(configPath, JSON.stringify({ jsPlugins: [PLUGIN], rules: ban?.rules }));
  const report = lint(ROOT, configPath, [FIXTURE]);
  const lines = new Set(report.diagnostics.map((diagnostic) => diagnostic.labels[0]?.span.line));
  const quadraticLines = readFileSync(join(ROOT, FIXTURE), "utf8")
    .split("\n")
    .flatMap((text, index) => (text.endsWith("// quadratic") ? [index + 1] : []));
  expect(quadraticLines).toHaveLength(3);
  expect([...lines].toSorted((left = 0, right = 0) => left - right)).toEqual(quadraticLines);
  expect(new Set(report.diagnostics.map((diagnostic) => diagnostic.code))).toEqual(
    new Set(RULES.map((rule) => `regexp(${rule.slice("regexp/".length)})`)),
  );
});

test("the root lint config reports a quadratic regex in each of the three source folders", () => {
  // A probe in each folder of a copy of the tree proves that no ignore pattern or override of the
  // root config skips the folder. A later test bans every other lint config. The copy keeps the
  // real source folders untouched while other tests read them.
  const copy = mkdtempSync(join(tmpdir(), "tavola-regex-tree-"));
  const { $schema: _schema, ...config } = readConfig();
  writeFileSync(join(copy, ".oxlintrc.json"), JSON.stringify({ ...config, jsPlugins: [PLUGIN] }));
  const probes = SOURCES.map((folder) => `${folder}/regex-lint-probe.ts`);
  for (const [index, folder] of SOURCES.entries()) {
    mkdirSync(join(copy, folder), { recursive: true });
    writeFileSync(join(copy, probes[index] ?? ""), "export const blanks = /[ \\t]+$/;\n");
  }
  const report = lint(copy, ".oxlintrc.json", probes);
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

test("a string that holds a slash pair hides no disable on its line", () => {
  const source = 'const url = "https://a"; // oxlint-disable-line regexp/no-super-linear-move\n';
  expect(findRegexDisables(source)).toHaveLength(1);
});

test("a string that holds a comment start hides no disable", () => {
  const source =
    'const open = "/*";\n// oxlint-disable-next-line\nconst blanks = 1;\nconst close = "*/";\n';
  expect(findRegexDisables(source)).toHaveLength(1);
});

test("no lint config or ignore file but the root .oxlintrc.json exists, since one could turn the rules off", () => {
  const listed = listFiles("");
  const nested = listed.filter(
    (file) =>
      file !== ".oxlintrc.json" &&
      /(?:^|\/)\.?(?:(?:oxlint|eslint)(?:rc|\.config)(?:\.\w+)*|(?:oxlint|eslint)ignore)$/u.test(
        file,
      ),
  );
  expect(listed.length).toBeGreaterThan(100);
  expect(nested).toEqual([]);
});

test("no tracked file is git-ignored, since lint skips each ignored file", () => {
  // A Stryker sandbox is no git work tree, so it has no ignore rules to check.
  if (git(["rev-parse", "--is-inside-work-tree"]).stdout.trim() !== "true") return;
  const ignored = git(["ls-files", "--cached", "--ignored", "--exclude-standard"]);
  expect(ignored.status).toBe(0);
  expect(ignored.stdout.split("\n").filter(Boolean)).toEqual([]);
});

test("no source file turns off a regexp rule, or every rule, with a lint comment", () => {
  const disabled = SOURCES.flatMap((folder) =>
    readdirSync(join(ROOT, folder), { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .filter((file) => findRegexDisables(readFileSync(join(ROOT, folder, file), "utf8")).length),
  );
  expect(disabled).toEqual([]);
});
