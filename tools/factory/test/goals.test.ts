import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildTrend,
  type CaseTarget,
  checkGoalTracker,
  findArea,
  type GoalInputs,
  type GoalResult,
  loadGoalInputs,
  renderGoalTracker,
} from "../src/goals.ts";
import { Fixture } from "./fixture.ts";

function result(date: string, verdict: string, measure = "Time", proof = "EXP-06"): GoalResult {
  return { date, proof, measure, value: "1", verdict, evidence: "[report](r.md#1-runs)" };
}

const TARGETS: readonly CaseTarget[] = [
  { area: "Syntax", prefixes: ["syn"], target: 10, owner: "SL-66" },
  { area: "Front matter", prefixes: ["syn-front-matter"], target: 5, owner: "SL-66" },
];

function inputs(changes: Partial<GoalInputs> = {}): GoalInputs {
  return {
    features: [{ cells: ['"Writing"', '"Fast"'], proofs: ["EXP-06"] }],
    criteria: [],
    milestones: new Map([["EXP-06", "M0"]]),
    results: [],
    targets: TARGETS,
    parserCases: [],
    ...changes,
  };
}

const SOURCES: Record<string, string> = {
  "docs/architecture/traceability.md":
    "## 1. Features\n\n| Group | Feature | Proof |\n|---|---|---|\n| a | b | EXP-06; v1: the M2 test, X-ENG-1 and BRW-08 |\n",
  "docs/architecture/pins.md":
    "## 11. Quality targets for v1\n\n| Criterion | Proof |\n|---|---|\n",
  "docs/architecture/experiments.md":
    "## 1. Product experiments\n\n| ID | Milestone |\n|---|---|\n| EXP-06 | M0 |\n\n## 2. Platform experiments\n\n| ID | Milestone |\n|---|---|\n| X-ENG-1 | M1 |\n",
  "docs/architecture/goal-results.md":
    "## 1. Results\n\n| Date | Proof | Measure | Value | Verdict | Evidence |\n|---|---|---|---|---|---|\n\n## 2. Case targets\n\n| Area | Prefixes | Target | Owner |\n|---|---|---|---|\n",
};

