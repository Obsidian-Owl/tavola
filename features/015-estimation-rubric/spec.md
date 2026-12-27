# Spec: estimation rubric

> **Summary**
> - **What:** the appetite counts code and config only. Each brief forecasts code, tests, test data and review fixes, and each slice logs its size before review.
> - **Who:** the agents that write briefs, plans and verify reports, and the project lead, who reviews this spec.
> - **Decision:** a new slice size page in `docs/factory/`, with a Forecast row in the brief template and owner decision U52.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [slice size](../../docs/factory/sizing.md#2-forecast-steps).

## 1. Journey

```mermaid
journey
  accTitle: A brief forecasts a slice
  accDescr: The scope agent picks the closest finished slice from the size log and forecasts each class. The plan checks the forecast. The verify step counts each class, and the pull request adds a log row.
  title A brief forecasts a slice
  section Brief
    Pick the closest slice from the log: 4: Agent
    Forecast code, tests, test data and review fixes: 4: Agent
    Approve the appetite: 5: Project lead
  section Merge
    Verify counts each class: 4: Agent
    The pull request adds a log row: 4: Agent
```

## 2. Rules

The slice changes docs, templates and agent commands only, so it has no scenario tests. The review panel and the project lead prove FR-001 to FR-007. `doccheck` proves the links and anchors. `speckit:drift` proves the copies in `.specify/extensions/factory` and `.specify/presets/tavola-preset`. Review checks the `.specify-dev`, `.composed` and `.claude/skills` copies.

| Id | Rule |
|---|---|
| FR-001 | [Factory §2](../../docs/factory/README.md#2-lanes) MUST say that the appetite counts code and config, not tests or test data. |
| FR-002 | `docs/factory/sizing.md` MUST give the path rules of each class and the forecast steps. The log MUST live in `docs/architecture/size-log.md`, for the reason in [slice size §3](../../docs/factory/sizing.md#3-size-log). |
| FR-003 | The log MUST hold the nine slices measured in the [brief](brief.md#1-problem). |
| FR-004 | The brief template MUST have a Forecast row, and the scope command MUST fill it from the closest finished slice. |
| FR-005 | The plan command and template MUST check the forecast against the spec. |
| FR-006 | The verify command and the `verifier` agent MUST count each class. The pull request command MUST add the slice's log row, because the `verifier` edits no file. |
| FR-007 | Owner decision U52 MUST record the rule, and the glossary MUST define Forecast. |

## 3. Non-goals

- No tool that counts the classes. A later slice may add `factory:size`.
- No measure of test quality, such as mutation testing.
- No change to the over-twice rule of U36, or to slices in flight.

## 4. Edge cases

- A test config file, such as `packages/view/test/tsconfig.json`, counts as a test, not test data. Only data formats count as test data.
- A slice in flight keeps the appetite of its approved brief. Its log row still splits each class.

## 5. Open questions

None.
