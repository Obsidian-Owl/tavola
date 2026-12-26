# Brief: spec risk class

> **Summary**
> - **What:** make a feature's `spec.md` and `test-map.json` high risk. Today they are low, so a change to them alone gets the Light charter and needs no code owner.
> - **Who:** the project lead, who approves each merge and this brief, and each later maintainer who reviews by CODEOWNERS.
> - **Decision:** Small lane, with an appetite of 150 changed lines. Slice SL-52.

**Status:** current. **Read next:** [factory §10](../../docs/factory/README.md#10-risk-classes-and-merge), [factory §5](../../docs/factory/README.md#5-proof-by-tests).

## 1. Problem

[Factory §10](../../docs/factory/README.md#10-risk-classes-and-merge) puts all of `features/` in the low class. No glob in `tools/factory/factory.config.json` matches a spec or a test map, so `risk.ts` returns low for both. Yet these two files decide what the factory proves. The test map tells the trace check which scenario each test proves. A change to a spec lets a later commit change that feature's scenario tests outside a red commit (`guard.ts`). So a pull request can drop a scenario and its test map row with no person, and every gate still passes. The thread that built PR #20 found this gap.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-52, a new factory row in the [M0 table](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01). It owns `tools/factory/` and `docs/factory/`. |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 2 scenarios. `tools/**` is outside the CALM model, so the model does not change. |
| Appetite | 150 changed lines, tests included |
| Risk class | high: `tools/factory/`, `.github/CODEOWNERS`, `docs/factory/` and the decision register |

The slice has two parts, one for each scenario:

- **Classify.** Add `features/*/spec.md` and `features/*/test-map.json` to the high globs. `mise run factory:risk` then says high for a diff of either file alone.
- **Code owners.** `mise run factory:codeowners` writes both globs into CODEOWNERS, and `factory:check` passes.

The §10 table moves these two files from Low to High, and owner decision U41 records the reason. The register, glossary and roadmap rows follow.

## 3. Cost to feature work

Every factory slice changes its own `spec.md`, so every slice pull request becomes high.

- **Feature and Small slices.** PRs #17 and #20 were high already, through `tools/factory/` and `packages/core/`. A slice that touches only medium paths, such as a later `packages/chart/`, moves from the Standard charter and Sonnet to the Audit charter and Opus.
- **Experiment and decision slices.** These touch only `features/` and `docs/`, as PR #19 did. They move from Light to Audit. They also lose the automatic merge of U16 once the `merge-steward` exists.
- **Today.** No automatic merge runs yet, and the project lead approves each merge (U25). So the change costs a larger panel run, not a slower merge.

## 4. Non-goals

- No change to the other files of a feature folder, such as `brief.md`, `plan.md` or `report.md`. They stay low.
- No content rule that reads git history to set the class. Paths alone set it (ENG-21).
- No change to the edit guard or the red-first check. The trace check gains one problem, a feature file that a symbolic link leads to (FR-006).
- No change to the ruleset or to code owner review, which stays off while one maintainer works alone (U25).

## 5. Risks

| Risk | Effect | Response |
|---|---|---|
| Experiment and decision slices pay for an Audit panel | Each docs-only slice costs an Opus run | Accept it in M0. Revisit in phase 2, when the `merge-steward` makes low risk matter. |
| Another thread adds a glob to the same config at the same time | A merge conflict in `factory.config.json` and CODEOWNERS | Regenerate CODEOWNERS after the merge, and rerun `factory:check` |

## 6. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
