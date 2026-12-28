import { readFileSync } from "node:fs";
import { join } from "node:path";
import { findFiles, readText } from "./files.ts";
import { cellsOf } from "./lexicon.ts";

/** The goal tracker page that `factory goals` writes (U67). */
export const GOAL_TRACKER = "docs/architecture/goal-tracker.md";
/** Goal results: the one home of each measured result and of the case targets (U67). */
const GOAL_RESULTS = "docs/architecture/goal-results.md";
const TRACEABILITY = "docs/architecture/traceability.md";
const PINS = "docs/architecture/pins.md";
const EXPERIMENTS = "docs/architecture/experiments.md";
const CASES = "conformance/cases";
const PINS_TARGETS = "pins.md#11-quality-targets-for-v1";

/** An id such as EXP-06, X-ENG-1 or BRW-08. */
const PROOF_ID = /\b[A-Z]+(?:-[A-Z]+)?-[0-9]+\b/g;
const VERDICT_ORDER: readonly string[] = ["misses", "partly", "meets"];
const VERDICTS: readonly string[] = [...VERDICT_ORDER, "baseline"];

/** One row of a Markdown table: its cells by header name, and its line number. */
interface TableRow {
  readonly cells: ReadonlyMap<string, string>;
  readonly line: number;
}

export interface GoalResult {
  readonly date: string;
  readonly proof: string;
  readonly measure: string;
  readonly value: string;
  readonly verdict: string;
  readonly evidence: string;
}

export interface CaseTarget {
  readonly area: string;
  readonly prefixes: readonly string[];
  readonly target: number;
  readonly owner: string;
}

interface GoalRow {
  readonly cells: readonly string[];
  readonly proofs: readonly string[];
}

export interface GoalInputs {
  readonly features: readonly GoalRow[];
  readonly criteria: readonly GoalRow[];
  /** The milestone of each experiment id. */
  readonly milestones: ReadonlyMap<string, string>;
  readonly results: readonly GoalResult[];
  readonly targets: readonly CaseTarget[];
  /** The id of each case file whose classes hold `parser`. */
  readonly parserCases: readonly string[];
}

/**
 * The rows of the first table under the heading that contains `heading` and whose first header is
 * `first`. Unlike `tableRows`, it checks the columns and the cell count, and keeps line numbers (FR-009).
 */
