import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

/** The range of each grammar section that holds `R-SYN` rows, from FR-002 of features/025. */
const AREA_RANGES = new Map([
  ["Base syntax", 1],
  ["File regions", 2],
  ["Front matter and the version line", 3],
  ["Rich blocks", 4],
  ["Ids", 5],
  ["Reserved containers", 6],
  ["Common rules", 7],
  ["Tavola YAML", 8],
  ["Limits", 9],
]);

interface RequirementTable {
  heading: string;
  ids: string[];
}

/** The requirement ids of each requirement table in the spec files, with the `##` heading above it. */
function findRequirementTables(): RequirementTable[] {
  const tables: RequirementTable[] = [];
  for (const file of findMarkdownFiles(join(REPO_ROOT, "docs/spec"))) {
    let heading = "";
    let current: string[] = [];
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const id = REQUIREMENT_ROW.exec(line)?.[1];
      if (id !== undefined) {
        current.push(id);
        continue;
      }
      if (current.length > 0) tables.push({ heading, ids: current });
      current = [];
      const title = /^## (?:\d+\. )?(.+)$/.exec(line)?.[1];
      if (title !== undefined) heading = title;
    }
    if (current.length > 0) tables.push({ heading, ids: current });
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

    // Against a base, a rule that the base defined must not move into the gap list.
    const git = (args: string[]): void => {
      const result = spawnSync(
        "git",
        ["-c", "user.name=Test", "-c", "user.email=t@example.invalid", ...args],
        {
          cwd: root,
          encoding: "utf8",
        },
      );
      assert.equal(result.status, 0, result.stderr);
    };
    git(["init", "-q"]);
    git(["add", "."]);
    git(["commit", "-q", "-m", "base"]);
    rmSync(join(root, "conformance/cases/syn/syn-two-001.json"));
    writeGaps(root, ["R-SYN-102", "R-SYN-103", "R-SYN-104"]);
    const moved = runTool([HARNESS, "coverage", "--root", root, "--base", "HEAD"]);
    assert.equal(moved.status, 1, moved.output);
    assert.match(moved.output, /R-SYN-102 joined the gap list/);
    assert.equal(runTool([HARNESS, "coverage", "--root", root]).status, 0);

    // An id whose table row is new may join the gap list in the same change.
    writeCase(root, "syn-two-001", "R-SYN-102");
    writeFileSync(
      join(root, "docs/spec/rules.md"),
      `${TABLE}| R-SYN-105 | A parser MUST read five. |\n`,
    );
    writeGaps(root, ["R-SYN-103", "R-SYN-104", "R-SYN-105"]);
    const added = runTool([HARNESS, "coverage", "--root", root, "--base", "HEAD"]);
    assert.equal(added.status, 0, added.output);

    // The change that first adds the gap list may name ids that its base defined.
    git(["rm", "-q", "-f", "conformance/requirement-gaps.json"]);
    git(["commit", "-q", "-m", "no gap list"]);
    writeGaps(root, ["R-SYN-103", "R-SYN-104", "R-SYN-105"]);
    const first = runTool([HARNESS, "coverage", "--root", root, "--base", "HEAD"]);
    assert.equal(first.status, 0, first.output);
  });

  it("025/S-007 the repository passes the coverage run and the extract check, with R-SYN ids in their ranges", () => {
    const coverage = runTool([HARNESS, "coverage", "--root", REPO_ROOT]);
    assert.equal(coverage.status, 0, coverage.output);
    const check = runTool([EXTRACT, "--root", REPO_ROOT, "--check"]);
    assert.equal(check.status, 0, check.output);

    const syntaxTables = findRequirementTables().filter(({ ids }) =>
      ids.some((id) => id.startsWith("R-SYN-")),
    );
    assert.ok(syntaxTables.length >= 8, `the spec has a requirement table for each area`);
    const used = new Set<number>();
    for (const { heading, ids } of syntaxTables) {
      const range = AREA_RANGES.get(heading);
      assert.ok(range !== undefined, `FR-002 gives a range to the section "${heading}"`);
      for (const id of ids) {
        assert.equal(Math.floor(Number(id.slice(-3)) / 100), range, `${id} sits in ${heading}`);
      }
      assert.ok(!used.has(range), `only one table takes the range ${range}NN`);
      used.add(range);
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
