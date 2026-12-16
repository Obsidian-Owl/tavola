# Report: parse speed (EXP-06)

> **Summary**
> - **What:** the EXP-06 results of one CI run. The second CI run and the laptop run are still to come (T013, T014).
> - **Who:** the core lead, who sets the body byte limit (O16), and the project lead.
> - **Decision:** none yet. CI run 1 meets every time budget and points to a body byte limit near 256 KiB, not 1 MiB.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [plan](plan.md#1-approach), [time budgets](../../docs/architecture/pins.md#9-time-budgets).

## 1. Runs

| Run | Runner | CPU | Node.js | Chromium | Harness commit | Date |
|---|---|---|---|---|---|---|
| CI 1 | GitHub Actions `ubuntu-24.04`, image 20261129.29.1 | Intel Xeon 6975P-C, 4 cores | 26.15.0 | 159.0.8154.6 | `5f40154` | 14 December 2026 |
| CI 2 | Not run yet (T014) | | | | | |
| Laptop | Not run yet (T013) | | | | | |

Each measure takes 5 warm-up rounds, then 30 samples (FR-002). Times are in milliseconds. Until the laptop run, the calibration factor is 1.

## 2. Budgets

S-001. Each row is the slowest of the four file kinds: prose, tables, mixed and worst case. Tables are the slowest kind in every row but the LSP row.

| Budget ([pins §9](../../docs/architecture/pins.md#9-time-budgets)) | Host | Slowest file | Median | p95 | Budget | Verdict | Margin |
|---|---|---|---|---|---|---|---|
| Core parse, one 50 KiB file | Node.js | tables | 79.5 | 109.6 | 150 (median) | meets | 47% |
| Core parse, one 50 KiB file | Chromium | tables | 62.1 | 83.5 | 150 (median) | meets | 59% |
| LSP check after an edit, file up to 1 MiB | Node.js | mixed, 256 KiB | 2.5 | 4.7 | 100 (p95) | meets | 95% |
| Native binary, one check request | SEA | tables | 206.4 | 211.6 | 250 (p95) | meets | 15% |

The binary has the smallest margin. Spawn and start-up take about 100 ms of each request: the prose request takes 113 ms, and the prose parse takes 28 ms.

## 3. Body byte limit

S-002. The largest body that parses in less than 2 s in Chromium with a 4 times CPU throttle (FR-007). Steps of 256 KiB.

| File kind | Median at 256 KiB | Median at 512 KiB | Limit |
|---|---|---|---|
| Prose | 499 | 1,061 | 768 KiB (1,722 at 768 KiB) |
| Tables | 1,232 | 2,628 | 256 KiB |
| Mixed | 915 | 2,031 | 256 KiB |
| Worst case | 976 | 2,165 | 256 KiB |

The time grows close to linearly with size. By that line, tables reach 2 s near 400 KiB, and the worst case near 470 KiB. The limit uses the slowest kind (spec §5). So the 256 KiB steps propose 256 KiB, a quarter of the 1 MiB that pins holds today.

## 4. Calibration

S-003. Waits for the laptop run (T013) and the second CI run (T014).

## 5. Method notes

- The CDP throttle slows the page, but not a Worker. The sweep times the page ([research](research.md#1-decisions)).
- The harness uses Playwright 1.65.2, not 1.66.0, because of the minimum release age.
- The artefact store is out of reach of the agent session, so the workflow also prints each run in the job log.
