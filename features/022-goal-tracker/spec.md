# Spec: goal tracker and parser case targets

> **Summary**
> - **What:** `mise run factory:goals` writes a goal tracker page from the traceability table, pins §11, the experiments and the new goal results. `factory:check` fails when the page is stale.
> - **Who:** the project lead, who reads progress and reviews this spec, and each session that merges a result or a parser case.
> - **Decision:** each feature and quality target shows its target link, its latest result, its trend and "Not tested" where no result exists. Each area of parser cases shows its count, its target and its owner (U67).

**Status:** current. **Read next:** [brief](brief.md#1-problem), [traceability](../../docs/architecture/traceability.md#1-features), [pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1).

## 1. Journey

```mermaid
journey
  accTitle: A result reaches the goal tracker
  accDescr: A session merges an experiment report and adds a row to goal results. It runs the goals command, which writes the page. The factory check passes, and the project lead reads the new result and its trend on the page.
  title A result reaches the goal tracker
  section Pull request
    Add a row to goal results: 4: Agent
    Run the goals command: 4: Agent
    The factory check passes: 5: Agent
  section Main
    Read each feature with its latest result: 5: Project lead
```

## 2. Scenarios

Each scenario has a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each test runs the command on a fixture copy of the input files.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A traceability table, an experiments table, a pins §11 table and goal results with two rows for EXP-06 and none for EXP-09 | A user runs `factory goals` | The page has one row for each feature and each pins §11 criterion. The EXP-06 rows give the latest value and the trend from the previous row. The EXP-09 rows say "Not tested" with the milestone M3. | 3, from the plan |
| S-002 | A page that differs from the output of `factory goals`, then the same page after the command runs | A user runs `factory check` each time | The first run reports the stale page, names `mise run factory:goals` and exits non-zero. The second run reports no goal tracker problem. | 3, from the plan |
| S-003 | Case files of three areas, one case with no matching area, and a case targets table | A user runs `factory goals` | Each area shows its parser case count, its target and its owner. The case with no area counts under "Other". The page gives the sum of the targets and the total count. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | Goal results MUST be `docs/architecture/goal-results.md`. §1 holds one row for each result: the date, the proof id, the measure, the value, the verdict and a link to the evidence. |
| FR-002 | A verdict MUST be `meets`, `partly`, `misses` or `baseline`. A pull request that reports a result MUST add its row (U67). |
| FR-003 | The tracker MUST have one row for each row of [traceability §1](../../docs/architecture/traceability.md#1-features), and one row for each criterion of [pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1). Each row MUST link the home of its target, and never copy it. A feature row links the success criteria of its experiments. A criterion row links pins §11. |
| FR-004 | A row MUST list the newest result of each proof id and measure of the row, and give the worst of their verdicts. It MUST also list each proof id with no result as "Not tested", with its milestone from [experiments](../../docs/architecture/experiments.md#1-product-experiments). An untested id does not change the verdict. With no result at all, the verdict MUST be "Not tested". |
| FR-005 | Each listed result MUST have a trend. It compares the two newest verdicts of its proof id and measure, in the order `misses`, `partly`, `meets`. It reads "better", "worse", "same" or "first". A `baseline` verdict reads "baseline". |
| FR-006 | §2 of goal results MUST hold the case targets: each area, its case id prefixes, its target and its owning slice. The tracker MUST count each case file whose `classes` holds `parser` under the area with the longest matching prefix. |
| FR-007 | `factory goals` MUST write `docs/architecture/goal-tracker.md`. The output MUST depend only on the input files, so a second run changes no byte. |
| FR-008 | `factory check` MUST report a stale or missing page as a problem that names `mise run factory:goals`. |
| FR-009 | A table that the command cannot read MUST stop it with an error that names the file, the row and the column. |

## 4. Non-goals

The [brief](brief.md#3-non-goals) lists the non-goals: no new cases, no browser adapter, no `tools/spec-extract`, no `R-SYN` ids, no measure that only CI holds, no dashboard and no change to the rows of PR 41.

## 5. Edge cases

- Two results of one proof id have the same date. The later row in the file wins.
- A result names a proof id that no feature or criterion uses. The page lists it under "Other results", so no result goes missing.
- A proof cell holds words as well as ids, such as "v1: the M2 test of the decision report". Only ids such as `EXP-06`, `X-ENG-1` or `BRW-08` count as proof ids.
- A proof id is not an experiment, such as `BRW-08`. "Not tested" then gives the id with no milestone.
- PR 41 adds the "Presentation against HTML" criterion to pins §11. FR-003 adds its row with no change to the code.

## 6. Open questions

None. The brief settled the parts, and the project lead chose SL-66 as the owner of the back-fill.

## 7. Read next

- [Plan](plan.md): the design and the test strategy.
