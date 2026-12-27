import assert from "node:assert/strict";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { run } from "../src/cli.ts";
import {
  findReportPath,
  listMutationFiles,
  MUTATION_SETS,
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
    assert.match(table, /^\| All files \| 60\.0% \| 2 \| 1 \| 1 \| 1 \| 5 \|$/m);
    assert.match(
      table,
      /^\| `packages\/core\/src\/parse\/a\.ts` \| 50\.0% \| 1 \| 1 \| 1 \| 1 \| 4 \|$/m,
    );
    assert.match(
      table,
      /^\| `packages\/core\/src\/parse\/b\.ts` \| 100\.0% \| 1 \| 0 \| 0 \| 0 \| 1 \|$/m,
    );
  });

  it("labels the all set, and gives no score for a file with no valid mutant", () => {
    const table = renderScoreTable(strykerReport({ "x.ts": ["CompileError"] }), "all");
    assert.match(table, /^## Mutation score: all set/m);
    assert.match(table, /conformance/);
    assert.match(table, /^\| `x\.ts` \| none \| 0 \| 0 \| 0 \| 0 \| 0 \|$/m);
  });

  it("rejects a report with no files object", () => {
    assert.throws(() => renderScoreTable({ schemaVersion: "2" }, "unit"), /no files/);
  });
});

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

  it("reads the report path of a config, and rejects a config with none", () => {
    const root = new Fixture({
      "good.json": JSON.stringify({ jsonReporter: { fileName: "reports/x.json" } }),
      "bad.json": "{}",
    }).root;
    assert.equal(findReportPath(root, "good.json"), "reports/x.json");
    assert.throws(() => findReportPath(root, "bad.json"), /no jsonReporter\.fileName/);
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
