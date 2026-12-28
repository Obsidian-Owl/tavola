import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const CONFIG = "stryker.cases.config.json";
const MAGIC_FILE = "packages/assets/src/has-magic-bytes.ts";
const MAGIC_START =
  "export function hasMagicBytes(mediaType: string, bytes: Uint8Array): boolean {\n";

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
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

function runSetCommand(
  sandbox: string,
  command: string,
): { status: number | null; output: string } {
  const run = spawnSync("sh", ["-c", command], {
    cwd: sandbox,
    encoding: "utf8",
    env: childEnvironment(),
    timeout: 120_000,
  });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
}

describe("cases mutation set", () => {
  it("025/S-006 a change to the asset source reaches the conformance cases of the cases set", () => {
    assert.ok(existsSync(join(REPO_ROOT, CONFIG)), `${CONFIG} holds the cases set`);
    const config = JSON.parse(readFileSync(join(REPO_ROOT, CONFIG), "utf8"));
    const command: string = config.commandRunner?.command ?? "";
    assert.match(command, /tools\/conformance\/src\/cli\.ts run/, "the set runs the suite");
    assert.doesNotMatch(command, /vitest|node --test/, "the set runs the suite alone");
    const mutate: string[] = config.mutate ?? [];
    assert.ok(mutate.includes("packages/core/src/**/*.ts"), "the set mutates the core source");
    assert.ok(mutate.includes("packages/assets/src/**/*.ts"), "the set mutates the asset source");

    const sandbox = buildSandbox();
    const clean = runSetCommand(sandbox, command);
    assert.equal(clean.status, 0, `the suite passes with no change\n${clean.output}`);

    const source = readFileSync(join(sandbox, MAGIC_FILE), "utf8");
    assert.ok(source.includes(MAGIC_START), `${MAGIC_FILE} still holds hasMagicBytes`);
    writeFileSync(
      join(sandbox, MAGIC_FILE),
      source.replace(MAGIC_START, `${MAGIC_START}  return true;\n`),
    );
    const changed = runSetCommand(sandbox, command);
    assert.notEqual(changed.status, 0, `the suite fails on the changed source\n${changed.output}`);
    assert.match(changed.output, /pkg-asset-magic/, "a magic bytes case fails");
  });
});
