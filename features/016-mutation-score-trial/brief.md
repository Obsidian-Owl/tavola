# Brief: mutation score trial

> **Summary**
> - **What:** nothing measures how well the tests of `@tavola/core` catch faults. Line coverage shows only which code runs.
> - **Who:** the project lead, who sets a mutation score threshold from real numbers and approves this brief, and each session that adds core code.
> - **Decision:** Small lane, with an appetite of 200 changed lines of code and config. A non-blocking mutation command and CI job merge, with a report of the first scores.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [engineering §5](../../docs/architecture/engineering.md#5-tests), [pins §12.1](../../docs/architecture/pins.md#121-coverage-and-mutation-score).

## 1. Problem

ENG-10 plans a Stryker job that reports the mutation score of the changed core files in each pull request. No slice builds it yet. SL-09 merged about 1,400 lines of parser code on 27 December 2026. Nobody knows how many faults its tests would miss. The project lead wants a measure of test effectiveness, not of test size, before they set a threshold.

A spike on 27 December 2026 ran Stryker 10.2.0 with Vitest 5.1.2 on `packages/core/src/parse/`. It made 1,393 mutants. The unit tests alone scored 39.9% in 2 minutes 44 seconds on 4 CPUs. Most proof of the parser sits in the conformance cases and the layer 3 scenario tests, so that score understates the suite. The whole suite, with the conformance cases and the core parser scenario tests, scored 78.8% in 21 minutes. The ENG-10 target for M2 is 80%.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-57, a new row in [M1](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite) ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): three scenarios and no change to the CALM model |
| Appetite | 200 changed lines of code and config: a guide, not a gate |
| Forecast | 190 code and config, 210 tests, 20 test data and 126 review fixes: 546 in total. Closest slice: SL-01, which added tool config, `mise` tasks and CI jobs ([slice size](../../docs/factory/sizing.md#2-forecast-steps)). |
| Risk class | high: `mise.toml`, `.github/workflows/ci.yml` and a Vitest config |

The slice has these parts:

- **Command.** `mise run test:mutation` runs Stryker on `packages/core/src/`. It scores one of two test sets and labels the score with its set. The unit set is the core unit tests, with coverage per test. The all set adds the conformance cases and the core parser scenario tests, through the Stryker command runner.
- **CI job.** A `mutation` job in `ci.yml` runs the unit set on the changed core files of a pull request. After the report, U53 moved it to the all set with a mutant cap. It writes the score to the job summary. `ci-ok` does not need it, as [engineering §6](../../docs/architecture/engineering.md#6-pull-request-gates) states.
- **Report.** `report.md` in this folder gives both scores for each file, the run times and the main kinds of survivor. It ends with a threshold proposal for the project lead.

## 3. Non-goals

- No threshold and no blocking gate. ENG-10 keeps its 80% and 85% targets until the project lead decides from the report.
- No Stryker TypeScript checker. TypeScript 7.0.2 has no JS API, so mutants that break types run as plain JS.
- No weekly full run in `nightly.yml`. SL-58 adds it.
- No mutation run on `@tavola/schemas`, `@tavola/assets` or the YAML code of SL-54. SL-58 adds them.
- No new tests to raise the score. The report lists the gaps, and later slices close them.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The four limit tests in `limits.test.ts` time out under Stryker | The first test run fails | Leave them out of both sets, and say so in the report |
| The all set runs every test for each mutant | A run of the all set took 21 minutes on 4 CPUs | The all set runs only by hand. CI runs the unit set on changed files within the 10 minute budget of [pins §9](../../docs/architecture/pins.md#9-time-budgets). |
| Equivalent mutants do not change behaviour | 100% is not reachable, and a score misleads | The report samples the survivors and counts the equivalent ones |
| A scenario test of Stryker itself is slow | The factory tests take longer | The scenario tests mutate one small core file, not the whole parser |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Small lane, on 27 December 2026. Next: `/speckit-specify`.
