import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { changedFiles, git } from "./git.ts";
import { field, isRecord } from "./json.ts";

interface MutationSetConfig {
  readonly config: string;
  readonly tests: string;
  readonly source: RegExp;
  /** Stryker writes each mutant into the source files of the repository, not into a sandbox copy. */
  readonly inPlace: boolean;
}

/** The core source that the unit and all sets mutate. SL-58 adds the YAML code. */
const CORE_SOURCE = /^packages\/core\/src\/(?!yaml\/).+\.ts$/;
/** The source folders of the cases set. */
const CASES_FOLDERS = ["packages/core/src", "packages/assets/src"] as const;

/** The test sets of a mutation run (features/016-mutation-score-trial). */
export const MUTATION_SETS: Readonly<Record<"unit" | "all" | "cases", MutationSetConfig>> = {
  unit: {
    config: "stryker.config.json",
    tests: "the core unit tests, without `limits.test.ts`",
    source: CORE_SOURCE,
    inPlace: false,
  },
  all: {
    config: "stryker.all.config.json",
    tests:
      "the conformance cases, the core parser scenario tests and the core unit tests, without `limits.test.ts`",
    source: CORE_SOURCE,
    inPlace: false,
  },
  // The suite alone, as another implementation runs it: core with its YAML code, and assets (U73).
  cases: {
    config: "stryker.cases.config.json",
    tests: "the conformance cases alone",
    source: /^packages\/(?:core|assets)\/src\/.+\.ts$/,
    inPlace: true,
  },
};

export type MutationSet = keyof typeof MUTATION_SETS;

// The source of each set is the one list of its files to mutate. SL-58 adds the YAML code to the
// unit and all sets, whose scenario tests the all set does not run yet.

/**
 * The changed or new files under the source folders of the cases set, from `git status`.
 * An in-place run that a signal stops can leave a mutant there, so the run needs none before and after.
 */
export function findSourceChanges(root: string): string[] {
  return git(root, ["status", "--porcelain", "--untracked-files=all", "--", ...CASES_FOLDERS])
    .split("\n")
    .filter((line) => line.length > 0)
    .map((line) => line.slice(3));
}
const COLUMNS = ["Killed", "Timeout", "Survived", "NoCoverage"] as const;

export function isMutationSet(name: string): name is MutationSet {
  return Object.hasOwn(MUTATION_SETS, name);
}

/** The files to mutate: one given file, or the source files of the set that changed from a base, or all of them. */
export function listMutationFiles(
  root: string,
  choice: { readonly base?: string | undefined; readonly file?: string | undefined },
  set: MutationSet = "unit",
): string[] {
  if (choice.file !== undefined) return [choice.file];
  const paths =
    choice.base === undefined
      ? git(root, ["ls-files", "packages/core/src", "packages/assets/src"]).split("\n")
      : changedFiles(root, choice.base);
  const { source } = MUTATION_SETS[set];
  return paths.filter((path) => source.test(path) && existsSync(join(root, path))).toSorted();
}

/** The path of the JSON report that a Stryker config writes. */
export function findReportPath(root: string, config: string): string {
  const path = field(
    field(JSON.parse(readFileSync(join(root, config), "utf8")), "jsonReporter"),
    "fileName",
  );
  if (typeof path !== "string") throw new Error(`${config} has no jsonReporter.fileName`);
  return path;
}

/** A Markdown table of the score of each file and of all files, from a Stryker JSON report. */
export function renderScoreTable(report: unknown, set: MutationSet): string {
  const files = field(report, "files");
  if (!isRecord(files)) throw new Error("the Stryker report has no files object");
  const rows = Object.keys(files)
    .toSorted()
    .map((path) => ({
      label: `\`${path}\``,
      counts: countStatuses(field(files[path], "mutants")),
    }));
  const total = new Map<string, number>();
  for (const { counts } of rows) {
    for (const [status, count] of counts) total.set(status, (total.get(status) ?? 0) + count);
  }
  return [
    `## Mutation score: ${set} set`,
    "",
    `Tests: ${MUTATION_SETS[set].tests}. The score does not block the merge.`,
    "",
    "| File | Score | Killed | Timed out | Survived | No coverage | Mutants |",
    "|---|---|---|---|---|---|---|",
    renderRow("All files", total),
    ...rows.map((row) => renderRow(row.label, row.counts)),
    "",
  ].join("\n");
}

function countStatuses(mutants: unknown): Map<string, number> {
  const counts = new Map<string, number>();
  for (const mutant of Array.isArray(mutants) ? mutants : []) {
    const status = String(field(mutant, "status"));
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  return counts;
}

function renderRow(label: string, counts: ReadonlyMap<string, number>): string {
  const cells = COLUMNS.map((status) => counts.get(status) ?? 0);
  const valid = cells.reduce((sum, count) => sum + count, 0);
  const detected = (counts.get("Killed") ?? 0) + (counts.get("Timeout") ?? 0);
  const score = valid === 0 ? "none" : `${((detected / valid) * 100).toFixed(1)}%`;
  return `| ${label} | ${score} | ${cells.join(" | ")} | ${valid} |`;
}

/** The mutant count from the log of a Stryker run, or `undefined` when the log has none. */
export function readMutantCount(log: string): number | undefined {
  const match = /Instrumented \d+ source file\(s\) with (\d+) mutant\(s\)/.exec(log);
  return match?.[1] === undefined ? undefined : Number(match[1]);
}

/**
 * The set to run. With a cap, a dry run counts the mutants of the all set, which runs every test
 * for each one. Over the cap, or with no count, the unit set runs instead, with a note (U53).
 */
export function fitMutationSet(
  root: string,
  asked: MutationSet,
  cap: number | undefined,
  files: readonly string[],
): { set: MutationSet; note: string } {
  if (cap === undefined || asked !== "all") return { set: asked, note: "" };
  const dryRun = spawnSync(
    "pnpm",
    [
      "exec",
      "stryker",
      "run",
      MUTATION_SETS.all.config,
      "--mutate",
      files.join(","),
      "--dryRunOnly",
    ],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", 2] },
  );
  const count = readMutantCount(dryRun.stdout ?? "");
  if (count !== undefined && count <= cap) return { set: "all", note: "" };
  const made = count === undefined ? "an unknown number of" : String(count);
  return {
    set: "unit",
    note: `The all set would make ${made} mutants, over the cap of ${cap}, so the unit set ran.\n\n`,
  };
}

/** Runs Stryker with the config of the set on the files, and gives its JSON report, or `undefined`. */
export function runStryker(root: string, set: MutationSet, files: readonly string[]): unknown {
  const { config } = MUTATION_SETS[set];
  const reportPath = join(root, findReportPath(root, config));
  rmSync(reportPath, { force: true });
  // Stryker's own output goes to standard error, so standard output holds only the table.
  const stryker = spawnSync(
    "pnpm",
    ["exec", "stryker", "run", config, "--mutate", files.join(",")],
    {
      cwd: root,
      stdio: ["ignore", 2, 2],
    },
  );
  if (stryker.status !== 0 || !existsSync(reportPath)) return undefined;
  return JSON.parse(readFileSync(reportPath, "utf8"));
}
