import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Fixture } from "../fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const CLI = join(REPO_ROOT, "tools/factory/src/cli.ts");
const PAGE = "docs/architecture/goal-tracker.md";

const TRACEABILITY = `# Requirements traceability

## 1. Features

| Group | Feature | Topic files | Decisions | Proof | Status |
|---|---|---|---|---|---|
| "Writing" | "Fast core" | format | SYN-01 | EXP-06 | Designed (EXP-06) |
| "Visuals" | "Doc and deck from one file" | views | VIE-01 | EXP-09 | Designed (EXP-09) |

## 2. Users
`;

const PINS = `# Pins

## 11. Quality targets for v1

| Criterion | Target in v1 | Proof |
|---|---|---|
| Implementation cost | The time budgets hold | EXP-06 |
| Experience | 80% of slides need no edit | EXP-09 |
| Behaviour with JavaScript off | A pre-render shows text | BRW-08 |

## 12. Quality gates
`;

const EXPERIMENTS = `# Experiments

## 1. Product experiments

| ID | Question | Analysis ids | Success criterion | Effort | Milestone |
|---|---|---|---|---|---|
| EXP-06 | Is the core fast? | A | Budgets hold | 2 weeks | M0 |
| EXP-09 | Do deck rules fit? | B | 80% need no edit | 12 days | M3 |

## 2. Platform experiments

| ID | Risk | Method | Success criterion | Effort | Milestone |
|---|---|---|---|---|---|
| X-ENG-1 | Notarisation | Sign | Accepts | 2 days | M1 |

## 3. Experiments not in this plan
`;

const RESULTS = `# Goal results

## 1. Results

| Date | Proof | Measure | Value | Verdict | Evidence |
|---|---|---|---|---|---|
| 2026-12-10 | EXP-06 | Parse time of 50 KiB | 210 ms | misses | [report](../../features/002-parse-speed/report.md#1-runs) |
| 2026-12-20 | EXP-06 | Parse time of 50 KiB | 44 ms | meets | [report](../../features/002-parse-speed/report.md#1-runs) |

## 2. Case targets

| Area | Prefixes | Target | Owner |
|---|---|---|---|
| Base syntax | \`syn-base\` | 80 | SL-66 |
| Front matter | \`syn-front-matter\`, \`syn-version\` | 40 | SL-66 |
| Assets | \`pkg\` | 40 | SL-11 |
`;

function parserCase(id: string, classes: readonly string[] = ["parser"]): string {
  return JSON.stringify({ id, requirement: "R-SYN-001", classes, since: "1.0" });
}

/** A fixture repository with the five sources of the goal tracker. */
function goalRepo(files: Record<string, string> = {}): Fixture {
  return new Fixture({
    "docs/architecture/traceability.md": TRACEABILITY,
    "docs/architecture/pins.md": PINS,
    "docs/architecture/experiments.md": EXPERIMENTS,
    "docs/architecture/goal-results.md": RESULTS,
    "conformance/cases/syn/syn-base-blocks-001.json": parserCase("syn-base-blocks-001"),
    "conformance/cases/syn/syn-base-nul-001.json": parserCase("syn-base-nul-001"),
    "conformance/cases/syn/syn-front-matter-001.json": parserCase("syn-front-matter-001"),
    "conformance/cases/syn/syn-version-first-line-001.json": parserCase(
      "syn-version-first-line-001",
    ),
    "conformance/cases/pkg/pkg-assets-001.json": parserCase("pkg-assets-001"),
    "conformance/cases/syn/syn-alert-001.json": parserCase("syn-alert-001"),
    "conformance/cases/val/val-only-001.json": parserCase("val-only-001", ["validator"]),
    "calm/model.json": JSON.stringify({ nodes: [] }),
    "docs/register.md": "Decisions\n",
    ...files,
  });
}

function runFactory(fixture: Fixture, args: string[]): { code: number; output: string } {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: fixture.root,
    encoding: "utf8",
  });
  return { code: result.status ?? 1, output: `${result.stdout}\n${result.stderr}` };
}

function readPage(fixture: Fixture): string {
  return readFileSync(join(fixture.root, PAGE), "utf8");
}