describe("goals", () => {
  it("reads proof ids of each form and leaves out the words", () => {
    const loaded = loadGoalInputs(new Fixture(SOURCES).root);
    assert.deepEqual(loaded.features[0]?.proofs, ["EXP-06", "X-ENG-1", "BRW-08"]);
    assert.equal(loaded.milestones.get("X-ENG-1"), "M1");
  });

  it("orders verdicts misses, partly, meets for the trend", () => {
    const pairs: [string, string, string][] = [
      ["misses", "partly", "better"],
      ["meets", "partly", "worse"],
      ["partly", "partly", "same"],
    ];
    for (const [before, after, trend] of pairs) {
      const results = [result("2026-12-01", before), result("2026-12-02", after)];
      assert.equal(buildTrend(results, results[1] ?? assert.fail("no result")), trend);
    }
    const one = [result("2026-12-01", "meets")];
    assert.equal(buildTrend(one, one[0] ?? assert.fail("no result")), "first");
    const base = [result("2026-12-01", "meets"), result("2026-12-02", "baseline")];
    assert.equal(buildTrend(base, base[1] ?? assert.fail("no result")), "baseline");
  });

  it("gives the worst verdict of the latest result of each measure", () => {
    const page = renderGoalTracker(
      inputs({ results: [result("2026-12-01", "misses", "Other"), result("2026-12-02", "meets")] }),
    );
    assert.match(
      page,
      /\| misses \| EXP-06 Other: 1 \(misses.*\. EXP-06 Time: 1 \(meets.* \| first, first \|/,
    );
  });

  it("compares only results of the same measure", () => {
    const results = [result("2026-12-01", "misses", "Other"), result("2026-12-02", "meets")];
    assert.equal(buildTrend(results, results[1] ?? assert.fail("no result")), "first");
  });

  it("takes the later row when two results share a date", () => {
    const page = renderGoalTracker(
      inputs({
        results: [
          { ...result("2026-12-01", "misses"), value: "old" },
          { ...result("2026-12-01", "meets"), value: "new" },
        ],
      }),
    );
    assert.match(page, /\| meets \| EXP-06 Time: new \(meets.* \| better \|/);
  });

  it("counts a case under the area with the longest prefix", () => {
    assert.equal(findArea(TARGETS, "syn-front-matter-001")?.area, "Front matter");
    assert.equal(findArea(TARGETS, "syn-base-001")?.area, "Syntax");
    assert.equal(findArea(TARGETS, "pkg-001"), undefined);
  });

  it("lists a result with no promise under Other results", () => {
    const page = renderGoalTracker(
      inputs({ results: [result("2026-12-01", "meets", "Time", "EXP-99")] }),
    );
    assert.match(page, /\| EXP-99 \| meets \| EXP-99 Time: 1 \(meets/);
  });

  it("says Not tested with the milestone, and gives no milestone for an id that is not an experiment", () => {
    const page = renderGoalTracker(
      inputs({ features: [{ cells: ["a", "b"], proofs: ["EXP-06", "BRW-08"] }] }),
    );
    assert.match(page, /\| Not tested \| EXP-06 in M0, BRW-08 \| none \|/);
  });

  it("stops on a table it cannot read, with the file, row and column", () => {
    const bad = {
      ...SOURCES,
      "docs/architecture/goal-results.md":
        (SOURCES["docs/architecture/goal-results.md"] ?? "").replace(
          "|---|---|---|---|---|---|\n",
          "|---|---|---|---|---|---|\n| 27 Dec | EXP-06 | Time | 1 | meets | r |\n",
        ) ?? "",
    };
    assert.throws(() => loadGoalInputs(new Fixture(bad).root), /goal-results\.md:5: column "Date"/);
    const verdict = {
      ...SOURCES,
      "docs/architecture/goal-results.md":
        (SOURCES["docs/architecture/goal-results.md"] ?? "").replace(
          "|---|---|---|---|---|---|\n",
          "|---|---|---|---|---|---|\n| 2026-12-27 | EXP-06 | Time | 1 | good | r |\n",
        ) ?? "",
    };
    assert.throws(() => loadGoalInputs(new Fixture(verdict).root), /:5: column "Verdict"/);
    const short = {
      ...SOURCES,
      "docs/architecture/pins.md":
        "## 11. Quality targets\n\n| Criterion | Proof |\n|---|---|\n| a |\n",
    };
    assert.throws(() => loadGoalInputs(new Fixture(short).root), /pins\.md:5: the row has 1 cells/);
    const column = {
      ...SOURCES,
      "docs/architecture/pins.md": "## 11. Quality targets\n\n| Criterion | Test |\n|---|---|\n",
    };
    assert.throws(
      () => loadGoalInputs(new Fixture(column).root),
      /pins\.md:3: .* no column "Proof"/,
    );
  });

  it("stops on a case target with no count or no prefix, and on a case with no id", () => {
    const withTarget = (row: string): Record<string, string> => ({
      ...SOURCES,
      "docs/architecture/goal-results.md": `${SOURCES["docs/architecture/goal-results.md"] ?? ""}${row}\n`,
    });
    assert.throws(
      () => loadGoalInputs(new Fixture(withTarget("| A | `syn-a` | 1e2 | SL-66 |")).root),
      /goal-results\.md:\d+: column "Target"/,
    );
    assert.throws(
      () => loadGoalInputs(new Fixture(withTarget("| A | syn-a | 10 | SL-66 |")).root),
      /goal-results\.md:\d+: column "Prefixes"/,
    );
    const noId = {
      ...SOURCES,
      "conformance/cases/syn/a.json": JSON.stringify({ classes: ["parser"] }),
    };
    assert.throws(
      () => loadGoalInputs(new Fixture(noId).root),
      /a\.json: the case has no string id/,
    );
  });

  it("lists the untested proof ids of a row beside its results", () => {
    const page = renderGoalTracker(
      inputs({
        features: [{ cells: ["a", "b"], proofs: ["EXP-06", "EXP-09"] }],
        milestones: new Map([
          ["EXP-06", "M0"],
          ["EXP-09", "M3"],
        ]),
        results: [result("2026-12-01", "meets")],
      }),
    );
    assert.match(
      page,
      /\| meets \| EXP-06 Time: 1 \(meets.*\)\. Not tested: EXP-09 in M3\. \| first \|/,
    );
  });

  it("checks nothing where goal results are absent, and reports a missing page", () => {
    assert.deepEqual(checkGoalTracker(new Fixture({}).root), []);
    assert.match(checkGoalTracker(new Fixture(SOURCES).root)[0] ?? "", /stale or missing/);
  });
});
