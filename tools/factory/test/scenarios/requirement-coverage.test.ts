import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const HARNESS = join(REPO_ROOT, "tools/conformance/src/cli.ts");
const EXTRACT = join(REPO_ROOT, "tools/spec-extract/src/cli.ts");
const REQUIREMENT_ROW = /^\| (R-[A-Z]+-\d{3}) \|/;

/** The environment of a child process, with no coverage folder, so the gates of factory:test stay the same. */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

interface ToolRun {
  status: number | null;
  output: string;
}

function runTool(args: string[]): ToolRun {
  const run = spawnSync(process.execPath, args, {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: childEnvironment(),
    timeout: 60_000,
  });
  return { status: run.status, output: `${run.stdout}\n${run.stderr}` };
}

function buildCase(id: string, requirement: string): object {
  return {
    id,
    requirement,
    classes: ["parser"],
    since: "1.0",
    input: { text: "text\n", fileName: "case.md" },
    expect: { treeMatch: "subset", tree: { type: "root" }, diagnostics: [] },
  };
}

function writeCase(root: string, id: string, requirement: string): void {
  writeFileSync(
    join(root, `conformance/cases/syn/${id}.json`),
    `${JSON.stringify(buildCase(id, requirement))}\n`,
  );
}

function writeGaps(root: string, ids: string[]): void {
  writeFileSync(join(root, "conformance/requirement-gaps.json"), `${JSON.stringify(ids)}\n`);
}

const TABLE = [
  "# Rules",
  "",
  "| Id | Requirement |",
  "|---|---|",
  "| R-SYN-101 | A parser MUST read one. |",
  "| R-SYN-102 | A parser MUST read two. |",
  "| R-SYN-103 | A parser MUST read three. |",
  "| R-SYN-104 | A parser MUST read four. |",
  "",
].join("\n");

/** Every `.md` file under a folder, recursively. */
function findMarkdownFiles(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** The requirement ids of each requirement table in the spec files, one list for each table. */
function findRequirementTables(): string[][] {
  const tables: string[][] = [];
  for (const file of findMarkdownFiles(join(REPO_ROOT, "docs/spec"))) {
    let current: string[] = [];
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const id = REQUIREMENT_ROW.exec(line)?.[1];
      if (id !== undefined) {
        current.push(id);
      } else if (current.length > 0) {
        tables.push(current);
        current = [];
      }
    }
    if (current.length > 0) tables.push(current);
  }
  return tables;
}

describe("requirement coverage", () => {
  it("025/S-004 the coverage run reports each kind of gap fault, and passes once they are fixed", () => {
    const root = mkdtempSync(join(tmpdir(), "tavola-coverage-"));
    mkdirSync(join(root, "docs/spec"), { recursive: true });
    mkdirSync(join(root, "conformance/cases/syn"), { recursive: true });
    writeFileSync(join(root, "docs/spec/rules.md"), TABLE);
    writeCase(root, "syn-one-001", "R-SYN-101");
    writeCase(root, "syn-two-001", "R-SYN-102");
    writeCase(root, "syn-ghost-001", "R-SYN-199");
    writeGaps(root, ["R-SYN-102", "R-SYN-104", "R-SYN-105"]);

    const run = runTool([HARNESS, "coverage", "--root", root]);
    assert.equal(run.status, 1, run.output);
    const faults = run.output.split("\n").filter((line) => /R-SYN-\d{3}/.test(line));
    for (const id of ["R-SYN-103", "R-SYN-102", "R-SYN-105", "R-SYN-199"]) {
      assert.ok(
        faults.some((line) => line.includes(id)),
        `the run names ${id}\n${run.output}`,
      );
    }
    assert.ok(
      !faults.some((line) => line.includes("R-SYN-101") || line.includes("R-SYN-104")),
      `a covered id and a listed gap are not faults\n${run.output}`,
    );

    writeGaps(root, ["R-SYN-103", "R-SYN-104"]);
    writeCase(root, "syn-ghost-001", "R-SYN-101");
    const fixed = runTool([HARNESS, "coverage", "--root", root]);
    assert.equal(fixed.status, 0, fixed.output);
  });

  it("025/S-007 the repository passes the coverage run and the extract check, with R-SYN ids in their ranges", () => {
    const coverage = runTool([HARNESS, "coverage", "--root", REPO_ROOT]);
    assert.equal(coverage.status, 0, coverage.output);
    const check = runTool([EXTRACT, "--root", REPO_ROOT, "--check"]);
    assert.equal(check.status, 0, check.output);

    const syntaxTables = findRequirementTables().filter((ids) =>
      ids.some((id) => id.startsWith("R-SYN-")),
    );
    assert.ok(syntaxTables.length >= 8, `the spec has a requirement table for each area`);
    for (const ids of syntaxTables) {
      const hundreds = new Set(ids.map((id) => Number(id.slice(-3)) / 100).map(Math.floor));
      assert.equal(hundreds.size, 1, `one table holds one range: ${ids.join(", ")}`);
      assert.ok(!hundreds.has(0), `no table takes a 0NN id: ${ids[0]}`);
    }

    const cases = readdirSync(join(REPO_ROOT, "conformance/cases/syn"));
    for (const name of cases) {
      const value = JSON.parse(
        readFileSync(join(REPO_ROOT, "conformance/cases/syn", name), "utf8"),
      );
      assert.doesNotMatch(value.requirement, /^R-SYN-00\d$/, `${name} cites a retired id`);
    }
  });
});