/** The first cells of the data rows of the table under the heading that contains `heading`. */
function listRowLabels(page: string, heading: string): string[] {
  const lines = page.split("\n");
  const start = lines.findIndex((line) => line.startsWith("## ") && line.includes(heading));
  const rows: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith("## ")) break;
    if (line.startsWith("| ") && !line.startsWith("|---"))
      rows.push(line.split("|")[1]?.trim() ?? "");
  }
  return rows.slice(1);
}

/** The table row whose first cell starts with `label`. */
function findRow(page: string, label: string): string {
  const row = page.split("\n").find((line) => line.startsWith(`| ${label}`));
  assert.ok(row !== undefined, `the page has no row for ${label}:\n${page}`);
  return row;
}

describe("goal tracker", () => {
  it("022/S-001 shows each promise with its latest result, its trend or Not tested", () => {
    const fixture = goalRepo();
    const run = runFactory(fixture, ["goals"]);
    assert.equal(run.code, 0, run.output);
    const page = readPage(fixture);

    assert.deepEqual(listRowLabels(page, "1. Features"), ['"Writing"', '"Visuals"']);
    assert.deepEqual(listRowLabels(page, "2. Quality targets"), [
      "Implementation cost",
      "Experience",
      "Behaviour with JavaScript off",
    ]);

    const fast = findRow(page, '"Writing"');
    assert.match(fast, /"Fast core"/);
    assert.match(fast, /experiments\.md#1-product-experiments/, "a feature row links its target");
    assert.match(fast, /44 ms/);
    assert.doesNotMatch(fast, /210 ms/);
    assert.match(fast, /better/);

    const deck = findRow(page, '"Visuals"');
    assert.match(deck, /Not tested/);
    assert.match(deck, /EXP-09/);
    assert.match(deck, /M3/);

    const cost = findRow(page, "Implementation cost");
    assert.match(cost, /pins\.md#11-quality-targets-for-v1/);
    assert.doesNotMatch(cost, /The time budgets hold/, "the page links the target, not a copy");
    assert.match(cost, /44 ms/);
    assert.match(cost, /better/);

    const experience = findRow(page, "Experience");
    assert.match(experience, /Not tested/);
    assert.match(experience, /EXP-09 in M3/);

    const scriptOff = findRow(page, "Behaviour with JavaScript off");
    assert.match(scriptOff, /Not tested/);
    assert.match(scriptOff, /BRW-08/);

    assert.equal(runFactory(fixture, ["goals"]).code, 0);
    assert.equal(readPage(fixture), page, "a second run changes no byte");
  });

  it("022/S-002 the factory check fails on a stale page and names the command", () => {
    const fixture = goalRepo();
    assert.equal(runFactory(fixture, ["goals"]).code, 0);
    fixture.write({ [PAGE]: `${readPage(fixture)}\nA hand edit.\n` });

    assert.equal(runFactory(fixture, ["codeowners", "--write"]).code, 0);
    const stale = runFactory(fixture, ["check"]);
    assert.equal(stale.code, 1, stale.output);
    const problems = stale.output.split("\n").filter((line) => line.includes("goal-tracker.md"));
    assert.equal(problems.length, 1, stale.output);
    assert.match(problems[0] ?? "", /mise run factory:goals/);

    assert.equal(runFactory(fixture, ["goals"]).code, 0);
    const current = runFactory(fixture, ["check"]);
    assert.equal(current.code, 0, current.output);
    assert.doesNotMatch(current.output, /goal-tracker\.md/);
    assert.doesNotMatch(current.output, /factory:goals/);
  });

  it("022/S-003 counts the parser cases of each area against its target and owner", () => {
    const fixture = goalRepo();
    const run = runFactory(fixture, ["goals"]);
    assert.equal(run.code, 0, run.output);
    const page = readPage(fixture);

    assert.match(findRow(page, "Base syntax"), /\| 2 \| 80 \| SL-66 \|/);
    assert.match(findRow(page, "Front matter"), /\| 2 \| 40 \| SL-66 \|/);
    assert.match(findRow(page, "Assets"), /\| 1 \| 40 \| SL-11 \|/);
    assert.match(findRow(page, "Other"), /\| 1 \|/);
    assert.match(findRow(page, "Total"), /\| 6 \| 160 \|/);
  });
});
