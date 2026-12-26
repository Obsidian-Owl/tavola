# Spec: parse speed

> **Summary**
> - **What:** a speed harness measures the planned core against the EXP-06 budgets and sets the body byte limit.
> - **Who:** the core lead, who sets the parser strategy and the limit (O16), and the project lead, who reviews this spec.
> - **Decision:** approve the three measures, the sample method and the rule that turns a timing into the body byte limit.

**Status:** draft. **Read next:** [brief](brief.md#1-problem), [EXP-06](../../docs/architecture/experiments.md#1-product-experiments), [time budgets](../../docs/architecture/pins.md#9-time-budgets).

## 1. Journey

```mermaid
journey
  accTitle: Parse speed experiment
  accDescr: The core lead runs the harness on a CI runner and reads a verdict for each budget. Then pins gets the body byte limit and the calibration factor.
  title Parse speed experiment
  section Measure
    Run the harness on a CI runner: 3: Core lead
    Read a verdict for each budget: 4: Core lead
  section Decide
    Set the body byte limit: 4: Core lead
    Record the calibration factor: 3: Specification editor
```

## 2. Scenarios

This slice is in the Experiment lane ([factory §2](../../docs/factory/README.md#2-lanes)). The report proves each scenario, so this spec stays draft.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The generated files of FR-003 and a CI runner | The harness runs | The report gives the median and the 95th percentile of each measure of FR-004 to FR-006, with a verdict against [pins §9](../../docs/architecture/pins.md#9-time-budgets) | `report.md`: budgets |
| S-002 | The CPU throttle of FR-007 | The harness parses files of growing size | The report gives the largest body that parses in less than 2 s. That size is the proposed body byte limit. | `report.md`: body byte limit |
| S-003 | Timings from the CI runner and from the laptop of FR-008 | The harness compares them | The report gives a calibration factor for each CI CPU, and the spread of its samples | `report.md`: calibration |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The prototype MUST parse with micromark and its GFM extensions, plus front matter and rich block YAML, as [C08](../../docs/architecture/conflict-log.md) plans. It MUST expose `parse(bytes)`. |
| FR-002 | Each measure MUST run 5 warm-up rounds, then 30 samples. The report MUST give the median and the 95th percentile. |
| FR-003 | A seeded generator MUST write the test files: prose, tables and a mix, at 20 KiB, 50 KiB, 100 KiB, 256 KiB and 1 MiB. One worst-case file MUST stay inside each limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits). |
| FR-004 | Core parse MUST time one call of `parse(bytes)` on each 50 KiB file, in Node.js and in headless Chromium. |
| FR-005 | The LSP measure MUST time a re-parse of the changed top-level block after a one-line edit, on files up to 1 MiB. |
| FR-006 | The binary measure MUST time one check request to a Node.js SEA over standard I/O, with its start-up included. |
| FR-007 | The body byte measure MUST run in headless Chromium with a 4 times CPU throttle, the slowest device of pins §9. It MUST grow the body in 256 KiB steps, up to the 32 MiB file limit. It MAY stop at the first median of 4 s of CI time ([research](research.md#1-decisions), row "Size sweep"). |
| FR-008 | The calibration factor MUST be the ratio of the median core parse on the CI runner to that on the laptop. The project lead runs the harness once on their own 2024 laptop. The report names its model, and the factor stays provisional until O20 closes. Each CI run gets its own factor, because runner CPUs differ. |
| FR-009 | The report MUST name the runner, the CPU, the Node.js and Chromium versions, the throttle and the commit of the harness. |
| FR-010 | The merged change MUST set the body byte limit in pins §10 and a calibration factor for each CI CPU in pins §9, and close O16. |

## 4. Non-goals

- Do not build `@tavola/core`. SL-09 builds it; the prototype is thrown away.
- Do not choose a Rust parser. A missed budget gives a margin, and SL-08 decides.
- Do not add the nightly speed jobs or the A/B gate (SL-18, X-ENG-8).
- Do not close O20, and do not measure on a phone.
- Do not measure render time. EXP-07 and the merge queue own the render budgets.

## 5. Edge cases

- Two CI runs differ by more than 10% in a median: the report shows both, and uses the slower one after calibration.
- Above 256 KiB, the core parses in a Worker ([pins §9](../../docs/architecture/pins.md#9-time-budgets)). The CDP throttle does not slow a Worker, so the body byte measure times the same parse on the page ([research](research.md#1-decisions)).
- A measure misses its budget: the report gives the margin in per cent and the input that missed.
- The worst-case file parses slower than the 1 MiB prose file: the limit uses the worst case.

## 6. Open questions

None. The project lead answered both questions on 14 December 2026.

| Question | Answer |
|---|---|
| Q1. How does an experiment slice prove its scenarios? | The report proves them, and the spec stays draft. [Factory §2](../../docs/factory/README.md#2-lanes) adds the Experiment lane. |
| Q2. Which laptop stands in for the reference laptop of O20? | The project lead's own 2024 laptop (FR-008) |

## 7. Read next

- The plan, `plan.md`, comes next: the design and the test strategy.
