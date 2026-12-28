import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const CORE_DIR = join(REPO_ROOT, "packages/core");

/**
 * The environment of a child process with coverage off, so the gates of factory:test stay the same
 * and the time limits of the unit tests hold. Node puts a deleted NODE_V8_COVERAGE back into a
 * child's environment, but an empty value turns coverage off.
 */
function childEnvironment(): NodeJS.ProcessEnv {
  return { ...process.env, NODE_V8_COVERAGE: "" };
}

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

/** The lines of one job of a workflow: from its key to the next job key. */
function findJobBody(workflow: string, job: string): string | undefined {
  const header = `\n  ${job}:\n`;
  const start = workflow.indexOf(header);
  if (start === -1) return undefined;
  const rest = workflow.slice(start + header.length);
  const end = rest.search(/^ {2}\S/m);
  return end === -1 ? rest : rest.slice(0, end);
}

describe("end-to-end skeleton", () => {
  it("004/S-001 the types task builds @tavola/core, and Node loads it by its name", () => {
    const run = /^run = "(.+)"$/m.exec(
      findTaskBody(readRepositoryText("mise.toml"), "types") ?? "",
    )?.[1];
    assert.ok(run !== undefined, "mise.toml has no run line for the task types");
    rmSync(join(CORE_DIR, "dist"), { recursive: true, force: true });
    const build = spawnSync("sh", ["-c", run], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: childEnvironment(),
    });
    assert.equal(build.status, 0, `${build.stdout}\n${build.stderr}`);
    for (const file of ["dist/index.js", "dist/index.d.ts"]) {
      assert.ok(existsSync(join(CORE_DIR, file)), `tsc wrote no packages/core/${file}`);
    }
    const load = spawnSync(
      process.execPath,
      ["--input-type=module", "--eval", "await import('@tavola/core');"],
      { cwd: CORE_DIR, encoding: "utf8", env: childEnvironment() },
    );
    assert.equal(load.status, 0, `Node cannot load @tavola/core: ${load.stderr}`);
  });

  it("004/S-002 the test:unit task runs a passing Vitest test of @tavola/core in ci-ok", () => {
    const mise = readRepositoryText("mise.toml");
    const task = findTaskBody(mise, "test:unit");
    assert.ok(task !== undefined, "mise.toml has no task test:unit");
    const run = /^run = "(.+)"$/m.exec(task)?.[1];
    assert.ok(run?.includes("vitest") === true, "test:unit does not run Vitest");
    const probe = spawnSync(process.execPath, ["-p", "process.env.NODE_V8_COVERAGE ?? ''"], {
      encoding: "utf8",
      env: childEnvironment(),
    });
    assert.equal(probe.stdout.trim(), "", "the child run takes coverage from factory:test");
    const result = spawnSync("sh", ["-c", run], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: childEnvironment(),
    });
    const output = `${result.stdout}\n${result.stderr}`;
    assert.equal(result.status, 0, output);
    assert.match(output, /Tests\s+[1-9]\d* passed/, output);
    assert.match(output, /index\.test\.ts/, "Vitest ran no test of packages/core");
    assert.match(
      findTaskBody(mise, "ci") ?? "",
      /depends = \[[^\]]*"test:unit"[^\]]*"test:browser"/,
      "the ci task does not depend on test:unit and test:browser",
    );
    const workflow = readRepositoryText(".github/workflows/ci.yml");
    for (const [job, command] of [
      ["unit", "mise run test:unit"],
      ["browser", "mise run test:browser"],
    ] as const) {
      const body = findJobBody(workflow, job);
      assert.ok(body !== undefined, `ci.yml has no ${job} job`);
      assert.ok(body.includes(`- run: ${command}\n`), `the ${job} job does not run ${command}`);
    }
    const needs = /^ {4}needs: \[(.+)\]$/m.exec(findJobBody(workflow, "ci-ok") ?? "")?.[1] ?? "";
    const neededJobs = new Set(needs.split(",").map((name) => name.trim()));
    for (const job of ["unit", "browser"]) {
      assert.ok(neededJobs.has(job), `ci-ok does not need the ${job} job`);
    }
  });
});
