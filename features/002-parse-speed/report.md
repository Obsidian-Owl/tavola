# Report: parse speed (EXP-06)

> **Summary**
> - **What:** the EXP-06 results of two CI runs and one laptop run.
> - **Who:** the core lead, who sets the body byte limit (O16), and the project lead.
> - **Decision:** the core meets every time budget of the stand-in laptop. The body byte limit is 512 KiB, not 1 MiB.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [time budgets](../../docs/architecture/pins.md#9-time-budgets), [resource limits](../../docs/architecture/pins.md#10-resource-limits).

## 1. Runs

| Run | Runner | CPU | Node.js | Chromium | Harness commit | Date |
|---|---|---|---|---|---|---|
| CI 1 | GitHub Actions `ubuntu-24.04`, image 20261129.29.1 | Intel Xeon 6975P-C, 4 cores | 26.15.0 | 159.0.8154.6 | `5f40154` | 14 December 2026 |
| CI 2 | GitHub Actions `ubuntu-24.04`, image 20261129.29.1 | AMD EPYC 7763, 4 cores | 26.15.0 | 159.0.8154.6 | `57005a0` | 25 December 2026 |
| Laptop | MacBook Pro (Mac16,7) of 2024, 24 GB | Apple M4 Pro, 14 cores | 26.15.0 | None | `5f40154` | 26 December 2026 |

Each measure takes 5 warm-up rounds, then 30 samples (FR-002). Times are in milliseconds. The laptop ran only the Node.js parse, which the factor needs. Commit `57005a0` changes only where the sweep stops, not how it times.

## 2. Budgets

S-001. Each row is the slowest of the four file kinds: prose, tables, mixed and worst case. A laptop value is a CI value divided by the factor of its run (§4). Each row takes the slower run after that division (spec §5).

| Budget ([pins §9](../../docs/architecture/pins.md#9-time-budgets)) | Host | Slowest file | CI 1 | CI 2 | Laptop value | Budget | Verdict | Margin |
|---|---|---|---|---|---|---|---|---|
| Core parse, one 50 KiB file | Node.js | tables | 79.5 | 117.5 | 44.2 | 150 (median) | meets | 71% |
| Core parse, one 50 KiB file | Chromium | tables | 62.1 | 85.6 | 34.6 | 150 (median) | meets | 77% |
| LSP check after an edit, file up to 1 MiB | Node.js | mixed, 256 KiB | 4.7 | 5.1 | 2.6 | 100 (p95) | meets | 97% |
| Native binary, one check request | SEA | tables | 211.6 | 314.3 | 117.7 | 250 (p95) | meets | 53% |

The CI columns give the value that the budget uses: the median or the 95th percentile. The CI 2 values are 1.1 to 1.5 times the CI 1 values, because the runner CPU differs. So the raw CI 2 binary value of 314.3 is over its budget, but the calibrated value is not.

The binary keeps the smallest margin. Start-up takes about 90 ms of each CI 1 request: the prose request takes 118 ms at p95, and the prose parse 28 ms.

## 3. Body byte limit

S-002. The largest body that parses in less than 2 s in Chromium with a 4 times CPU throttle (FR-007), in steps of 256 KiB. Each median is divided by the factor of its run. The CI 2 sweep ran on to 4 s of CI time, so it shows where each kind passes 2 s.

| File kind | 256 KiB | 512 KiB | 768 KiB | 1 MiB | 1.25 MiB | Limit |
|---|---|---|---|---|---|---|
| Prose | 290 | 617 | 978 | 1,399 | 1,870 | at least 1.25 MiB |
| Tables | 675 | 1,364 | 2,162 | Not run | Not run | 512 KiB |
| Mixed | 498 | 1,107 | 1,726 | Not run | Not run | at least 768 KiB |
| Worst case | 535 | 1,180 | 1,898 | Not run | Not run | at least 768 KiB |

The CI 1 sweep stopped at 2 s of CI time. It reached 512 KiB for tables, mixed and the worst case, and 1 MiB for prose. At each step it ran, its calibrated median is within 10% of CI 2. For tables at 512 KiB it gives 1,462.

The limit uses the slowest kind, tables (spec §5). So the body byte limit is 512 KiB, half the 1 MiB that pins held. At 512 KiB, tables take 1,364 to 1,462, which is 27% to 32% under 2 s.

## 4. Calibration

S-003. Each factor is the CI median over the laptop median of the Node.js parse of the 50 KiB prose file (FR-008). The spread is how far the 95th percentile sits above the median. Each run gives the worse of two ratios: for its CI samples and for the laptop samples. The last column gives the same ratio for each file kind.

| Run | CPU | CI median | Laptop median | Factor | Spread | Ratio for prose, tables, mixed, worst case |
|---|---|---|---|---|---|---|
| CI 1 | Intel Xeon 6975P-C | 28.1 | 15.6 | 1.80 | 46% | 1.80, 1.81, 1.98, 1.92 |
| CI 2 | AMD EPYC 7763 | 42.5 | 15.6 | 2.72 | 17% | 2.72, 2.68, 2.85, 2.89 |

The ratios for the other kinds are within 10% of the factor, so one factor serves each kind of a run. GitHub gave each run a different CPU, so each CPU needs its own factor. Both factors stay provisional until O20 names the reference laptop.

## 5. Method notes

- The CDP throttle slows the page, but not a Worker. The sweep times the page ([research](research.md#1-decisions)).
- The harness uses Playwright 1.65.2, not 1.66.0, because of the minimum release age.
- The artefact store is out of reach of the agent session, so the workflow also prints each run in the job log.
- To run it again, follow the [quickstart](quickstart.md#1-run-on-a-ci-runner) on the branch `test/exp-06-parse-speed`.
