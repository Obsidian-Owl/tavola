import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const CONFIG = "stryker.cases.config.json";
const MAGIC_FILE = "packages/assets/src/has-magic-bytes.ts";

/**
 * The environment of a child process. Its coverage goes to a folder of its own, so the sandbox copy of
 * the packages stays out of the gates of factory:test.
 */
function childEnvironment(): NodeJS.ProcessEnv {
  return { ...process.env, NODE_V8_COVERAGE: mkdtempSync(join(tmpdir(), "tavola-coverage-")) };
}

/** A copy of the parts of the repository that the conformance suite runs on, as a Stryker sandbox holds them. */
function buildSandbox(): string {
  const sandbox = mkdtempSync(join(tmpdir(), "tavola-mutation-cases-"));
  for (const part of ["packages", "tools/conformance", "conformance", "package.json", CONFIG]) {
    cpSync(join(REPO_ROOT, part), join(sandbox, part), {
      recursive: true,
      verbatimSymlinks: true,
    });
  }
  symlinkSync(join(REPO_ROOT, "node_modules"), join(sandbox, "node_modules"));
  return sandbox;
}

/** Runs Stryker with the cases set on a few lines of one source file, and gives the Stryker report. */
function runCasesSet(
  sandbox: string,
  range: string,
): { status: number | null; output: string; report: unknown } {
  const run = spawnSync(
    "pnpm",
    ["exec", "stryker", "run", CONFIG, "--mutate", range, "--reporters", "json"],
    { cwd: sandbox, encoding: "utf8", env: childEnvironment(), timeout: 300_000 },
  );
  const path = join(sandbox, "reports/mutation/cases.json");
  const report: unknown = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined;
  return { status: run.status, output: `${run.stdout}\n${run.stderr}`, report };
}

/** The statuses of the mutants of one file in a Stryker report. */
function findStatuses(report: unknown, file: string): string[] {
  if (typeof report !== "object" || report === null || !("files" in report)) return [];
  const files: unknown = report.files;
  if (typeof files !== "object" || files === null || !(file in files)) return [];
  const entry: unknown = Object.entries(files).find(([path]) => path === file)?.[1];
  if (typeof entry !== "object" || entry === null || !("mutants" in entry)) return [];
  const mutants: unknown = entry.mutants;
  if (!Array.isArray(mutants)) return [];
  return mutants.map((mutant: unknown) =>
    typeof mutant === "object" && mutant !== null && "status" in mutant
      ? String(mutant.status)
      : "",
  );
}

describe("cases mutation set", () => {
  it("025/S-006 the cases set kills a mutant of the asset source, so asset mutants reach the cases", () => {
    assert.ok(existsSync(join(REPO_ROOT, CONFIG)), `${CONFIG} holds the cases set`);
    const config = JSON.parse(readFileSync(join(REPO_ROOT, CONFIG), "utf8"));
    const command: string = config.commandRunner?.command ?? "";
    assert.match(command, /tools\/conformance\/src\/cli\.ts run/, "the set runs the suite");
    assert.doesNotMatch(command, /vitest|node --test/, "the set runs the suite alone");
    const mutate: string[] = config.mutate ?? [];
    assert.ok(mutate.includes("packages/core/src/**/*.ts"), "the set mutates the core source");
    assert.ok(mutate.includes("packages/assets/src/**/*.ts"), "the set mutates the asset source");

    const sandbox = buildSandbox();
    const source = readFileSync(join(sandbox, MAGIC_FILE), "utf8").split("\n");
    const first = source.findIndex((line) => line.includes('case "image/png":')) + 1;
    assert.ok(first > 0, `${MAGIC_FILE} still checks PNG magic bytes`);
    const run = runCasesSet(sandbox, `${MAGIC_FILE}:${first}-${first + 3}`);
    assert.equal(run.status, 0, run.output);
    const statuses = findStatuses(run.report, MAGIC_FILE);
    assert.ok(statuses.length > 0, `Stryker made mutants on the PNG and JPEG lines\n${run.output}`);
    assert.ok(
      statuses.includes("Killed"),
      `a pkg case kills a mutant of the asset source: ${statuses.join(", ")}`,
    );
  });
});
