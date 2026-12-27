import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const SMALL_FILE = "packages/core/src/parse/report.ts";

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

function readRepositoryText(path: string): string {
  return readFileSync(join(REPO_ROOT, path), "utf8");
}

/** The body of one `mise` task: the lines from its header to the next table header. */
function findTaskBody(mise: string, task: string): string | undefined {
  const header = `[tasks."${task}"]\n`;
  if (!mise.includes(header)) return undefined;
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

/** Runs the `run` line of the `test:mutation` task with the given arguments. */
function runMutationTask(args: readonly string[]): {
  status: number | null;
  stdout: string;
  stderr: string;
} {
  const task = findTaskBody(readRepositoryText("mise.toml"), "test:mutation") ?? "";
  const line = /^run = "(.+)"$/m.exec(task)?.[1];
  assert.ok(line !== undefined, "mise.toml has no run line for the task test:mutation");
  return spawnSync("sh", ["-c", `${line} "$@"`, "sh", ...args], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: childEnvironment(),
  });
}

/** The data row of one file in a score table. */
function findRow(table: string, label: string): string | undefined {
  return table.split("\n").find((row) => row.startsWith(`| ${label} |`));
}

describe("mutation score trial", () => {
  it("016/S-001 the unit set scores one core file and labels the table", () => {
    const result = runMutationTask(["--set", "unit", "--file", SMALL_FILE]);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /^## Mutation score: unit set/m);
    assert.match(findRow(result.stdout, "All files") ?? "", /^\| All files \| \d+\.\d% \|/);
    assert.match(findRow(result.stdout, `\`${SMALL_FILE}\``) ?? "", /\| \d+\.\d% \|/);
  });

  it("016/S-002 the all set adds the conformance cases and the core parser scenario tests", () => {
    const config: unknown = JSON.parse(readRepositoryText("stryker.all.config.json"));
    assert.ok(
      typeof config === "object" && config !== null,
      "stryker.all.config.json is not an object",
    );
    assert.equal(Reflect.get(config, "testRunner"), "command");
    const runner: unknown = Reflect.get(config, "commandRunner");
    const command =
      typeof runner === "object" && runner !== null ? String(Reflect.get(runner, "command")) : "";
    for (const part of [
      "tools/conformance/src/cli.ts run",
      "core-parse.test.ts",
      "vitest.mutation.config.ts",
    ]) {
      assert.ok(command.includes(part), `the all set command does not run ${part}`);
    }
    const result = runMutationTask(["--set", "all", "--file", SMALL_FILE]);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /^## Mutation score: all set/m);
    assert.match(findRow(result.stdout, "All files") ?? "", /^\| All files \| \d+\.\d% \|/);
    const capped = runMutationTask(["--set", "all", "--cap", "1", "--file", SMALL_FILE]);
    assert.equal(capped.status, 0, `${capped.stdout}\n${capped.stderr}`);
    assert.match(capped.stdout, /over the cap of 1, so the unit set ran/);
    assert.match(capped.stdout, /^## Mutation score: unit set/m);
  });

  it("016/S-003 a mutation job reports without blocking, and passes when no core file changed", () => {
    const workflow = readRepositoryText(".github/workflows/ci.yml");
    const job = findJobBody(workflow, "mutation");
    assert.ok(job !== undefined, "ci.yml has no mutation job");
    assert.match(job, /BASE: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
    assert.match(job, /mise run test:mutation -- --set all --cap \d+ --base "\$BASE"/);
    assert.match(job, /GITHUB_STEP_SUMMARY/);
    assert.match(job, /github\.event_name == 'pull_request'/);
    const needs = /needs: \[(.+)\]/.exec(findJobBody(workflow, "ci-ok") ?? "")?.[1] ?? "";
    assert.ok(needs.length > 0, "ci-ok has no needs list");
    assert.ok(
      !needs
        .split(",")
        .map((name) => name.trim())
        .includes("mutation"),
      "ci-ok needs the mutation job",
    );
    const result = runMutationTask(["--base", "HEAD"]);
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`);
    assert.match(result.stdout, /No core parser file changed/);
  });
});
