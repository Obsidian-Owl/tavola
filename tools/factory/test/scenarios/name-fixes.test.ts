import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const OXLINT_CONFIG = join(REPO_ROOT, ".oxlintrc.json");
const NAME_RULES: readonly string[] = ["id-length", "id-denylist"];
const COVERAGE_GATES: readonly string[] = [
  "--test-coverage-lines=85",
  "--test-coverage-branches=75",
  "--test-coverage-functions=85",
];

function readRepositoryText(path: string): string {
  return readFileSync(join(REPO_ROOT, path), "utf8");
}

/** The body of one `mise` task: the lines from its header to the next table header. */
function findTaskBody(mise: string, task: string): string | undefined {
  const headers = [`[tasks."${task}"]\n`, `[tasks.${task}]\n`];
  const header = headers.find((candidate) => mise.includes(candidate));
  if (header === undefined) return undefined;
  const rest = mise.slice(mise.indexOf(header) + header.length);
  const end = rest.search(/^\[/m);
  return end === -1 ? rest : rest.slice(0, end);
}

/** Whether one `.oxlintrc.json` override turns off a name rule. */
function isNameExemption(override: unknown): boolean {
  if (typeof override !== "object" || override === null || !("rules" in override)) return false;
  const { rules } = override;
  if (typeof rules !== "object" || rules === null) return false;
  return Object.entries(rules).some(
    ([rule, setting]) => NAME_RULES.includes(rule) && isOffSetting(setting),
  );
}

/** Whether an oxlint rule setting turns the rule off: "off", "allow" or 0, alone or first in a list. */
function isOffSetting(setting: unknown): boolean {
  const severity: unknown = Array.isArray(setting) ? setting[0] : setting;
  return severity === "off" || severity === "allow" || severity === 0;
}

/** The value of one key of a parsed JSON object, or undefined. */
function findField(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  const entry = Object.entries(value).find(([name]) => name === key);
  return entry === undefined ? undefined : (entry[1] as unknown);
}

/** The overrides of an oxlint config that turn off a name rule. */
function findNameExemptions(config: unknown): unknown[] {
  if (typeof config !== "object" || config === null || !("overrides" in config)) return [];
  const { overrides } = config;
  return Array.isArray(overrides) ? overrides.filter((override) => isNameExemption(override)) : [];
}

describe("name fixes in tools/factory", () => {
  it("002/S-001 the name ratchet reports 0 faults, and the baseline holds no fault", () => {
    const result = spawnSync("node", ["tools/factory/src/cli.ts", "names", "--ratchet"], {
      cwd: REPO_ROOT,
      encoding: "utf8",
    });
    const output = `${result.stdout}\n${result.stderr}`;
    assert.equal(result.status, 0, output);
    assert.match(result.stdout, /^factory names: 0 fault\(s\)/m, output);
    const baseline: unknown = JSON.parse(readRepositoryText("tools/factory/names-baseline.json"));
    assert.deepEqual(baseline, [], "tools/factory/names-baseline.json still lists old faults");
  });

  it("002/S-002 lint checks tools/factory with both name rules on, and reports no name fault", () => {
    const config: unknown = JSON.parse(readRepositoryText(".oxlintrc.json"));
    const topRules = findField(config, "rules");
    for (const rule of NAME_RULES) {
      const setting = findField(topRules, rule);
      assert.ok(
        setting !== undefined && !isOffSetting(setting),
        `.oxlintrc.json turns off ${rule}`,
      );
    }
    const exemptions = findNameExemptions(config);
    assert.deepEqual(exemptions, [], "an .oxlintrc.json override turns off a name rule");
    const result = spawnSync(
      join(REPO_ROOT, "node_modules/.bin/oxlint"),
      ["-c", OXLINT_CONFIG, "-f", "json", "tools/factory"],
      { cwd: REPO_ROOT, encoding: "utf8" },
    );
    const output = `${result.stdout}\n${result.stderr}`;
    assert.equal(result.status, 0, output);
    const report: unknown = JSON.parse(result.stdout);
    const fileCount = findField(report, "number_of_files");
    assert.ok(typeof fileCount === "number" && fileCount > 0, "oxlint checked no file");
    const diagnostics = findField(report, "diagnostics");
    const faults = (Array.isArray(diagnostics) ? diagnostics : []).filter((diagnostic) =>
      NAME_RULES.some((rule) => String(findField(diagnostic, "code")).includes(`(${rule})`)),
    );
    assert.deepEqual(faults, [], output);
  });

  it("002/S-003 the factory:test task runs the factory tests, and nothing names test:factory", () => {
    const mise = readRepositoryText("mise.toml");
    const task = findTaskBody(mise, "factory:test");
    assert.ok(task !== undefined, "mise.toml has no task factory:test");
    assert.match(task, /^dir = "tools\/factory"$/m, "factory:test does not run in tools/factory");
    assert.ok(task.includes("'test/**/*.test.ts'"), "factory:test does not run the factory tests");
    for (const gate of COVERAGE_GATES) assert.ok(task.includes(gate), `factory:test lacks ${gate}`);
    const ciTask = findTaskBody(mise, "ci") ?? "";
    assert.match(
      ciTask,
      /depends = \[[^\]]*"factory:test"/,
      "the ci task does not depend on factory:test",
    );
    const workflows = readdirSync(join(REPO_ROOT, ".github/workflows")).filter((name) =>
      /\.ya?ml$/.test(name),
    );
    const callers = [
      ...(mise.includes("test:factory") ? ["mise.toml"] : []),
      ...workflows
        .filter((name) => readRepositoryText(`.github/workflows/${name}`).includes("test:factory"))
        .map((name) => `.github/workflows/${name}`),
    ];
    assert.deepEqual(callers, [], "these files still name test:factory");
    assert.match(readRepositoryText(".github/workflows/ci.yml"), /mise run factory:test\b/);
  });
});
