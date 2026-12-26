# Data model: parse speed

> **Summary**
> - **What:** the shapes that the harness writes to `results.json`, and that `report.md` reads.
> - **Who:** the session that writes the harness and the report.
> - **Decision:** one sample model for every measure. No interface contract, because nothing outside the branch reads these shapes.

**Status:** draft. **Read next:** [plan](plan.md#2-architecture), [research](research.md#1-decisions).

## 1. Entities

| Entity | Fields | Rules |
|---|---|---|
| Test file | `kind` (`prose`, `tables`, `mixed` or `worst-case`), `bytes`, `seed`, `sha256` | The seed and the kind give the same bytes on each run (FR-003) |
| Measure | `name` (`parse`, `edit`, `request` or `sweep`), `host` (`node`, `chromium` or `binary`), `throttle` (1 or 4) | One measure for each row of FR-004 to FR-007 |
| Samples | `measure`, `testFile`, `warmUp` (5), `milliseconds` (30 numbers) | The report reads only this list (FR-002) |
| Summary | `median`, `percentile95`, `budget`, `verdict` (`meets` or `misses`), `marginPercent` | `marginPercent` is (budget − value) ÷ budget × 100 |
| Run | `runner`, `cpu`, `node`, `chromium`, `harnessCommit`, `date`, `samples[]`, `bodyByteLimits` | FR-009. One run is one `results.json`. `bodyByteLimits` maps each file kind to its sweep limit, or `null` under 256 KiB. |
| Calibration | `ciMedian`, `laptopMedian`, `factor`, `laptopModel`, `spread` | One for each CI run. `factor` is `ciMedian` ÷ `laptopMedian` on the 50 KiB prose file (FR-008). |

## 2. Flow

```mermaid
flowchart LR
  accTitle: Flow of the harness data
  accDescr: Test files feed each measure. Each measure writes samples into one run. The report reads two CI runs and one laptop run, and writes summaries and the calibration factor.
  T["Test file"] --> M["Measure"]
  M --> S["Samples"]
  S --> R["Run: results.json"]
  R --> P["report.md: summaries, limit, calibration"]
```
