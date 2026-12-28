#!/usr/bin/env node
/**
 * The conformance harness: `run --adapter "<command>" [--suite conformance] [--classes a,b] [--timeout ms]`.
 * Exit 0: every case passed. Exit 1: a case failed. Exit 2: the run stopped (conformance §4).
 * `coverage [--root DIR] [--base REV]`: exit 0 when each requirement has a case or a gap row, 1 on a fault, 2 on a stop.
 * With `--base`, an id that the base already defined must not join the gap list.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { type Adapter, assertRunning, endAdapter, sendRequest, startAdapter } from "./adapter.ts";
import { CLASSES, type ConformanceCase, isRecord, loadCases, RunStop } from "./case.ts";
import {
  findCoverageProblems,
  findJoinedGaps,
  loadGapIds,
  loadRequirementIds,
} from "./coverage.ts";
import { matchCase } from "./match.ts";

const PROTOCOL = 1;
const SAFE_PART = /^[a-z0-9][a-z0-9.-]*$/;

interface CaseResult {
  id: string;
  class: string;
  outcome: "pass" | "fail";
  differences: string[];
}

interface Hello {
  implementation: string;
  version: string;
  classes: string[];
}

function assertHello(response: Record<string, unknown>): Hello {
  const { protocol, implementation, version, classes } = response;
  if (protocol !== PROTOCOL)
    throw new RunStop(`the adapter answered protocol ${String(protocol)}, not ${PROTOCOL}`);
  for (const [member, value] of [
    ["implementation", implementation],
    ["version", version],
  ] as const) {
    if (typeof value !== "string" || !SAFE_PART.test(value)) {
      throw new RunStop(`the adapter ${member} must hold only lowercase letters, digits, . and -`);
    }
  }
  if (!Array.isArray(classes) || !classes.every((name) => CLASSES.includes(name))) {
    throw new RunStop("the adapter classes must list conformance classes");
  }
  return { implementation: String(implementation), version: String(version), classes };
}

function assertClaimed(classes: string[], claimed: string[]): void {
  for (const name of classes) {
    if (!claimed.includes(name)) throw new RunStop(`the adapter does not claim the class ${name}`);
  }
}

async function runCase(
  adapter: Adapter,
  entry: ConformanceCase,
  name: string,
): Promise<CaseResult> {
  const response = await sendRequest(adapter, {
    type: "case",
    id: entry.id,
    class: name,
    fileName: entry.fileName,
    bytes: entry.bytes.toString("base64"),
  });
  if (response.id !== entry.id)
    throw new RunStop(`the adapter answered ${String(response.id)} for the case ${entry.id}`);
  if (!isRecord(response.tree) || !Array.isArray(response.diagnostics)) {
    throw new RunStop(`the adapter answer for ${entry.id} has no tree object or diagnostics list`);
  }
  const differences = matchCase(entry, response.tree, response.diagnostics);
  return {
    id: entry.id,
    class: name,
    outcome: differences.length === 0 ? "pass" : "fail",
    differences,
  };
}

function writeResults(path: string, results: object): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(results, null, 2)}\n`);
}

async function run(args: string[]): Promise<number> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      suite: { type: "string", default: "conformance" },
      adapter: { type: "string" },
      classes: { type: "string" },
      timeout: { type: "string", default: "10000" },
    },
  });
  const timeoutMilliseconds = Number(values.timeout);
  if (positionals.join() !== "run" || values.adapter === undefined || !(timeoutMilliseconds > 0)) {
    throw new RunStop(
      'usage: run --adapter "<command>" [--suite DIR] [--classes a,b] [--timeout MS]',
    );
  }
  const cases = loadCases(values.suite);
  const adapter = startAdapter(values.adapter, timeoutMilliseconds);
  try {
    const hello = assertHello(await sendRequest(adapter, { protocol: PROTOCOL, type: "hello" }));
    const classes = values.classes?.split(",").filter((name) => name !== "") ?? hello.classes;
    assertClaimed(classes, hello.classes);
    const path = join(values.suite, "results", hello.implementation, `${hello.version}.json`);
    rmSync(path, { force: true });
    const results: CaseResult[] = [];
    for (const entry of cases) {
      for (const name of entry.classes.filter((candidate) => classes.includes(candidate))) {
        // oxlint-disable-next-line no-await-in-loop -- the protocol allows one request at a time.
        const result = await runCase(adapter, entry, name);
        results.push(result);
        if (result.outcome === "fail") {
          console.log(`FAIL ${result.id} (${result.class})\n  ${result.differences.join("\n  ")}`);
        }
      }
    }
    await endAdapter(adapter);
    assertRunning(adapter);
    const passed = results.filter((result) => result.outcome === "pass").length;
    const failed = results.length - passed;
    writeResults(path, { protocol: PROTOCOL, ...hello, classes, passed, failed, cases: results });
    console.log(`conformance: ${passed} passed, ${failed} failed; results in ${path}`);
    return failed === 0 ? 0 : 1;
  } finally {
    await endAdapter(adapter);
  }
}

/** The coverage run: requirement tables of `docs/spec/`, the cases and the gap list under `conformance/`. */
function runCoverage(args: string[]): number {
  const { values } = parseArgs({
    args,
    options: { root: { type: "string", default: "." }, base: { type: "string" } },
  });
  const suite = join(values.root, "conformance");
  const ids = loadRequirementIds(values.root);
  const gaps = loadGapIds(join(suite, "requirement-gaps.json"));
  const problems = findCoverageProblems(ids, loadCases(suite), gaps);
  if (values.base !== undefined) problems.push(...findJoinedGaps(values.root, values.base, gaps));
  for (const problem of problems) console.log(`coverage: ${problem}`);
  console.log(`coverage: ${ids.size} requirements, ${problems.length} problems`);
  return problems.length === 0 ? 0 : 1;
}

try {
  const args = process.argv.slice(2);
  process.exitCode = args[0] === "coverage" ? runCoverage(args.slice(1)) : await run(args);
} catch (cause) {
  // Any fault stops the run with exit code 2, never 1, which means a failed case.
  const message = cause instanceof Error ? cause.message : String(cause);
  console.error(`conformance: ${message}`);
  process.exitCode = 2;
}
