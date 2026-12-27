import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { changedFiles, git } from "./git.ts";
import { field, isRecord } from "./json.ts";

/** The test sets of a mutation run (features/016-mutation-score-trial). */
export const MUTATION_SETS = {
  unit: {
    config: "stryker.config.json",
    tests: "the core unit tests",
  },
  all: {
    config: "stryker.all.config.json",
    tests: "the conformance cases, the core parser scenario tests and the core unit tests",
  },
} as const;

export type MutationSet = keyof typeof MUTATION_SETS;

// The one list of the files to mutate. SL-58 adds the YAML code, whose scenario tests the all set
// does not run yet.
const CORE_SOURCE = /^packages\/core\/src\/(?!yaml\/).+\.ts$/;
const COLUMNS = ["Killed", "Timeout", "Survived", "NoCoverage"] as const;

export function isMutationSet(name: string): name is MutationSet {
  return Object.hasOwn(MUTATION_SETS, name);
}

/** The files to mutate: one given file, or the core source files that changed from a base, or all of them. */
export function listMutationFiles(
  root: string,
  choice: { readonly base?: string | undefined; readonly file?: string | undefined },
): string[] {
  if (choice.file !== undefined) return [choice.file];
  const paths =
    choice.base === undefined
      ? git(root, ["ls-files", "packages/core/src"]).split("\n")
      : changedFiles(root, choice.base);
  return paths.filter((path) => CORE_SOURCE.test(path) && existsSync(join(root, path))).toSorted();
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
    `Tests: ${MUTATION_SETS[set].tests}, without \`limits.test.ts\`. The score does not block the merge.`,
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
