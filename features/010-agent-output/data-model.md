# Data model: agent output

> **Summary**
> - **What:** the shapes that the harness writes to `results.jsonl`, and that `report.md` reads.
> - **Who:** the session that writes the harness and the report.
> - **Decision:** one result line for each run. No interface contract, because nothing outside the branch reads these shapes.

**Status:** draft. **Read next:** [plan](plan.md#2-architecture), [research](research.md#1-decisions).

## 1. Entities

| Entity | Fields | Rules |
|---|---|---|
| Task | `id`, `kind` (`report` or `deck`), `prompt`, `blocks[]`, `intendedSlides[]` | 40 tasks, 20 of each kind. Each block of FR-001 is in 8 tasks or more (FR-003). |
| Intended slide | `heading`, `marker` (a view marker token or `layout NAME`), `scope` (`section` or `block`) | Deck tasks only. Each one is one marker check of S-003. |
| Run | `agent` (`claude` or `codex`), `cliVersion`, `model`, `taskId`, `attempt` (1 to 5), `sessionId`, `startedAt`, `retries` | One line in `results.jsonl`. The key is `agent`, `taskId` and `attempt`, so a restart skips finished runs (FR-010). |
| Draft | `files` (the count of files the agent wrote), `sha256`, `diagnostics[]`, `errorCount`, `traps[]` | A run with `files` other than 1 is invalid (spec §5) |
| Repair round | `round` (0 for `--fix`, then 1 to 3), `errorCount`, `diagnostics[]` | Stops early when `errorCount` does not fall (FR-006) |
| Fix check | `ruleId`, `source` (`agent` or `seeded`), `wrong`, `reason` | `reason` is `stays`, `new-error` or `text-changed` (FR-008) |
| Summary | `count`, `total`, `rate`, `low`, `high`, `target`, `verdict` (`meets` or `misses`) | `low` and `high` are the Wilson bounds (FR-009) |

## 2. Flow

```mermaid
flowchart LR
  accTitle: Flow of the harness data
  accDescr: Each task gives five runs for each agent. Each run gives a draft and its repair rounds, then a result line. The report reads all lines and writes a summary for each criterion.
  T["Task"] --> R["Run"]
  R --> D["Draft"]
  D --> F["Repair rounds"]
  F --> J["results.jsonl"]
  J --> S["Summaries in report.md"]
```
