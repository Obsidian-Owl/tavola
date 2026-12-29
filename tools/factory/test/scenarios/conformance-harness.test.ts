import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const NODE_ADAPTER = join(REPO_ROOT, "tools/conformance/src/node-adapter.ts");
const FIXTURE_ADAPTER = join(REPO_ROOT, "tools/factory/test/scenarios/conformance-fixture.ts");
const TEXT = '---\ntavola: "1.0"\ntitle: Short note\n---\n\n# Short note\n';
const BYTES = Buffer.from([0x23, 0x20, 0xff, 0xfe, 0x0a]);

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function buildCase(id: string, input: object, sha: string): object {
  return {
    id,
    requirement: "R-SYN-001",
    classes: ["parser", "validator"],
    since: "1.0",
    input,
    expect: {
      treeMatch: "subset",
      tree: { type: "root", mode: "tavola", sha256: sha },
      diagnostics: [
        {
          rule: "meta.self-describing",
          severity: "warning",
          message: "A member that the harness does not match.",
          location: { startLine: 1, startColumn: 1, endColumn: 9 },
        },
      ],
    },
  };
}

const TEXT_CASE = buildCase(
  "syn-text-001",
  { text: TEXT, fileName: "case.tavola.md" },
  sha256(Buffer.from(TEXT)),
);
const PATH_CASE = buildCase(
  "syn-path-001",
  { path: "conformance/files/bytes.tavola.md" },
  sha256(BYTES),
);

/** A suite folder with the given cases, and the exact bytes of the path case under files/. */
function buildSuite(cases: object[], withFiles = true): string {
  const suite = mkdtempSync(join(tmpdir(), "tavola-conformance-"));
  mkdirSync(join(suite, "cases/syn"), { recursive: true });
  if (withFiles) {
    mkdirSync(join(suite, "files"));
    writeFileSync(join(suite, "files/bytes.tavola.md"), BYTES);
  }
  cases.forEach((value, index) => {
    writeFileSync(join(suite, `cases/syn/${index}.json`), JSON.stringify(value));
  });
  return suite;
}

/** How a stop row changes its suite: no files folder, a files folder that is a link, or an old results file. */
interface StopSetup {
  files?: boolean;
  link?: boolean;
  stale?: boolean;
}

interface HarnessRun {
  status: number | null;
  output: string;
}

function runHarness(suite: string, adapter: string, extra: string[] = []): HarnessRun {
  const run = spawnSync(
    process.execPath,
    [HARNESS, "run", "--suite", suite, "--adapter", adapter, ...extra],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment(), timeout: 30_000 },
  );
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
}

function fixture(behaviour: string): string {
  return `"${process.execPath}" "${FIXTURE_ADAPTER}" ${behaviour}`;
}

function readResults(suite: string): {
  implementation: string;
  passed: number;
  failed: number;
  cases: { id: string; class: string; outcome: string; differences: string[] }[];
} {
  return JSON.parse(readFileSync(join(suite, "results/fixture/1.0.0.json"), "utf8"));
}

