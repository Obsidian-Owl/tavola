import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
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
 * The changed or new files of the repository, from `git status`. An in-place run that a signal stops can
 * leave a mutant in the source, so the run needs none before and after. Ignored files do not count.
 */
export function findTreeChanges(root: string): string[] {
  return git(root, ["status", "--porcelain", "--untracked-files=all"])
    .split("\n")
    .filter((line) => line.length > 0)
    .map((line) => line.slice(3));
}

const COLUMNS = ["Killed", "Timeout", "Survived", "NoCoverage"] as const;

/** The status of a planned mutant that a stopped run did not test. */
const NOT_TESTED = "Pending";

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

function loadStrykerConfig(root: string, config: string): unknown {
  return JSON.parse(readFileSync(join(root, config), "utf8"));
}

/** The files and folders of a run, from the repository root. A run deletes them before or after Stryker. */
interface RunPaths {
  readonly report: string;
  readonly events: string;
  readonly tempDir: string;
}

/**
 * The run paths of the set. They are fixed here, and each config must name the same ones, so no
 * config value can point a delete somewhere else.
 */
function getRunPaths(set: MutationSet): RunPaths {
  return {
    report: `reports/mutation/${set}.json`,
    events: `reports/mutation/${set}-events`,
    tempDir: ".stryker-tmp",
  };
}

/**
 * Throws when the config of the set names other run paths, or when a folder on a run path is a link,
 * which could lead a recursive delete out of the repository.
 */
function assertRunPaths(root: string, set: MutationSet): void {
  const { config } = MUTATION_SETS[set];
  const parsed = loadStrykerConfig(root, config);
  const paths = getRunPaths(set);
  const named = [
    ["jsonReporter.fileName", field(field(parsed, "jsonReporter"), "fileName"), paths.report],
    ["eventReporter.baseDir", field(field(parsed, "eventReporter"), "baseDir"), paths.events],
    ["tempDirName", field(parsed, "tempDirName") ?? paths.tempDir, paths.tempDir],
  ] as const;
  for (const [key, value, path] of named) {
    if (value !== path) throw new Error(`${config} must set ${key} to "${path}"`);
  }
  for (const path of ["reports", "reports/mutation", paths.events, paths.report, paths.tempDir]) {
    if (isLink(join(root, path))) {
      throw new Error(`${path} is a link, so the mutation run deletes nothing in it`);
    }
  }
}

function isLink(path: string): boolean {
  try {
    return lstatSync(path).isSymbolicLink();
  } catch {
    return false;
  }
}

/** The parsed JSON of a file, or `undefined` when a stop signal cut its write short. */
function loadEventFile(path: string): unknown {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return undefined;
  }
}

/**
 * A Stryker JSON report from the event files of a run that may have stopped: each planned mutant,
 * with its tested status or `Pending`. It gives `undefined` when the run stopped before the plan.
 */
export function loadEventReport(root: string, folder: string): unknown {
  const dir = join(root, folder);
  const names = existsSync(dir) ? readdirSync(dir).toSorted() : [];
  const planName = names.find((name) => name.endsWith("-onMutationTestingPlanReady.json"));
  const plans =
    planName === undefined ? undefined : field(loadEventFile(join(dir, planName)), "mutantPlans");
  if (!Array.isArray(plans)) return undefined;
  const status = new Map<string, string>();
  for (const name of names.filter((each) => each.endsWith("-onMutantTested.json"))) {
    const result = loadEventFile(join(dir, name));
    if (result !== undefined)
      status.set(String(field(result, "id")), String(field(result, "status")));
  }
  const files: Record<string, { mutants: { id: string; status: string }[] }> = {};
  const roots = [root, realpathSync(root)];
  for (const plan of plans) {
    const id = String(field(field(plan, "mutant"), "id"));
    const path = toRepositoryPath(roots, String(field(field(plan, "mutant"), "fileName")));
    files[path] ??= { mutants: [] };
    files[path].mutants.push({ id, status: status.get(id) ?? NOT_TESTED });
  }
  return { files };
}

