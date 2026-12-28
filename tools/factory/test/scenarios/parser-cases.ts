/** Run repository parser cases through the conformance harness, for the scenario tests of SL-55 and SL-11. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REPO_ROOT } from "./names-fixture.ts";

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const NODE_ADAPTER = join(REPO_ROOT, "tools/conformance/src/node-adapter.ts");
const CASES = join(REPO_ROOT, "conformance/cases");

/** The entry of `@tavola/core`, which Node loads from its TypeScript source. */
export const CORE_ENTRY: string = join(REPO_ROOT, "packages/core/src/index.ts");

interface CaseResult {
  id: string;
  outcome: string;
  differences: string[];
}

/**
 * The environment of a child process with coverage off, so the gates of factory:test stay the same.
 * Node puts a deleted NODE_V8_COVERAGE back into a child's environment, but an empty value turns
 * coverage off.
 */
function childEnvironment(): NodeJS.ProcessEnv {
  return { ...process.env, NODE_V8_COVERAGE: "" };
}

/**
 * Assert that each repository case whose id starts with one of the prefixes passes in the parser
 * class. At least one case must match each prefix. `area` is the case folder, `syn` by default.
 */
export function assertCasesPass(prefixes: string[], area = "syn"): void {
  const suite = mkdtempSync(join(tmpdir(), "tavola-sl55-"));
  mkdirSync(join(suite, "cases"), { recursive: true });
  const ids: string[] = [];
  for (const prefix of prefixes) {
    const files = readdirSync(join(CASES, area)).filter((file) => file.startsWith(prefix));
    assert.ok(files.length > 0, `no case starts with ${prefix}`);
    for (const file of files) {
      cpSync(join(CASES, area, file), join(suite, "cases", file));
      ids.push(file.replace(/\.json$/, ""));
    }
  }
  const run = spawnSync(
    process.execPath,
    [HARNESS, "run", "--suite", suite, "--adapter", `node ${NODE_ADAPTER}`, "--classes", "parser"],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 120_000 },
  );
  const folder = join(suite, "results", "tavola-core");
  const [file] = existsSync(folder) ? readdirSync(folder) : [];
  assert.ok(file !== undefined, `the harness wrote no results file: ${run.stdout}${run.stderr}`);
  const results: { cases: CaseResult[] } = JSON.parse(readFileSync(join(folder, file), "utf8"));
  assert.deepEqual(results.cases.map((result) => result.id).toSorted(), ids.toSorted());
  for (const result of results.cases) {
    assert.equal(result.outcome, "pass", `${result.id}: ${result.differences.join("; ")}`);
  }
}
