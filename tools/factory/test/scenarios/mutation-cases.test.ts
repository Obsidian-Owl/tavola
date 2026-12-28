import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  appendFileSync,
  cpSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { describe, it } from "node:test";
import { listMutationFiles } from "../../src/mutation.ts";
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

const SANDBOX_PARTS = [
  "packages",
  "tools/conformance",
  "tools/factory",
  "conformance",
  "package.json",
  "pnpm-workspace.yaml",
  "pnpm-lock.yaml",
  ".gitignore",
  CONFIG,
];

/** Runs git in the sandbox, as a fixed author. */
function runGit(sandbox: string, args: string[]): void {
  const run = spawnSync(
    "git",
    ["-c", "user.name=Test", "-c", "user.email=test@example.invalid", ...args],
    { cwd: sandbox, encoding: "utf8" },
  );
  assert.equal(run.status, 0, run.stderr);
}

/** A git copy of the parts of the repository that the factory command and the conformance suite run on. */
function buildSandbox(): string {
  const sandbox = mkdtempSync(join(tmpdir(), "tavola-mutation-cases-"));
  for (const part of SANDBOX_PARTS) {
    cpSync(join(REPO_ROOT, part), join(sandbox, part), {
      recursive: true,
      verbatimSymlinks: true,
    });
  }
  symlinkSync(join(REPO_ROOT, "node_modules"), join(sandbox, "node_modules"));
  // The copy holds fewer workspace members, so pnpm rewrites its lockfile once before the commit.
  spawnSync("pnpm", ["exec", "true"], { cwd: sandbox, encoding: "utf8" });
  runGit(sandbox, ["init", "-q"]);
  runGit(sandbox, ["add", "--all"]);
  runGit(sandbox, ["commit", "-q", "-m", "source"]);
  return sandbox;
}

/** Runs `factory mutation --set cases` on a few lines of one source file, and gives the Stryker report. */
function runCasesSet(
  sandbox: string,
  range: string,
  environment: NodeJS.ProcessEnv = childEnvironment(),
): { status: number | null; output: string; report: unknown } {
  const run = spawnSync(
    process.execPath,
    ["tools/factory/src/cli.ts", "mutation", "--set", "cases", "--file", range],
    { cwd: sandbox, encoding: "utf8", env: environment, timeout: 300_000 },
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

    // With no --file, the set takes every source file of both packages.
    const files = listMutationFiles(REPO_ROOT, {}, "cases");
    assert.ok(files.includes(MAGIC_FILE), "the cases set mutates the asset source");
    assert.ok(
      files.includes("packages/core/src/index.ts"),
      "the cases set mutates the core source",
    );
    assert.ok(
      files.some((file) => file.startsWith("packages/core/src/yaml/")),
      "and the core YAML code",
    );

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
    assert.match(run.output, /has-magic-bytes\.ts/, "the score table names the file");

    // The set mutates the source in place. A Stryker that leaves a change fails the run.
    const bin = mkdtempSync(join(tmpdir(), "tavola-fake-pnpm-"));
    writeFileSync(
      join(bin, "pnpm"),
      `#!/bin/sh\nprintf '\\n' >> '${join(sandbox, "tools/factory/package.json")}'\n`,
      { mode: 0o755 },
    );
    const environment = {
      ...childEnvironment(),
      PATH: `${bin}${delimiter}${process.env.PATH ?? ""}`,
    };
    const left = runCasesSet(sandbox, `${MAGIC_FILE}:${first}-${first + 3}`, environment);
    assert.equal(left.status, 1, left.output);
    assert.match(left.output, /Stryker left these changes.*tools\/factory\/package\.json/);

    // With a change in the copy, it refuses to start, before Stryker runs.
    appendFileSync(join(sandbox, MAGIC_FILE), "\n");
    const refused = runCasesSet(sandbox, `${MAGIC_FILE}:${first}-${first + 3}`, environment);
    assert.equal(refused.status, 1, refused.output);
    assert.match(refused.output, /commit or stash these changes first.*has-magic-bytes\.ts/);
    assert.doesNotMatch(refused.output, /Stryker left/);
  });
});
