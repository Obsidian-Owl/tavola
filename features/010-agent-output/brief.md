# Brief: agent output

> **Summary**
> - **What:** no one has measured whether agents write valid Tavola with the Agent Skill, so the agent reliability target is untested.
> - **Who:** the validator lead, who owns the Agent Skill and the repair loop, and the project lead who approves this brief.
> - **Decision:** the Experiment lane. Four person-weeks, runs on the project lead's subscriptions, and no code merged to `main`. Slice SL-05.

**Status:** current. **Read next:** [EXP-01](../../docs/architecture/experiments.md#1-product-experiments), [quality targets](../../docs/architecture/pins.md#11-quality-targets-for-v1), [Agent Skill](../../docs/architecture/validator.md#7-agent-skill).

## 1. Problem

[Pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1) sets the agent reliability target: 95% of agent files valid before repair, and 99% after the repair loop. No Agent Skill, no validator and no agent run exist yet. Roadmap risk RK3 depends on EXP-01, and the [traceability](../../docs/architecture/traceability.md) rows for "Writing" wait on it. EXP-01 gates M0.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-05 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Experiment ([factory §2](../../docs/factory/README.md#2-lanes)). No CALM change. |
| Appetite | Four person-weeks, the EXP-01 effort. Model use comes from the project lead's subscriptions, not API keys. No code merges. The harness stays on branch `test/exp-01-agent-output` and has no line limit. |
| Risk class | Low for the report in `features/`. High for the record changes in `docs/architecture/`. |

The harness on the branch has four parts. They are one experiment, so this brief does not split them.

1. A prototype checker. It reuses the micromark parser of the [EXP-06 branch](../002-parse-speed/plan.md#1-approach). It checks fences, ids, front matter, `chart`, `dataset` and the four view markers against the schemas in `docs/spec/schemas/`. It reports the rule id of each [syntax trap](../../docs/architecture/validator.md#7-agent-skill), and it offers `machineApplicable` fixes.
2. A prototype Agent Skill: `SKILL.md`, the vocabulary card and the examples, within the [token budgets](../../docs/architecture/pins.md#10-resource-limits).
3. A task set and a runner. About 40 writing tasks, for reports and decks, each run 5 times per model. Each task states its intended slides, so a test can check marker placement without a judge. The runner drives two agents through their signed-in CLIs: Claude Code (`claude -p`) and Codex (`codex exec`). It runs on the project lead's Mac through Remote Control, so no token leaves that Mac. It runs the repair loop up to the repair round limit.
4. The report, `features/010-agent-output/report.md`. It gives each EXP-01 criterion with its count, its rate and a 95% confidence interval.

What merges to `main`: the report, the traceability statuses for EXP-01, and the SL-05 roadmap row.

## 3. Non-goals

- Do not build `@tavola/core`, the CLI or the release Skill. SL-09 and later slices build them, and the branch keeps the prototypes.
- Do not change a target or a limit in pins. A missed target gives a margin, and SL-08 decides.
- Do not judge prose quality or numbers in prose. v1 checks are deterministic ([validator](../../docs/architecture/validator.md#1-stages)).
- Do not test Mermaid diagrams beyond the `mermaid` id header. SL-07 runs EXP-08 on the Mermaid subset.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The prototype checker misses rules of the real validator | "Valid" means valid for the EXP-01 checks only | The report lists each rule that the checker runs. SL-09 can re-run the corpus. |
| Real agent output gives fewer than 200 `machineApplicable` fixes | The fix criterion has too small a sample | Seed known faults into valid files until 200 fixes exist. The report counts the two sources apart. |
| Subscription rate limits slow the runs | The runs take days, not hours | The runner resumes from its last finished file. A first pilot of 5 tasks sets the run time. |
| The Mac sleeps or goes offline during a run | A run stops part way | The runner writes each result as it ends, so a restart loses at most one file. |
| Model versions change during the run | Results mix two versions | The report names each model id and date. All runs of one model use one pinned id. |

Overlaps with the other slices in flight: SL-03 builds the schema package, but this slice reads the schema files directly. SL-06 (EXP-18) owns canonical YAML; this slice only counts the flow mapping trap. SL-07 owns the Mermaid subset. None of them blocks this slice. SL-08 uses the result.

## 5. Next step

The project lead approved the lane and the appetite on 27 December 2026. The spec sets the method of EXP-01.
