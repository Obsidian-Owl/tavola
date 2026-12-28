/** The requirement coverage run (implementation §4.3): each requirement has a case or a row in the gap list. */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type ConformanceCase, REQUIREMENT, RunStop } from "./case.ts";

/** A requirement table row starts with its id, such as `| R-PKG-001 |`. */
const REQUIREMENT_ROW = /^\| (R-[A-Z]+-[0-9]{3}) \|/;
const GAP_FILE = "conformance/requirement-gaps.json";

/** The requirement ids of the tables in each Markdown file under `docs/spec/` of `root`. */
export function loadRequirementIds(root: string): Set<string> {
  const folder = join(root, "docs/spec");
  const ids = new Set<string>();
  if (!existsSync(folder)) return ids;
  const files = readdirSync(folder, { withFileTypes: true, recursive: true }).filter(
    (entry) => entry.isFile() && entry.name.endsWith(".md"),
  );
  for (const entry of files) {
    for (const line of readFileSync(join(entry.parentPath, entry.name), "utf8").split("\n")) {
      const id = REQUIREMENT_ROW.exec(line)?.[1];
      if (id !== undefined) ids.add(id);
    }
  }
  return ids;
}

/** The ids of the gap list: a JSON array of requirement ids with no case yet (U73). */
export function loadGapIds(path: string): string[] {
  return parseGapIds(path, () => readFileSync(path, "utf8"));
}

function parseGapIds(path: string, readText: () => string): string[] {
  let value: unknown;
  try {
    value = JSON.parse(readText());
  } catch {
    throw new RunStop(`${path}: the gap list must be a JSON array of requirement ids`);
  }
  if (
    !Array.isArray(value) ||
    !value.every((id) => typeof id === "string" && REQUIREMENT.test(id))
  ) {
    throw new RunStop(`${path}: the gap list must be a JSON array of requirement ids`);
  }
  return value;
}

/** Each coverage fault: an id with no case and no gap row, a gap id with a case or no table row, and a case with an unknown id. */
export function findCoverageProblems(
  ids: ReadonlySet<string>,
  cases: readonly ConformanceCase[],
  gaps: readonly string[],
): string[] {
  const covered = new Set(cases.map((entry) => entry.requirement));
  const gapSet = new Set(gaps);
  const problems: string[] = [];
  for (const id of [...ids].toSorted()) {
    if (!covered.has(id) && !gapSet.has(id))
      problems.push(`${id} has no case and is not in the gap list`);
  }
  for (const id of [...gapSet].toSorted()) {
    if (!ids.has(id))
      problems.push(`${id} is in the gap list, but no requirement table defines it`);
    else if (covered.has(id)) problems.push(`${id} has a case, so remove it from the gap list`);
  }
  for (const entry of cases) {
    if (!ids.has(entry.requirement)) {
      problems.push(`${entry.requirement} of case ${entry.id} has no requirement table row`);
    }
  }
  return problems;
}

/** Runs git in `root` and gives its output, or undefined when git fails. */
function runGit(root: string, args: string[]): string | undefined {
  const run = spawnSync("git", ["-C", root, ...args], { encoding: "utf8", maxBuffer: 64 << 20 });
  return run.status === 0 ? run.stdout : undefined;
}

/**
 * The gap ids that joined the list since `base`, although a requirement table at `base` already defined them.
 * Only an id whose table row is new may join the gap list (conformance §2). A base with no gap list gives none.
 */
export function findJoinedGaps(root: string, base: string, gaps: readonly string[]): string[] {
  if (base.startsWith("-"))
    throw new RunStop(`--base ${base}: a git revision must not start with -`);
  if (runGit(root, ["rev-parse", "--verify", "--quiet", `${base}^{commit}`]) === undefined) {
    throw new RunStop(`--base ${base}: git knows no such commit`);
  }
  const baseText = runGit(root, ["show", `${base}:${GAP_FILE}`]);
  if (baseText === undefined) return [];
  const baseGaps = new Set(parseGapIds(`${base}:${GAP_FILE}`, () => baseText));
  const rows =
    runGit(root, [
      "grep",
      "-h",
      "-E",
      String.raw`^\| R-[A-Z]+-[0-9]{3} \|`,
      base,
      "--",
      "docs/spec",
    ]) ?? "";
  const baseIds = new Set(rows.split("\n").map((line) => REQUIREMENT_ROW.exec(line)?.[1]));
  return gaps
    .filter((id) => !baseGaps.has(id) && baseIds.has(id))
    .map((id) => `${id} joined the gap list, but ${base} already defined it`);
}
