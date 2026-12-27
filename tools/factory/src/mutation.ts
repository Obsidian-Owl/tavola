import { existsSync } from "node:fs";
import { join } from "node:path";
import { changedFiles } from "./git.ts";
import { field, isRecord } from "./json.ts";

/** The test sets of a mutation run (features/016-mutation-score-trial). */
export const MUTATION_SETS = {
  unit: {
    config: "stryker.config.json",
    report: "reports/mutation/unit.json",
    tests: "the core unit tests",
  },
  all: {
    config: "stryker.all.config.json",
    report: "reports/mutation/all.json",
    tests: "the conformance cases, the core scenario tests and the core unit tests",
  },
} as const;

export type MutationSet = keyof typeof MUTATION_SETS;

// SL-54 owns the YAML code, and the all set does not run its scenario tests yet.
const CORE_SOURCE = /^packages\/core\/src\/(?!yaml\/).+\.ts$/;
const DETECTED = new Set(["Killed", "Timeout"]);
const COLUMNS = ["Killed", "Timeout", "Survived", "NoCoverage"] as const;

export function isMutationSet(name: string): name is MutationSet {
  return Object.hasOwn(MUTATION_SETS, name);
}

/** The files to mutate: one given file, the core source files changed from a base, or `undefined` for all. */
export function listMutationFiles(
  root: string,
  choice: { readonly base?: string | undefined; readonly file?: string | undefined },
): string[] | undefined {
  if (choice.file !== undefined) return [choice.file];
  if (choice.base === undefined) return undefined;
  return changedFiles(root, choice.base)
    .filter((path) => CORE_SOURCE.test(path) && existsSync(join(root, path)))
    .toSorted();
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
  const detected = COLUMNS.filter((status) => DETECTED.has(status)).reduce(
    (sum, status) => sum + (counts.get(status) ?? 0),
    0,
  );
  const score = valid === 0 ? "none" : `${((detected / valid) * 100).toFixed(1)}%`;
  return `| ${label} | ${score} | ${cells.join(" | ")} | ${valid} |`;
}