function buildTableRows(
  markdown: string,
  file: string,
  heading: string,
  first: string,
  columns: readonly string[],
): TableRow[] {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => /^#+ /.test(line) && line.includes(heading));
  const end = lines.findIndex((line, index) => index > start && /^#+ /.test(line));
  const stop = end === -1 ? lines.length : end;
  const header = lines.findIndex(
    (line, index) => start !== -1 && index > start && index < stop && cellsOf(line)[0] === first,
  );
  if (start === -1 || header === -1) {
    throw new Error(`${file}: no table "${first}" under the heading "${heading}"`);
  }
  const names = cellsOf(lines[header] ?? "");
  const missing = columns.find((column) => !names.includes(column));
  if (missing !== undefined) {
    throw new Error(`${file}:${header + 1}: the table "${first}" has no column "${missing}"`);
  }
  const rows: TableRow[] = [];
  for (let index = header + 2; index < stop; index++) {
    const line = lines[index] ?? "";
    if (!line.startsWith("|")) break;
    const cells = cellsOf(line);
    if (cells.length !== names.length) {
      throw new Error(
        `${file}:${index + 1}: the row has ${cells.length} cells, and the header has ${names.length}`,
      );
    }
    rows.push({
      cells: new Map(names.map((name, at) => [name, cells[at] ?? ""])),
      line: index + 1,
    });
  }
  return rows;
}

function cellOf(row: TableRow, column: string): string {
  return row.cells.get(column) ?? "";
}

function findProofIds(cell: string): string[] {
  return [...new Set(cell.match(PROOF_ID) ?? [])];
}

function readRequired(root: string, file: string): string {
  const text = readText(root, file);
  if (text === undefined) throw new Error(`${file}: the file is missing`);
  return text;
}

function loadParserCases(root: string): string[] {
  const ids: string[] = [];
  for (const file of findFiles(root, [`${CASES}/**/*.json`])) {
    let value: unknown;
    try {
      value = JSON.parse(readFileSync(join(root, file), "utf8"));
    } catch {
      throw new Error(`${file}: the case is not JSON`);
    }
    if (typeof value !== "object" || value === null) continue;
    const id: unknown = Reflect.get(value, "id");
    const classes: unknown = Reflect.get(value, "classes");
    if (Array.isArray(classes) && classes.includes("parser")) {
      if (typeof id !== "string") throw new Error(`${file}: the case has no string id`);
      ids.push(id);
    }
  }
  return ids;
}

function buildResults(text: string): GoalResult[] {
  const columns = ["Date", "Proof", "Measure", "Value", "Verdict", "Evidence"];
  return buildTableRows(text, GOAL_RESULTS, "Results", "Date", columns).map((row) => {
    const verdict = cellOf(row, "Verdict");
    if (!VERDICTS.includes(verdict)) {
      throw new Error(
        `${GOAL_RESULTS}:${row.line}: column "Verdict": "${verdict}" is not one of ${VERDICTS.join(", ")}`,
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cellOf(row, "Date"))) {
      throw new Error(
        `${GOAL_RESULTS}:${row.line}: column "Date": "${cellOf(row, "Date")}" is not YYYY-MM-DD`,
      );
    }
    return {
      date: cellOf(row, "Date"),
      proof: cellOf(row, "Proof"),
      measure: cellOf(row, "Measure"),
      value: cellOf(row, "Value"),
      verdict,
      evidence: cellOf(row, "Evidence"),
    };
  });
}

function buildTargets(text: string): CaseTarget[] {
  const columns = ["Area", "Prefixes", "Target", "Owner"];
  return buildTableRows(text, GOAL_RESULTS, "Case targets", "Area", columns).map((row) => {
    const target = Number(cellOf(row, "Target"));
    if (!/^\d+$/.test(cellOf(row, "Target"))) {
      throw new Error(
        `${GOAL_RESULTS}:${row.line}: column "Target": "${cellOf(row, "Target")}" is not a count`,
      );
    }
    const prefixes = [...cellOf(row, "Prefixes").matchAll(/`([^`]+)`/g)].map(
      (match) => match[1] ?? "",
    );
    if (prefixes.length === 0) {
      throw new Error(`${GOAL_RESULTS}:${row.line}: column "Prefixes": no prefix in backticks`);
    }
    return { area: cellOf(row, "Area"), prefixes, target, owner: cellOf(row, "Owner") };
  });
}

/** Reads and parses the five sources of the goal tracker. */
export function loadGoalInputs(root: string): GoalInputs {
  const traceability = readRequired(root, TRACEABILITY);
  const pins = readRequired(root, PINS);
  const experiments = readRequired(root, EXPERIMENTS);
  const results = readRequired(root, GOAL_RESULTS);
  const features = buildTableRows(traceability, TRACEABILITY, "1. Features", "Group", [
    "Feature",
    "Proof",
  ]).map((row) => ({
    cells: [cellOf(row, "Group"), cellOf(row, "Feature")],
    proofs: findProofIds(cellOf(row, "Proof")),
  }));
  const criteria = buildTableRows(pins, PINS, "11. Quality targets", "Criterion", ["Proof"]).map(
    (row) => ({ cells: [cellOf(row, "Criterion")], proofs: findProofIds(cellOf(row, "Proof")) }),
  );
  const milestones = new Map<string, string>();
  for (const heading of ["1. Product experiments", "2. Platform experiments"]) {
    for (const row of buildTableRows(experiments, EXPERIMENTS, heading, "ID", ["Milestone"])) {
      milestones.set(cellOf(row, "ID"), cellOf(row, "Milestone"));
    }
  }
  return {
    features,
    criteria,
    milestones,
    results: buildResults(results),
    targets: buildTargets(results),
    parserCases: loadParserCases(root),
  };
}

/** The results of `proofs`, newest last. Same dates keep file order. */
function findResults(results: readonly GoalResult[], proofs: readonly string[]): GoalResult[] {
  return results
    .map((result, order) => ({ result, order }))
    .filter(({ result }) => proofs.includes(result.proof))
    .toSorted(
      (left, right) =>
        left.result.date.localeCompare(right.result.date) || left.order - right.order,
    )
    .map(({ result }) => result);
}

/** Better, worse, same, first or baseline, from the two newest results of one proof id and measure. */
export function buildTrend(results: readonly GoalResult[], latest: GoalResult): string {
  if (latest.verdict === "baseline") return "baseline";
  const same = findResults(results, [latest.proof]).filter(
    (result) => result.measure === latest.measure && result.verdict !== "baseline",
  );
  const previous = same.at(-2);
  if (previous === undefined) return "first";
  const change = VERDICT_ORDER.indexOf(latest.verdict) - VERDICT_ORDER.indexOf(previous.verdict);
  if (change > 0) return "better";
  return change < 0 ? "worse" : "same";
}

/** The newest result of each proof id and measure of a row, in the order of latest report. */
function findLatestResults(
  results: readonly GoalResult[],
  proofs: readonly string[],
): GoalResult[] {
  const latest = new Map<string, GoalResult>();
  for (const result of findResults(results, proofs)) {
    const key = `${result.proof} ${result.measure}`;
    latest.delete(key);
    latest.set(key, result);
  }
  return [...latest.values()];
}

/** The worst verdict of the latest results: a baseline counts only when no other verdict exists. */
function getWorstVerdict(latest: readonly GoalResult[]): string {
  const ranked = latest
    .map((result) => VERDICT_ORDER.indexOf(result.verdict))
    .filter((rank) => rank !== -1);
  if (ranked.length === 0) return "baseline";
  return VERDICT_ORDER[Math.min(...ranked)] ?? "baseline";
}

/** The proof ids of a row with no result, each with its milestone where it is an experiment. */
function findUntested(inputs: GoalInputs, proofs: readonly string[]): string[] {
  const tested = new Set(inputs.results.map((result) => result.proof));
  return proofs
    .filter((proof) => !tested.has(proof))
    .map((proof) => {
      const milestone = inputs.milestones.get(proof);
      return milestone === undefined ? proof : `${proof} in ${milestone}`;
    });
}

/** The Verdict, Latest results and Trend cells of one row (FR-004, FR-005). */
function renderResultCells(inputs: GoalInputs, proofs: readonly string[]): string {
  const latest = findLatestResults(inputs.results, proofs);
  const untested = findUntested(inputs, proofs);
  if (latest.length === 0) {
    return `Not tested | ${untested.join(", ") || "no proof id"} | none`;
  }
  const cells = latest.map(
    (result) =>
      `${result.proof} ${result.measure}: ${result.value} (${result.verdict}, ${result.date}, ${result.evidence}).`,
  );
  if (untested.length > 0) cells.push(`Not tested: ${untested.join(", ")}.`);
  const trends = latest.map((result) => buildTrend(inputs.results, result));
  return `${getWorstVerdict(latest)} | ${cells.join(" ")} | ${trends.join(", ")}`;
}

/** The link to the home of a feature's target: the success criteria of its experiments (FR-003). */
function renderTargetLink(proofs: readonly string[]): string {
  const links: string[] = [];
  if (proofs.some((proof) => proof.startsWith("EXP-"))) {
    links.push("[experiments §1](experiments.md#1-product-experiments)");
  }
  if (proofs.some((proof) => proof.startsWith("X-ENG-"))) {
    links.push("[experiments §2](experiments.md#2-platform-experiments)");
  }
  return links.join(", ") || "none";
}

/** The area of a case id: the target with the longest prefix of the id. */
export function findArea(targets: readonly CaseTarget[], id: string): CaseTarget | undefined {
  let best: CaseTarget | undefined;
  let length = -1;
  for (const target of targets) {
    for (const prefix of target.prefixes) {
      if (id.startsWith(prefix) && prefix.length > length) {
        best = target;
        length = prefix.length;
      }
    }
  }
  return best;
}

function renderCases(inputs: GoalInputs): string[] {
  const counts = new Map<string, number>();
  let other = 0;
  for (const id of inputs.parserCases) {
    const area = findArea(inputs.targets, id);
    if (area === undefined) other += 1;
    else counts.set(area.area, (counts.get(area.area) ?? 0) + 1);
  }
  const sum = inputs.targets.reduce((total, target) => total + target.target, 0);
  return [
    "| Area | Prefixes | Cases | Target | Owner |",
    "|---|---|---|---|---|",
    ...inputs.targets.map(
      (target) =>
        `| ${target.area} | ${target.prefixes.map((prefix) => `\`${prefix}\``).join(", ")} | ${counts.get(target.area) ?? 0} | ${target.target} | ${target.owner} |`,
    ),
    `| Other | none | ${other} | none | none |`,
    `| Total | all | ${inputs.parserCases.length} | ${sum} | none |`,
  ];
}

/** The goal tracker page, from its inputs only (FR-007). */
export function renderGoalTracker(inputs: GoalInputs): string {
  const used = new Set([...inputs.features, ...inputs.criteria].flatMap((row) => row.proofs));
  const others = inputs.results.filter((result) => !used.has(result.proof));
  return [
    "# Goal tracker",
    "",
    "> **Summary**",
    "> - **What:** each feature of the requirements and each quality target, with its latest result and trend, and the parser case count of each area.",
    "> - **Who:** the project lead and each session that reports a result or adds a case.",
    "> - **Decision:** `mise run factory:goals` writes this page, and `factory:check` fails when it is stale (U67). Do not edit it by hand.",
    "",
    "**Status:** current. **Read next:** [goal results](goal-results.md#1-results), [traceability](traceability.md#1-features), [pins §11](pins.md#11-quality-targets-for-v1).",
    "",
    "## 1. Features",
    "",
    `Each row is a feature of the [requirements](../requirements.md#key-features). [Traceability §1](traceability.md#1-features) gives its proof. The success criterion of each proof experiment is its target.`,
    "",
    "| Group | Feature | Target | Proof | Verdict | Latest results | Trend |",
    "|---|---|---|---|---|---|---|",
    ...inputs.features.map(
      (row) =>
        `| ${row.cells.join(" | ")} | ${renderTargetLink(row.proofs)} | ${row.proofs.join(", ") || "none"} | ${renderResultCells(inputs, row.proofs)} |`,
    ),
    "",
    "## 2. Quality targets",
    "",
    `Each row is a criterion of [pins §11](${PINS_TARGETS}), which holds its target.`,
    "",
    "| Criterion | Target | Proof | Verdict | Latest results | Trend |",
    "|---|---|---|---|---|---|",
    ...inputs.criteria.map(
      (row) =>
        `| ${row.cells.join(" | ")} | [pins §11](${PINS_TARGETS}) | ${row.proofs.join(", ") || "none"} | ${renderResultCells(inputs, row.proofs)} |`,
    ),
    "",
    "## 3. Parser cases",
    "",
    "The count holds each case file whose classes hold `parser`, under the area with the longest matching prefix. [Goal results §2](goal-results.md#2-case-targets) gives the targets.",
    "",
    ...renderCases(inputs),
    "",
    "## 4. Other results",
    "",
    others.length === 0
      ? "None. Each result belongs to a feature or a quality target."
      : [
          "| Proof | Verdict | Latest results | Trend |",
          "|---|---|---|---|",
          ...[...new Set(others.map((result) => result.proof))].map(
            (proof) => `| ${proof} | ${renderResultCells(inputs, [proof])} |`,
          ),
        ].join("\n"),
    "",
  ].join("\n");
}

/** The stale page problem of `factory check`, or none. The check runs only where goal results exist. */
export function checkGoalTracker(root: string): string[] {
  if (readText(root, GOAL_RESULTS) === undefined) return [];
  let page: string;
  try {
    page = renderGoalTracker(loadGoalInputs(root));
  } catch (error) {
    return [`goal tracker: ${error instanceof Error ? error.message : String(error)}`];
  }
  if (readText(root, GOAL_TRACKER) === page) return [];
  return [`${GOAL_TRACKER} is stale or missing: run mise run factory:goals`];
}
