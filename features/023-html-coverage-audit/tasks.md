# Tasks: HTML coverage audit

> **Summary**
> - **What:** the ordered tasks of SL-64: draw and screen the pages, code them twice, then write the report and the records.
> - **Who:** the session that runs the audit, and the project lead who reviews the report.
> - **Decision:** no red tests. The Experiment lane proves each scenario with a report section ([factory §2](../../docs/factory/README.md#2-lanes)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#3-rules).

Each task gives its id, its scenario ids and the files that it changes. This slice has no `test-map.json`: a map entry needs a test on `main`, and the harness never merges. Phases 1 and 2 run on the harness branch `claude/sl-64-harness-v2`, in `bench/html-coverage/`. Phase 3 runs on the feature branch.

## Phase 1: sample (harness branch)

- [x] T001 [S-001] Write the gallery pool and its seeded draw (FR-001). Files: `gallery.ts`
- [x] T002 [S-001] Run the code search queries and save the pool (FR-002). Files: `search.ts`, `pool.json`
- [x] T003 [S-001] Screen the pool in seed order until 20 pages pass. Keep the source, hash and licence of each page (FR-003 to FR-005). Files: `screen.ts`, `candidates.json`, `judgements.json`, `pages/`

## Phase 2: codes (harness branch)

- [x] T004 [S-002] Commit the catalogue before any code (FR-006). Files: `catalogue.md`
- [x] T005 [S-002] Code the 30 pages (FR-007, FR-008). Files: `codes.json`
- [x] T006 [P] [S-003] Start a second session with the pages, the catalogue and the bin rule only. Files: `codes-2.json`
- [x] T007 [S-004] Write a Tavola file for each page in the bin "v1 now", up to 5, and parse it (FR-011). This run had 2. Files: `parse-check.ts`, `tavola/`
- [x] T008 [S-002] [S-003] Compute the bins, the intervals and the agreement (FR-009, FR-010). Files: `summary.ts`

## Phase 3: report and records (feature branch)

- [x] T009 [S-001] to [S-004] Write the report with the sections sample, coverage, agreement, parse check and limits. Name the harness commit. Files: `features/023-html-coverage-audit/report.md`
- [x] T010 [S-005] Add the goal results row and refresh the tracker (FR-012). Files: `docs/architecture/goal-results.md`, `docs/architecture/goal-tracker.md`
- [x] T011 Run `tools/doccheck/run.sh`, `factory:check` and `factory:names -- --commits`. Set SL-64 to Done. Files: `docs/architecture/delivery-roadmap.md`

## Order

T001, T002 and T004 come first. T003 needs T002. T005 and T006 need T003 and T004, and run in parallel. T007 needs T005. T008 needs T005 and T006. T009 needs T007 and T008.
