# Tasks: Mermaid subset fit

> **Summary**
> - **What:** the ordered tasks of EXP-08: build the harness on its branch, run it, then write the report and the records.
> - **Who:** the session that runs the experiment, and the project lead who reviews the report.
> - **Decision:** no red tests. The Experiment lane proves each scenario with a report section ([factory §2](../../docs/factory/README.md#2-lanes)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [quickstart](quickstart.md#1-build-the-sample).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. This slice has no `test-map.json`: a map entry needs a test on `main`, and the harness never merges.

Phases 1 to 3 run on the branch `test/exp-08-mermaid-subset`. Phase 4 runs on the feature branch. Do not run `/speckit-implement`: its red step does not apply to this lane.

## Phase 1: harness base (experiment branch)

- [x] T001 Create the branch `test/exp-08-mermaid-subset` from `main`. Add a package with exact pins of `mermaid` 12.4.1, `@mermaid-js/layout-elk` 1.0.2, esbuild 0.28.2 and Playwright 1.66.0 ([plan §4](plan.md#4-complexity-ledger)). Keep it out of the workspace. Files: `bench/mermaid-subset/package.json`, `bench/mermaid-subset/pnpm-lock.yaml`, `bench/mermaid-subset/pnpm-workspace.yaml`
- [x] T002 [P] [S-001] Write `findSample`: the code search slices, one file for each repository, the seeded shuffle and the type check of FR-001. It writes `sample.json` with the fields of FR-002. Files: `bench/mermaid-subset/search.ts`, `bench/mermaid-subset/sample.json`
- [x] T003 [P] [S-001] Write `fetchDiagram`: fetch at the commit, take the block, check its SHA-256. Files: `bench/mermaid-subset/fetch.ts`
- [x] T004 [P] [S-001] Write `checkSubset(text, reading)` for both readings of FR-003, with one reason for each reject. Add known cases from the subset spec, and fail the run if one gives the wrong answer. Files: `bench/mermaid-subset/subset-check.ts`, `bench/mermaid-subset/subset-cases.ts`

## Phase 2: measures (experiment branch)

- [x] T005 [S-001] [S-003] Write the page: draw a diagram with the locked configuration, with dagre or ELK, and report a draw error (FR-004). Files: `bench/mermaid-subset/page/draw.ts`, `bench/mermaid-subset/page/index.html`
- [x] T006 [S-003] Write `countDefects` for the three defects of FR-006. Files: `bench/mermaid-subset/page/defects.ts`
- [x] T007 [S-004] Write `convertToScene` (FR-008), `checkScene` for the [scene check](../../docs/spec/scene-format.md#3-scene-check), and `findLoss` (FR-009). Files: `bench/mermaid-subset/page/convert.ts`, `bench/mermaid-subset/page/scene-check.ts`, `bench/mermaid-subset/page/loss.ts`
- [x] T008 [S-005] Write `measureConversion` with the throttle and samples of FR-011, and the two generated diagrams at the block limits. Measure the gzip size of the converter bundle (FR-010). Files: `bench/mermaid-subset/measure.ts`, `bench/mermaid-subset/limit-diagrams.ts`
- [x] T009 [P] [S-002] Add the header test file and the header check. Files: `bench/mermaid-subset/github/header.md`, `bench/mermaid-subset/header.ts`
- [x] T010 [S-001] [S-003] [S-004] [S-005] Write `run.ts`. It runs every part and writes one `results.json` with the fields of FR-012. With `--report`, it prints the report through `renderReport`. Files: `bench/mermaid-subset/run.ts`, `bench/mermaid-subset/report.ts`
- [x] T010a [S-006] Add the Worker part: the DOM shim, the Worker environment of the converter, and the page calls that check its scene (FR-014 to FR-016). Files: `bench/mermaid-subset/worker/shim.ts`, `bench/mermaid-subset/worker/env-worker.ts`, `bench/mermaid-subset/worker/entry.ts`, `bench/mermaid-subset/page/env-dom.ts`
- [x] T011 [S-001] [S-005] Add the workflow: on push to the branch, on `ubuntu-24.04`, with SHA-pinned actions and read-only permissions. It uploads `results.json`. Files: `.github/workflows/mermaid-subset.yml`

## Phase 3: runs (experiment branch)

- [x] T012 [S-001] to [S-005] Push the branch. Check that the job passes, and that the sample holds 250 diagrams of each type. Files: none
- [x] T013 [S-005] If a time is within 20% of 300 ms, run the job again (spec §5). Files: none

## Phase 4: report and records (feature branch)

- [x] T014 [S-001] to [S-006] Write the report with the sections fit, header, layout, loss, cost and Worker. Name the harness commit. Files: `features/012-mermaid-subset-fit/report.md`
- [x] T015 Close O17 with the layout and the cost limit. If a verdict fails, add U48 and change the records it names (FR-013). Files: `docs/architecture/open-items.md`, and if needed `docs/architecture/decision-register.md`, `docs/architecture/pins.md`, `docs/spec/engine-config.md`, `docs/architecture/browser.md`, `docs/architecture/conflict-log.md`, `docs/glossary.md`
- [x] T016 Run `tools/doccheck/run.sh`, `factory:check` and `factory:names -- --commits`. Check the changed lines against the appetite of 400. Files: none
- [x] T017 Set SL-07 to Done in the delivery roadmap. Set SL-08 to Ready only if SL-04, SL-05 and SL-06 are Done. Files: `docs/architecture/delivery-roadmap.md`

## Order

T001 comes first. T002 to T004 run in parallel, then T005 to T011. T006 and T007 need T005, and T008 needs T007. T010 needs T004 to T009. T012 needs T011. T014 needs T012.
