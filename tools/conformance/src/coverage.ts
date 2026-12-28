/** The requirement coverage run (implementation §4.3): each requirement has a case or a row in the gap list. */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { type ConformanceCase, RunStop } from "./case.ts";

/** A requirement table row starts with its id, such as `| R-PKG-001 |`. */
const REQUIREMENT_ROW = /^\| (R-[A-Z]+-[0-9]{3}) \|/;
const REQUIREMENT = /^R-[A-Z]+-[0-9]{3}$/;

/** The requirement ids of the tables in each Markdown file under `docs/spec/` of `root`. */
export function readRequirementIds(root: string): Set<string> {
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
export function readGapIds(path: string): string[] {
  let value: unknown;
  try {
    value = JSON.parse(readFileSync(path, "utf8"));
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
