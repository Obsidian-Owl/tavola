# Spec: agent output

> **Summary**
> - **What:** a harness has two agents write Tavola files with a prototype Agent Skill, then checks them against the EXP-01 criteria.
> - **Who:** the validator lead, who owns the Agent Skill and the repair loop, and the project lead, who reviews this spec.
> - **Decision:** approve the task set, the two agents, the checks and the rule that turns counts into a verdict.

**Status:** draft. **Read next:** [brief](brief.md#1-problem), [EXP-01](../../docs/architecture/experiments.md#1-product-experiments), [Agent Skill](../../docs/architecture/validator.md#7-agent-skill).

## 1. Journey

```mermaid
journey
  accTitle: Agent output experiment
  accDescr: The validator lead runs the harness on the project lead's Mac. Each agent writes files, the checker counts errors, and the repair loop runs. Then the lead reads a verdict for each criterion.
  title Agent output experiment
  section Write
    Run the harness on the Mac: 3: Validator lead
    Each agent writes a file for each task: 3: Agent
  section Check
    Count the errors before and after repair: 4: Validator lead
    Read a verdict for each criterion: 4: Validator lead
```

## 2. Scenarios

This slice is in the Experiment lane ([factory §2](../../docs/factory/README.md#2-lanes)). The report proves each scenario, so this spec stays draft.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The task set of FR-003 and the two agents of FR-004 | Each agent writes its files with the Skill and without the checker | The report gives the share of files with no error, per agent, against the 95% target of [pins §11](../../docs/architecture/pins.md#11-quality-targets-for-v1) | `report.md`: before repair |
| S-002 | The files of S-001 | The repair loop of FR-006 runs on each file | The report gives the share of valid files after the loop, per agent against the 99% target, and the rounds for each file | `report.md`: after repair |
| S-003 | The deck tasks, each with its intended slides | The checker compares each marker with the intent | The report gives the share of intended markers that are right, against the 95% target of EXP-01 | `report.md`: markers |
| S-004 | 200 `machineApplicable` fixes from FR-008 | The harness applies each fix and checks it | The report counts the wrong fixes. The target is zero. | `report.md`: fixes |
| S-005 | The files of S-001 | The checker classifies each error | The report counts each of the five [syntax traps](../../docs/architecture/validator.md#7-agent-skill), per agent | `report.md`: syntax traps |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The prototype checker MUST parse with the micromark prototype of the EXP-06 branch. It MUST check fences, ids, front matter, `chart`, `dataset` and the view markers, with the schemas in `docs/spec/schemas/`. It MUST use the rule ids of [rules](../../docs/spec/rules.md#rule-ids). |
| FR-002 | The prototype Skill MUST follow the layout of [validator §7](../../docs/architecture/validator.md#7-agent-skill) and stay within its [token budgets](../../docs/architecture/pins.md#10-resource-limits). Its examples MUST avoid each syntax trap. |
| FR-003 | The task set MUST hold 40 tasks: 20 reports and 20 decks. Each block of FR-001 MUST appear in 8 tasks or more. Each deck task MUST state its intended slides, layouts and markers. |
| FR-004 | The runner MUST drive Claude Code (`claude -p`) and Codex (`codex exec`), each signed in on the project lead's Mac. It MUST run each task 5 times per agent, so each agent writes 200 files. |
| FR-005 | Each run MUST start in a new empty folder with the Skill installed. For the first draft, the runner MUST withhold the checker script. |
| FR-006 | The repair loop MUST follow [validator §7](../../docs/architecture/validator.md#7-agent-skill): `--fix` first, then up to the [repair round limit](../../docs/architecture/pins.md#10-resource-limits). It MUST stop early when a round does not reduce the error count. |
| FR-007 | A file is valid when the checker reports no diagnostic of severity error. |
| FR-008 | A fix is wrong when, after the fix, its diagnostic stays, a new error appears, or any text outside its edits changes. Fixes MUST come from agent files first. Seeded faults in valid files MAY add the rest. The report MUST count the two sources apart. |
| FR-009 | Each rate MUST come with a 95% Wilson interval. The verdict is "meets" when the rate reaches the target, and the report flags each interval that holds the target. |
| FR-010 | The report MUST name each CLI version, each model id, the run dates and the commit of the harness. The runner MUST write each result when its run ends, and resume after a stop. |
| FR-011 | The merged change MUST add the report, set the EXP-01 traceability statuses and set the SL-05 roadmap row to Done. |

## 4. Non-goals

- Do not build `@tavola/core`, the CLI or the release Skill. The prototypes stay on the branch.
- Do not change a target or a limit in pins. A missed target gives a margin, and SL-08 decides.
- Do not judge prose quality or numbers in prose.
- Do not check Mermaid beyond the `mermaid` id header (SL-07, EXP-08).

## 5. Edge cases

- An agent writes no file, or more than one: the run counts as invalid, and the report counts these runs apart.
- An agent run hits a subscription rate limit: the runner waits and retries the same run. A retry does not count as a new run.
- A file holds an error outside the rules of FR-001: the checker misses it, and the report states that limit.
- Agent files give fewer than 200 fixes: seeded faults fill the gap (FR-008).

## 6. Open questions

None. The project lead chose Claude Code and Codex, on subscriptions through Remote Control, on 27 December 2026.

## 7. Read next

- The plan, `plan.md`, comes next: the design and the test strategy.
