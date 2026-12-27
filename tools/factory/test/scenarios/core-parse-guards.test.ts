import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const CORE_GLOB = "packages/core/src/**/*.ts";
const HERMETIC_TEST = "packages/core/test/unit/hermetic.test.ts";

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

/** The rules of the lint override for the core source, or undefined. */
function readCoreRules(): Record<string, unknown> | undefined {
  const config: { overrides: { files: string[]; rules: Record<string, unknown> }[] } = JSON.parse(
    readFileSync(join(REPO_ROOT, ".oxlintrc.json"), "utf8"),
  );
  return config.overrides.find((override) => override.files.includes(CORE_GLOB))?.rules;
}

const BAD_FILE = [
  'import { readFileSync } from "node:fs";',
  'import { join } from "path";',
  'import { spawn } from "child_process";',
  "export const reader = readFileSync;",
  "export const joiner = join;",
  "export const runner = spawn;",
  'export const request = fetch("https://example.com");',
  "export const code = eval;",
  "export function setHtml(element: { innerHTML: string }): void {",
  '  element.innerHTML = "<b>x</b>";',
  "}",
  "",
].join("\n");

describe("core parse: guards", () => {
  it("013/S-006 lint rejects I/O, network globals, eval and HTML sinks in the core, and core tests are hermetic", () => {
    const rules = readCoreRules();
    assert.ok(rules !== undefined, `.oxlintrc.json has no override for ${CORE_GLOB}`);
    const folder = mkdtempSync(join(tmpdir(), "tavola-core-lint-"));
    const configPath = join(folder, "oxlintrc.json");
    writeFileSync(configPath, JSON.stringify({ rules: { ...rules, "no-eval": "error" } }));
    writeFileSync(join(folder, "bad.ts"), BAD_FILE);
    const lint = spawnSync(
      "pnpm",
      [
        "exec",
        "oxlint",
        "--disable-nested-config",
        "-c",
        configPath,
        "-f",
        "json",
        join(folder, "bad.ts"),
      ],
      { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment() },
    );
    const report: { diagnostics: { labels: { span: { line: number } }[] }[] } = JSON.parse(
      lint.stdout,
    );
    const lines = new Set(report.diagnostics.map((diagnostic) => diagnostic.labels[0]?.span.line));
    assert.deepEqual(
      [...lines].toSorted((first = 0, second = 0) => first - second),
      [1, 2, 3, 7, 8, 10],
    );

    const unit = spawnSync("pnpm", ["exec", "vitest", "run", HERMETIC_TEST], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: { ...childEnvironment(), NO_COLOR: "1" },
      timeout: 60_000,
    });
    assert.equal(
      unit.status,
      0,
      `the hermetic setup lets a core test reach the network:\n${unit.stdout}`,
    );
  });
});