/** The path of a file from the repository root, which Stryker may give as its real path. */
function toRepositoryPath(roots: readonly string[], fileName: string): string {
  const paths = roots.map((each) => relative(each, fileName));
  return paths.find((path) => !path.startsWith("..")) ?? fileName;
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
    "| File | Score | Killed | Timed out | Survived | No coverage | Not tested | Mutants |",
    "|---|---|---|---|---|---|---|---|",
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
  const untested = counts.get(NOT_TESTED) ?? 0;
  return `| ${label} | ${score} | ${cells.join(" | ")} | ${untested} | ${valid} |`;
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
  limit?: TimeLimit,
): { set: MutationSet; note: string; timedOut: boolean } {
  if (cap === undefined || asked !== "all") return { set: asked, note: "", timedOut: false };
  const { config } = MUTATION_SETS.all;
  assertRunPaths(root, "all");
  const tempDir = join(root, getRunPaths("all").tempDir);
  const sandboxes = listEntries(tempDir);
  const dryRun = spawnSync(
    "pnpm",
    ["exec", "stryker", "run", config, "--mutate", files.join(","), "--dryRunOnly"],
    { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", 2], ...timeoutOption(limit) },
  );
  if (limit !== undefined && isTimedOut(dryRun.error)) {
    removeNewEntries(tempDir, sandboxes);
    return {
      set: "unit",
      note: `The run stopped at its time limit of ${formatMinutes(limit.minutes)} while it counted the mutants of the all set, so no mutant ran.\n`,
      timedOut: true,
    };
  }
  const count = readMutantCount(dryRun.stdout ?? "");
  if (count !== undefined && count <= cap) return { set: "all", note: "", timedOut: false };
  const made = count === undefined ? "an unknown number of" : String(count);
  return {
    set: "unit",
    note: `The all set would make ${made} mutants, over the cap of ${cap}, so the unit set ran.\n\n`,
    timedOut: false,
  };
}

/** The time limit of one mutation command, which the dry run of the cap and the scored run share. */
export interface TimeLimit {
  readonly minutes: number;
  /** The time it ends, in milliseconds since the epoch. */
  readonly endsAt: number;
}

/** The spawn option that stops a child at the end of the limit. A timeout of 0 would mean none. */
function timeoutOption(limit: TimeLimit | undefined): { timeout?: number } {
  return limit === undefined ? {} : { timeout: Math.max(1, Math.round(limit.endsAt - Date.now())) };
}

/** The JSON report of a Stryker run, and the minutes of the time limit that stopped it, if one did. */
export interface StrykerRun {
  readonly report: unknown;
  readonly stoppedAt: number | undefined;
}

/**
 * Runs Stryker with the config of the set on the files, or `undefined` when Stryker fails. With a
 * time limit, a stop signal ends the run, and the report comes from its event files.
 */
export function runStryker(
  root: string,
  set: MutationSet,
  files: readonly string[],
  limit?: TimeLimit,
): StrykerRun | undefined {
  const { config } = MUTATION_SETS[set];
  assertRunPaths(root, set);
  const paths = getRunPaths(set);
  const reportPath = join(root, paths.report);
  const tempDir = join(root, paths.tempDir);
  rmSync(reportPath, { force: true });
  rmSync(join(root, paths.events), { recursive: true, force: true });
  const sandboxes = listEntries(tempDir);
  // Stryker's own output goes to standard error, so standard output holds only the table. Through
  // pnpm, a nested `pnpm exec` in a sandbox does not install into the shared node_modules. At the
  // limit, spawnSync sends SIGTERM, which pnpm passes on to Stryker.
  const stryker = spawnSync(
    "pnpm",
    ["exec", "stryker", "run", config, "--mutate", files.join(",")],
    { cwd: root, stdio: ["ignore", 2, 2], ...timeoutOption(limit) },
  );
  if (limit !== undefined && isTimedOut(stryker.error)) {
    // A stopped run leaves its sandbox, a copy of the repository that links back to node_modules.
    // An in-place run keeps its backups there, and restores them itself on the signal.
    if (!MUTATION_SETS[set].inPlace) removeNewEntries(tempDir, sandboxes);
    return { report: loadEventReport(root, paths.events), stoppedAt: limit.minutes };
  }
  if (stryker.status !== 0 || !existsSync(reportPath)) return undefined;
  return { report: JSON.parse(readFileSync(reportPath, "utf8")), stoppedAt: undefined };
}

function listEntries(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).map((entry) => join(dir, entry)) : [];
}

/** Removes the entries of a folder that were not there before, such as the sandbox of a stopped run. */
function removeNewEntries(dir: string, before: readonly string[]): void {
  for (const path of listEntries(dir)) {
    if (!before.includes(path)) rmSync(path, { recursive: true, force: true });
  }
}

function isTimedOut(error: Error | undefined): boolean {
  return error !== undefined && field(error, "code") === "ETIMEDOUT";
}

/** The score table of a Stryker run, after a note on the tested share when the time limit stopped it. */
export function renderStrykerRun(stryker: StrykerRun, set: MutationSet): string {
  const stop =
    stryker.stoppedAt === undefined ? "" : renderStopNote(stryker.report, stryker.stoppedAt);
  const table = stryker.report === undefined ? "" : renderScoreTable(stryker.report, set);
  return `${stop}${table}`;
}

function formatMinutes(minutes: number): string {
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

function formatCount(value: number): string {
  return value.toLocaleString("en-AU");
}

/** The note above the table of a run that the time limit stopped, with the tested share of its mutants. */
function renderStopNote(report: unknown, minutes: number): string {
  if (report === undefined) {
    return `The run stopped at its time limit of ${formatMinutes(minutes)} before it tested a mutant, so it has no score.\n`;
  }
  const files = field(report, "files");
  const mutants = Object.values(isRecord(files) ? files : {}).flatMap((file) => {
    const list = field(file, "mutants");
    return Array.isArray(list) ? list : [];
  });
  const tested = mutants.filter((mutant) => field(mutant, "status") !== NOT_TESTED).length;
  return `The run stopped at its time limit of ${formatMinutes(minutes)}, with ${formatCount(tested)} of ${formatCount(mutants.length)} mutants tested. The score counts only the tested mutants.\n\n`;
}
