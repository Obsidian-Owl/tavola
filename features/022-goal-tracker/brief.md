# Brief: goal tracker and parser case targets

> **Summary**
> - **What:** no single page shows how Tavola stands against the promises of its requirements, and no slice owns the growth to 400 parser cases.
> - **Who:** the project lead, who reads progress and approves this brief, and each session that merges a result or a case.
> - **Decision:** Small lane, with an appetite of 300 changed lines of code and config. A generated goal tracker page merges, with a target and an owner for each area of parser cases.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [traceability](../../docs/architecture/traceability.md#1-features), [pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1).

## 1. Problem

The [requirements](../../docs/requirements.md#key-features) are the baseline, and [pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1) gives a target for each promise. The results sit in separate feature reports, so a slip is easy to miss. The project lead asked on 27 December 2026 how progress against the goal is measured as the work goes on.

The [M1 exit](../../docs/architecture/roadmap.md#21-milestone-exit-criteria) needs 400 parser cases. On `main` at e95ae92, `conformance/cases/` holds 49, all `syn`. SL-11 adds 26 `pkg` cases. Of the remaining M1 slices, only SL-59 adds parser cases. Three more gaps came to light:

- The 49 cases cite `R-SYN-001` to `R-SYN-009`, but no spec file defines an `R-SYN` id. So the requirement coverage run of [implementation §4.2](../../docs/architecture/implementation.md#42-cases-and-the-suite) has nothing to check.
- No slice owns `tools/spec-extract`, which the M0 exit of 150 specification examples needs.
- No M1 slice runs the parser cases in Chromium, which the M1 exit needs.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-61, a new row in [M1](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite) ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): three scenarios and no change to the CALM model |
| Appetite | 300 changed lines of code and config: a guide, not a gate |
| Forecast | 300 code and config, 310 tests, 60 test data and 200 review fixes: 870 in total. Closest slice: SL-57, a factory command with a `mise` task ([slice size](../../docs/factory/sizing.md#2-forecast-steps)). |
| Risk class | high: `tools/factory/` and `mise.toml` |

The slice has three parts. Each fact keeps one home, and the page links targets rather than copying them.

- **Results log.** A new log in `docs/architecture/` holds one row for each measured result: the date, the measure, the value and a link to its report. A pull request that reports a result adds its row (U67). The slice seeds it from the reports on `main`, such as EXP-06 and EXP-08.
- **Goal tracker.** `mise run factory:goals` writes `docs/architecture/goal-tracker.md`. It has one row for each feature of the [traceability](../../docs/architecture/traceability.md#1-features) table, plus the "Presentation against HTML" row of pins §11 from PR 41. Each row links its target, and gives the latest result and its trend: better, worse, same or first. A promise with no result says "Not tested", with its experiment and milestone. `factory:check` fails when the page is stale, so each merge refreshes it.
- **Case targets.** A table gives each area of parser cases a target and an owning slice, with a sum of 400. The tracker counts the cases on `main` against each target. The draft split is base syntax 80, front matter and version 40, Tavola YAML 50, rich blocks 40, HTML and containers 30, assets 40, ids 40, limits 40 and encoding 40. The spec fixes the numbers.
- **Back-fill slice.** The project lead chose on 27 December 2026 to add SL-66, a new M1 row. It owns the cases of the done areas, the `R-SYN` ids and `tools/spec-extract`. This slice adds the row with Status Not ready, and names SL-66 as the owner in the case targets.

## 3. Non-goals

- No new conformance cases. The owning slices write them.
- No browser adapter. The case targets note that no slice owns the Chromium run of the M1 exit.
- No `tools/spec-extract` and no `R-SYN` ids. SL-66 owns them.
- No measures that only CI holds, such as coverage and the mutation score. A pull request logs them by hand, like any result.
- No dashboard outside the repository. The page is Markdown, read on GitHub.
- No change to the vision lines, layout blocks or EXP-22. PR 41 owns them, and the tracker links them.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The tracker parses the traceability table | A column change breaks the page | A scenario test pins the columns. The generator fails with the row and the column it cannot read. |
| Each result pull request must regenerate the page | A stale page fails `factory:check` | The error names the command that fixes it |
| "Scorecard" already means OpenSSF Scorecard in engineering §7 | Two meanings of one word | The glossary names it "goal tracker" |
| PRs 36, 40 and 41 edit the roadmap, register and glossary | Merge conflicts | Keep to the SL-61 rows. The second to merge resolves. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Small lane, on 27 December 2026. Next: `/speckit-specify`.
