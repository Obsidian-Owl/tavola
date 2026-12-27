# Brief: estimation rubric

> **Summary**
> - **What:** briefs size only the code, so most slices land over their appetite. Add a forecast that sizes code, tests, test data and review fixes from the closest finished slice.
> - **Who:** the agents that write briefs and plans, and the project lead, who approves each brief and this one.
> - **Decision:** Small lane, with an appetite of 60 changed lines. Slice SL-56. The appetite limit counts code and config only (U52).

**Status:** current. **Read next:** [factory §2](../../docs/factory/README.md#2-lanes), [U36](../../docs/architecture/decision-register.md#owner-decisions-u).

## 1. Problem

The scope command called the appetite "a target for parsimony, not an estimate" (U36). Briefs still use it as one, and no step forecasts the whole diff. Nine merged slices show the cost.

| Slice | Appetite | Code and config | Tests | Test data | Total | Total ÷ appetite | Review growth |
|---|---|---|---|---|---|---|---|
| SL-50 (PR 12) | 1,200 | 1,138 | 666 | 0 | 1,804 | 1.5 | 15% |
| SL-51 (PR 16) | 400 | 417 | 694 | 0 | 1,111 | 2.8 | 76% |
| Harness guards (PR 17) | 350 | 192 | 491 | 0 | 683 | 2.0 | 49% |
| SL-01 (PR 20) | 300 | 152 | 155 | 0 | 307 | 1.0 | 9% |
| SL-52 (PR 21) | 150 | 23 | 94 | 0 | 117 | 0.8 | 139% |
| SL-53 (PR 22) | 300 | 27 | 304 | 0 | 331 | 1.1 | 26% |
| SL-02 (PR 24) | 450 | 583 | 370 | 0 | 953 | 2.1 | 20% |
| SL-03 (PR 26) | 450 | 222 | 325 | 184 | 731 | 1.6 | 23% |
| SL-16 (PR 27) | 900 | 572 | 383 | 25 | 980 | 1.1 | 39% |
| **All nine** | **4,500** | **3,326** | **3,482** | **209** | **7,017** | **1.6** | **31%** |

The counts use the U36 rule on each squash commit. Review growth compares the branch just before the first review with the merge. Three findings follow:

- **Code lands under the appetite.** Code and config total 0.74 of the appetites. Briefs size the code well.
- **Tests are half the diff.** No brief forecasts them. Their ratio to code runs from 0.6 to 11 across slices.
- **Review adds about 30%,** weighted by lines. Tests take 76% of that growth, by the same measure. Reviewers ask for missing cases.

Only two slices had test data so far. Parser slices with many conformance cases will have much more.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-56, a new factory row in the [M0 table](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01). It owns `docs/factory/` and `tools/speckit/`. |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): docs and templates only. It has no scenario tests. Review proves the rules, and the project lead approved this brief on that basis. |
| Appetite | 60 changed lines, approved before U52. Under U52 it would be the forecast of code and config, 45. |
| Forecast | Code and config 45, tests 0, test data 0, review fixes 14: about 59. The closest slice is SL-52. |
| Risk class | high: `docs/factory/` and the decision register |

The slice has three parts:

- **Rubric.** A new `docs/factory/sizing.md` says how to forecast. Split code and config, tests and test data. Start each from the closest finished slice, and its ratio of tests to code. Add 30% for review fixes. Factory §2 points to it, and keeps the over-twice rule of U36.
- **Brief and plan.** The brief template gains a Forecast row. The scope command fills it, and the plan command checks it against the spec.
- **Record.** Each slice's PR adds its forecast without review fixes and its size before review to a size log in `docs/architecture/`, which is low risk. The table starts with the nine slices above, at their sizes before review. Owner decision U52 records the rubric.

## 3. What the limit counts

The project lead chose option A on 27 December 2026. They prefer to judge tests by how well they work, not by size.

- **A. Code and config only (chosen).** Tests and test data are forecast and reported, not limited. The limit then measures what parsimony is about.
- **B. Code, config and tests.** Test data alone leaves the limit. Over-twice escalations stay common.
- **C. No change.** The forecast is added, and the limit still counts tests.

## 4. Non-goals

- No tool that counts the classes. The rubric gives the path rules, and a later slice may add `factory:size`.
- No measure of test quality, such as mutation testing. The project lead decides that in a separate brief.
- No change to the over-twice rule of U36, or to slices in flight.

## 5. Risks

| Risk | Effect | Response |
|---|---|---|
| Nine slices are a small sample | The 30% allowance is wrong for large slices | Each merge adds a row. Review the allowance after ten more rows. |
| Other threads edit the roadmap and register | Merge conflicts in shared rows | Keep to the SL-56 and U52 rows, and merge main when another slice lands first |

## 6. Next step

The project lead approved the lane and the appetite on 27 December 2026. The [spec](spec.md#2-rules) is next.
