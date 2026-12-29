import assert from "node:assert/strict";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import {
  listMutationFiles,
  MUTATION_SETS,
  loadEventReport,
  readMutantCount,
  renderScoreTable,
} from "../src/mutation.ts";
import { Fixture } from "./fixture.ts";

/** A Stryker JSON report with the given mutant statuses for each file. */
function strykerReport(files: Record<string, string[]>): unknown {
  return {
    schemaVersion: "2",
    files: Object.fromEntries(
      Object.entries(files).map(([path, statuses]) => [
        path,
        { mutants: statuses.map((status, index) => ({ id: String(index), status })) },
      ]),
    ),
  };
}

describe("mutation score table", () => {
  it("counts detected over detected and undetected, and leaves out errors", () => {
    const table = renderScoreTable(
      strykerReport({
        "packages/core/src/parse/a.ts": ["Killed", "Timeout", "Survived", "NoCoverage"],
        "packages/core/src/parse/b.ts": ["Killed", "CompileError", "RuntimeError", "Ignored"],
      }),
      "unit",
    );
    assert.match(table, /^## Mutation score: unit set/m);
    assert.match(table, /limits\.test\.ts/);
    assert.match(table, /^\| All files \| 60\.0% \| 2 \| 1 \| 1 \| 1 \| 0 \| 5 \|$/m);
    assert.match(
      table,
      /^\| `packages\/core\/src\/parse\/a\.ts` \| 50\.0% \| 1 \| 1 \| 1 \| 1 \| 0 \| 4 \|$/m,
    );
    assert.match(
      table,
      /^\| `packages\/core\/src\/parse\/b\.ts` \| 100\.0% \| 1 \| 0 \| 0 \| 0 \| 0 \| 1 \|$/m,
    );
  });

  it("labels the all set, and gives no score for a file with no valid mutant", () => {
    const table = renderScoreTable(strykerReport({ "x.ts": ["CompileError"] }), "all");
    assert.match(table, /^## Mutation score: all set/m);
    assert.match(table, /conformance/);
    assert.match(table, /^\| `x\.ts` \| none \| 0 \| 0 \| 0 \| 0 \| 0 \| 0 \|$/m);
  });

  it("counts the mutants that a stopped run did not test, and leaves them out of the score", () => {
    const table = renderScoreTable(
      strykerReport({ "a.ts": ["Killed", "Survived", "Pending", "Pending"] }),
      "unit",
    );
    assert.match(table, /\| No coverage \| Not tested \| Mutants \|/);
    assert.match(table, /^\| `a\.ts` \| 50\.0% \| 1 \| 0 \| 1 \| 0 \| 2 \| 2 \|$/m);
  });

  it("rejects a report with no files object", () => {
    assert.throws(() => renderScoreTable({ schemaVersion: "2" }, "unit"), /no files/);
  });
});

/** A mutation run of one core file with the given unit config, to call inside assert.throws. */
function mutateWith(config: object): () => unknown {
  const root = new Fixture({
    "packages/core/src/a.ts": "1",
    "stryker.config.json": JSON.stringify(config),
  }).root;
  return () => run(["mutation", "--file", "packages/core/src/a.ts"], root);
}

describe("mutation file list", () => {
  it("lists the core source files that changed from the base and still exist", () => {
    const fixture = new Fixture({
      "packages/core/src/keep.ts": "1",
      "packages/core/src/gone.ts": "1",
      "packages/core/src/yaml/skip.ts": "1",
    });
    fixture
      .write({
        "packages/core/src/keep.ts": "2",
        "packages/core/src/new.ts": "1",
        "packages/core/src/yaml/skip.ts": "2",
        "packages/core/test/unit/a.test.ts": "1",
        "docs/a.md": "1",
      })
      .commit("change");
    rmSync(join(fixture.root, "packages/core/src/gone.ts"));
    fixture.commit("delete");
    assert.deepEqual(listMutationFiles(fixture.root, { base: "HEAD~2" }), [
      "packages/core/src/keep.ts",
      "packages/core/src/new.ts",
    ]);
  });

  it("takes one file as given, and lists every core source file but the YAML code with neither", () => {
    const root = new Fixture({
      "packages/core/src/a.ts": "1",
      "packages/core/src/parse/b.ts": "1",
      "packages/core/src/yaml/c.ts": "1",
      "packages/core/test/unit/d.test.ts": "1",
    }).root;
    assert.deepEqual(listMutationFiles(root, { file: "packages/core/src/a.ts" }), [
      "packages/core/src/a.ts",
    ]);
    assert.deepEqual(listMutationFiles(root, {}), [
      "packages/core/src/a.ts",
      "packages/core/src/parse/b.ts",
    ]);
  });

  it("rejects a config with no report path, or with a path outside the repository", () => {
    const events = { eventReporter: { baseDir: "reports/events" } };
    assert.throws(mutateWith(events), /stryker\.config\.json has no jsonReporter\.fileName/);
    const report = { jsonReporter: { fileName: "reports/unit.json" } };
    for (const baseDir of ["", ".", "..", "/tmp"]) {
      assert.throws(
        mutateWith({ ...report, eventReporter: { baseDir } }),
        /not inside the repository/,
      );
    }
    assert.throws(
      mutateWith({ ...report, ...events, tempDirName: ".." }),
      /not inside the repository/,
    );
  });

  it("rejects an unknown set, and passes when no core source file changed", () => {
    const root = new Fixture().root;
    assert.match(run(["mutation", "--set", "big"], root).stderr, /unknown set "big"/);
    const none = run(["mutation", "--base", "HEAD"], root);
    assert.equal(none.code, 0);
    assert.match(none.stdout, /No core parser file changed/);
  });

  it("reads the mutant count from a Stryker log, and gives undefined for none", () => {
    const log =
      "\u001b[32m08:54 INFO Instrumenter\u001b[39m Instrumented 2 source file(s) with 20 mutant(s)\n";
    assert.equal(readMutantCount(log), 20);
    assert.equal(readMutantCount("no count here"), undefined);
  });

  it("rejects a cap that is not a positive whole number", () => {
    const root = new Fixture().root;
    assert.match(
      run(["mutation", "--set", "all", "--cap", "0"], root).stderr,
      /positive whole number/,
    );
    assert.match(run(["mutation", "--cap", "x"], root).stderr, /positive whole number/);
  });

  it("runs each set with its own Stryker config", () => {
    assert.equal(MUTATION_SETS.unit.config, "stryker.config.json");
    assert.equal(MUTATION_SETS.all.config, "stryker.all.config.json");
  });
});

/** The files that Stryker's event recorder writes: the plan of every mutant, then one file for each result. */
function eventFiles(
  root: string,
  plan: readonly (readonly [string, string])[],
  tested: readonly (readonly [string, string, string])[],
): Record<string, string> {
  const files: Record<string, string> = {
    "reports/events/00000-onDryRunCompleted.json": "{}",
    "reports/events/00001-onMutationTestingPlanReady.json": JSON.stringify({
      mutantPlans: plan.map(([id, path]) => ({
        plan: "Run",
        mutant: { id, fileName: join(root, path) },
      })),
    }),
  };
  tested.forEach(([id, path, status], index) => {
    files[`reports/events/${String(index + 2).padStart(5, "0")}-onMutantTested.json`] =
      JSON.stringify({ id, fileName: join(root, path), status });
  });
  return files;
}

const PLAN = [
  ["0", "packages/core/src/a.ts"],
  ["1", "packages/core/src/a.ts"],
  ["2", "packages/core/src/b.ts"],
] as const;

describe("mutation report from Stryker events", () => {
  it("gives each planned mutant its tested status, or Pending, by its repository path", () => {
    const fixture = new Fixture();
    fixture.write(
      eventFiles(fixture.root, PLAN, [
        ["1", "packages/core/src/a.ts", "Survived"],
        ["0", "packages/core/src/a.ts", "Killed"],
      ]),
    );
    const report = loadEventReport(fixture.root, "reports/events");
    assert.deepEqual(report, {
      files: {
        "packages/core/src/a.ts": {
          mutants: [
            { id: "0", status: "Killed" },
            { id: "1", status: "Survived" },
          ],
        },
        "packages/core/src/b.ts": { mutants: [{ id: "2", status: "Pending" }] },
      },
    });
  });

  it("keeps a mutant Pending when a stop cut its result file short", () => {
    const fixture = new Fixture();
    fixture.write(eventFiles(fixture.root, PLAN, [["0", "packages/core/src/a.ts", "Killed"]]));
    fixture.write({ "reports/events/00003-onMutantTested.json": '{"id":"2","sta' });
    const files = Reflect.get(Object(loadEventReport(fixture.root, "reports/events")), "files");
    assert.deepEqual(Reflect.get(files, "packages/core/src/b.ts"), {
      mutants: [{ id: "2", status: "Pending" }],
    });
  });

  it("gives repository paths when the root is a link to the real folder", () => {
    const fixture = new Fixture();
    // Stryker writes real paths, and on macOS the temporary folder is itself a link.
    fixture.write(eventFiles(realpathSync(fixture.root), PLAN, []));
    const link = join(mkdtempSync(join(tmpdir(), "factory-link-")), "root");
    symlinkSync(fixture.root, link);
    const files = Reflect.get(Object(loadEventReport(link, "reports/events")), "files");
    assert.deepEqual(Object.keys(files).toSorted(), [
      "packages/core/src/a.ts",
      "packages/core/src/b.ts",
    ]);
  });

  it("gives undefined when Stryker stopped before it planned the mutants", () => {
    const fixture = new Fixture({ "reports/events/00000-onDryRunCompleted.json": "{}" });
    assert.equal(loadEventReport(fixture.root, "reports/events"), undefined);
    assert.equal(loadEventReport(fixture.root, "reports/none"), undefined);
    fixture.write({ "reports/events/00001-onMutationTestingPlanReady.json": '{"mutantPl' });
    assert.equal(loadEventReport(fixture.root, "reports/events"), undefined);
  });
});

/**
 * A fake Stryker. Its dry run makes a sandbox and runs the given shell commands, which wait by default. Its scored run makes a sandbox, writes the
 * given event files and a marker, and then waits, as a run that is still going. On SIGTERM it
 * writes another marker.
 */
function slowStryker(files: Record<string, string>, dryRun: string): string {
  const writes = Object.entries(files).map(([path, text]) => `printf '%s' '${text}' > '${path}'`);
  return [
    "#!/bin/sh",
    "trap 'touch reports/terminated; exit 143' TERM",
    "mkdir -p reports",
    `case "$*" in *--dryRunOnly*) mkdir -p .stryker-tmp/dry; ${dryRun}; exit ;; esac`,
    "mkdir -p reports/events .stryker-tmp/new",
    ...writes,
    "touch reports/scored",
    "sleep 30 & wait",
    "",
  ].join("\n");
}

const CONFIG = JSON.stringify({
  jsonReporter: { fileName: "reports/unit.json" },
  eventReporter: { baseDir: "reports/events" },
});

/** A temporary repository with two core files, the configs of each set, an older sandbox and a fake Stryker. */
function stoppedRun(
  events: (root: string) => Record<string, string>,
  dryRun = "sleep 30 & wait",
): Fixture {
  const fixture = new Fixture({
    ".gitignore": "reports/\n.stryker-tmp/\nnode_modules/\n",
    "packages/core/src/a.ts": "1",
    "packages/core/src/b.ts": "1",
    "stryker.config.json": CONFIG,
    "stryker.all.config.json": CONFIG,
    "stryker.cases.config.json": CONFIG,
  });
  fixture.write({ "node_modules/.bin/stryker": slowStryker(events(fixture.root), dryRun) });
  chmodSync(join(fixture.root, "node_modules/.bin/stryker"), 0o755);
  mkdirSync(join(fixture.root, ".stryker-tmp/old"), { recursive: true });
  return fixture;
}

describe("mutation time limit", () => {
  it("removes the sandbox of a stopped run and keeps an older one, but not for an in-place set", () => {
    const fixture = stoppedRun(() => ({}));
    run(["mutation", "--set", "unit", "--minutes", "0.05"], fixture.root);
    assert.ok(existsSync(join(fixture.root, "reports/scored")), "the scored run did not start");
    assert.ok(existsSync(join(fixture.root, "reports/terminated")), "Stryker got no SIGTERM");
    assert.ok(
      !existsSync(join(fixture.root, ".stryker-tmp/new")),
      "the new sandbox is still there",
    );
    assert.ok(existsSync(join(fixture.root, ".stryker-tmp/old")), "the older sandbox is gone");
    const inPlace = stoppedRun(() => ({}));
    const result = run(["mutation", "--set", "cases", "--minutes", "0.05"], inPlace.root);
    assert.equal(result.code, 0, result.stderr);
    assert.ok(existsSync(join(inPlace.root, "reports/scored")), "the in-place run did not start");
    assert.ok(existsSync(join(inPlace.root, ".stryker-tmp/new")), "the in-place backups are gone");
  });

  it("counts the dry run of the cap inside the same time limit, and runs no mutant after it", () => {
    const fixture = stoppedRun(() => ({}));
    const started = Date.now();
    const result = run(
      ["mutation", "--set", "all", "--cap", "5", "--minutes", "0.1"],
      fixture.root,
    );
    // One limit is 6 s; a second full limit for the scored run would take 12 s.
    assert.ok(Date.now() - started < 9_000, "the dry run and the scored run took two limits");
    assert.equal(result.code, 0, result.stderr);
    assert.match(
      result.stdout,
      /stopped at its time limit of 0\.1 minutes while it counted the mutants of the all set, so no mutant ran/,
    );
    assert.ok(!existsSync(join(fixture.root, "reports/scored")), "a scored run started");
    assert.ok(
      !existsSync(join(fixture.root, ".stryker-tmp/dry")),
      "the dry run sandbox is still there",
    );
    assert.ok(existsSync(join(fixture.root, ".stryker-tmp/old")), "the older sandbox is gone");
  });

  it("gives the scored run only the time that the dry run of the cap left", () => {
    const fixture = stoppedRun(
      () => ({}),
      "sleep 4 & wait; echo 'Instrumented 1 source file(s) with 3 mutant(s)'",
    );
    const started = Date.now();
    const result = run(
      ["mutation", "--set", "all", "--cap", "5", "--minutes", "0.1"],
      fixture.root,
    );
    // The dry run takes 4 s of the 6 s limit; a fresh limit for the scored run would end after 10 s.
    assert.ok(Date.now() - started < 9_000, "the scored run got a limit of its own");
    assert.equal(result.code, 0, result.stderr);
    assert.ok(existsSync(join(fixture.root, "reports/scored")), "the scored run did not start");
    assert.match(
      result.stdout,
      /stopped at its time limit of 0\.1 minutes before it tested a mutant/,
    );
  });

  it("rejects a time limit that is not a positive number of minutes", () => {
    const root = new Fixture().root;
    assert.match(run(["mutation", "--minutes", "0"], root).stderr, /positive number of minutes/);
    assert.match(run(["mutation", "--minutes", "x"], root).stderr, /positive number of minutes/);
  });

  it("stops Stryker at the limit and scores the tested mutants, saying the score is partial", () => {
    const fixture = stoppedRun((root) =>
      eventFiles(root, PLAN, [
        ["0", "packages/core/src/a.ts", "Killed"],
        ["1", "packages/core/src/a.ts", "Survived"],
      ]),
    );
    const started = Date.now();
    const result = run(["mutation", "--set", "unit", "--minutes", "0.05"], fixture.root);
    assert.ok(Date.now() - started < 20_000, "the run did not stop at its time limit");
    assert.equal(result.code, 0, result.stderr);
    assert.match(
      result.stdout,
      /stopped at its time limit of 0\.05 minutes, with 2 of 3 mutants tested/,
    );
    assert.match(result.stdout, /The score counts only the tested mutants/);
    assert.match(result.stdout, /^\| All files \| 50\.0% \| 1 \| 0 \| 1 \| 0 \| 1 \| 2 \|$/m);
    assert.match(
      result.stdout,
      /^\| `packages\/core\/src\/b\.ts` \| none \| 0 \| 0 \| 0 \| 0 \| 1 \| 0 \|$/m,
    );
  });

  it("passes with no score when Stryker stopped at the limit before it planned the mutants", () => {
    const fixture = stoppedRun(() => ({ "reports/events/00000-onDryRunCompleted.json": "{}" }));
    // The events of an earlier run must not count.
    fixture.write(eventFiles(fixture.root, PLAN, [["0", "packages/core/src/a.ts", "Killed"]]));
    const result = run(["mutation", "--set", "unit", "--minutes", "0.05"], fixture.root);
    assert.equal(result.code, 0, result.stderr);
    assert.match(
      result.stdout,
      /stopped at its time limit of 0\.05 minutes before it tested a mutant/,
    );
    assert.doesNotMatch(result.stdout, /\| All files \|/);
  });

  it("gives the CI job a Stryker time limit that ends before the job's own timeout", () => {
    const workflow = readFileSync(
      join(import.meta.dirname, "../../../.github/workflows/ci.yml"),
      "utf8",
    );
    const job = workflow.slice(
      workflow.indexOf("\n  mutation:\n"),
      workflow.indexOf("\n  browser:\n"),
    );
    const limit = Number(/test:mutation -- .*--minutes (\d+)/.exec(job)?.[1]);
    const timeout = Number(/timeout-minutes: (\d+)/.exec(job)?.[1]);
    assert.equal(limit, 10, "the mutation job does not stop Stryker at the 10 minutes of pins §9");
    assert.ok(
      timeout >= limit + 3,
      `a timeout of ${timeout} minutes leaves no time to set up and report`,
    );
  });
});