describe("conformance harness", () => {
  it("007/S-001 a run sends text and path cases to the adapter, passes them and writes the results file", () => {
    const suite = buildSuite([TEXT_CASE, PATH_CASE]);
    const run = runHarness(suite, fixture("pass"));
    assert.equal(run.status, 0, run.output);
    const results = readResults(suite);
    assert.equal(results.implementation, "fixture");
    assert.equal(results.passed, 2, "the adapter claims only parser, so each case runs once");
    assert.equal(results.failed, 0);
    assert.deepEqual(
      results.cases
        .map((entry) => [entry.id, entry.class, entry.outcome])
        .toSorted((left, right) => left.join().localeCompare(right.join())),
      [
        ["syn-path-001", "parser", "pass"],
        ["syn-text-001", "parser", "pass"],
      ],
    );

    const version = JSON.parse(
      readFileSync(join(REPO_ROOT, "packages/core/package.json"), "utf8"),
    ).version;
    const hello = spawnSync(process.execPath, [NODE_ADAPTER], {
      cwd: REPO_ROOT,
      encoding: "utf8",
      env: childEnvironment(),
      input: `${JSON.stringify({ protocol: 1, type: "hello" })}\n`,
      timeout: 10_000,
    });
    assert.equal(hello.status, 0, hello.stderr);
    assert.deepEqual(JSON.parse(hello.stdout.trim().split("\n")[0] ?? ""), {
      protocol: 1,
      implementation: "tavola-core",
      version,
      classes: ["parser", "validator"],
    });
  });

  it("007/S-002 a run fails each case whose tree or diagnostics differ, and names each member", () => {
    const suite = buildSuite([TEXT_CASE, PATH_CASE]);
    const run = runHarness(suite, fixture("differ"));
    assert.equal(run.status, 1, run.output);
    const results = readResults(suite);
    assert.equal(results.passed, 0);
    assert.equal(results.failed, 2);
    for (const entry of results.cases) {
      assert.equal(entry.outcome, "fail");
      assert.ok(
        entry.differences.some((line) => line.startsWith("tree.mode")),
        entry.differences.join("\n"),
      );
      assert.ok(
        entry.differences.some((line) => line.startsWith("diagnostics[0].location.startColumn")),
        entry.differences.join("\n"),
      );
      assert.ok(
        entry.differences.some((line) => line.startsWith("diagnostics[1]")),
        entry.differences.join("\n"),
      );
      assert.ok(
        !entry.differences.some((line) => /message|endLine|endColumn/.test(line)),
        "a member outside the four diagnostic members must not fail a case",
      );
      assert.ok(
        run.output.includes(`FAIL ${entry.id} (parser)`),
        `the harness names no failed case ${entry.id}`,
      );
      const block = run.output
        .split("FAIL ")
        .find((part) => part.startsWith(`${entry.id} (parser)`));
      assert.match(
        block ?? "",
        /^ {2}tree\.mode: /m,
        `the output names no member that differs for ${entry.id}`,
      );
    }
  });

  it("007/S-003 a run stops with exit code 2 on a broken case or a broken adapter, and claims no pass", () => {
    const noFiles = { files: false };
    const stops: [string, object[], string, string[], RegExp, StopSetup?][] = [
      [
        "a case with a bad id",
        [{ ...TEXT_CASE, id: "Bad Id" }],
        fixture("pass"),
        [],
        /id must hold/,
      ],
      ["two cases with one id", [TEXT_CASE, TEXT_CASE], fixture("pass"), [], /is not unique/],
      [
        "a path outside conformance/files",
        [{ ...PATH_CASE, input: { path: "conformance/files/../cases/syn/0.json" } }],
        fixture("pass"),
        [],
        /is outside conformance\/files/,
      ],
      [
        "a suite with no files folder",
        [PATH_CASE],
        fixture("pass"),
        [],
        /has no files folder/,
        noFiles,
      ],
      [
        "a files folder that is a link",
        [PATH_CASE],
        fixture("pass"),
        [],
        /must not be a link/,
        { link: true },
      ],
      [
        "a --classes value that the adapter does not claim",
        [TEXT_CASE],
        fixture("pass"),
        ["--classes", "validator"],
        /does not claim the class validator/,
      ],
      [
        "an adapter that exits after an earlier run left a passing results file",
        [TEXT_CASE],
        fixture("exit"),
        [],
        /exited with code 3/,
        { stale: true },
      ],
      ["an adapter that writes noise", [TEXT_CASE], fixture("noise"), [], /not a JSON object/],
      [
        "a response with no tree",
        [TEXT_CASE],
        fixture("bare"),
        [],
        /no tree object or diagnostics list/,
      ],
      [
        "an adapter that writes a line after its last response",
        [TEXT_CASE],
        fixture("trailing"),
        [],
        /answers no request/,
      ],
      [
        "an adapter that writes a line some time after its last response",
        [TEXT_CASE],
        fixture("late"),
        [],
        /answers no request/,
      ],
      [
        "an adapter that hangs",
        [TEXT_CASE],
        fixture("hang"),
        ["--timeout", "500"],
        /did not answer in 500/,
      ],
      [
        "an adapter that hangs and keeps running",
        [TEXT_CASE],
        fixture("linger"),
        ["--timeout", "500"],
        /did not answer in 500/,
      ],
    ];
    for (const [cause, cases, adapter, extra, expected, options] of stops) {
      const suite = buildSuite(cases, options?.files ?? true);
      const resultsFile = join(suite, "results/fixture/1.0.0.json");
      if (options?.link === true) {
        const outside = buildSuite([]);
        rmSync(join(suite, "files"), { recursive: true });
        symlinkSync(join(outside, "files"), join(suite, "files"));
      }
      if (options?.stale === true) {
        mkdirSync(join(suite, "results/fixture"), { recursive: true });
        writeFileSync(resultsFile, JSON.stringify({ passed: 1, failed: 0 }));
      }
      const run = runHarness(suite, adapter, extra);
      assert.equal(run.status, 2, `${cause}: ${run.output}`);
      assert.match(
        run.output,
        new RegExp(`conformance: .*${expected.source}`),
        `${cause}: ${run.output}`,
      );
      assert.ok(!existsSync(resultsFile), `${cause}: a results file claims a pass`);
    }
  });

  it("025/S-005 a parts input reaches the adapter as its exact repeated bytes, and a total over the cap stops the run", () => {
    const header = '---\ntavola: "1.0"\n---\n\n';
    const expected = Buffer.from(header + "ab\n".repeat(100_000), "utf8");
    const partsCase = buildCase(
      "syn-parts-001",
      { parts: [{ text: header }, { text: "ab\n", times: 100_000 }], fileName: "case.md" },
      sha256(expected),
    );
    const run = runHarness(buildSuite([partsCase]), fixture("pass"));
    assert.equal(run.status, 0, run.output);

    const overCase = buildCase(
      "syn-parts-002",
      { parts: [{ text: header }, { text: "a", times: 40 * 1024 * 1024 }], fileName: "case.md" },
      sha256(expected),
    );
    const over = runHarness(buildSuite([overCase]), fixture("pass"));
    assert.equal(over.status, 2, over.output);
    assert.match(over.output, /cases\/syn\/0\.json.*40 MiB/);

    // A times that is not a whole number of 1 or more would lower the total under the cap.
    for (const times of [0, -1, 1.5, "2"]) {
      const badCase = buildCase(
        "syn-parts-003",
        { parts: [{ text: "a", times }], fileName: "case.md" },
        sha256(expected),
      );
      const bad = runHarness(buildSuite([badCase]), fixture("pass"));
      assert.equal(bad.status, 2, `times ${String(times)}\n${bad.output}`);
      assert.match(bad.output, /cases\/syn\/0\.json.*times must be a whole number of 1 or more/);
    }
  });
});
