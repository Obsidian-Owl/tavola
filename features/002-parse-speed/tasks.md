# Tasks: parse speed

> **Summary**
> - **What:** the ordered tasks of EXP-06: build the harness on its branch, run it, then write the report and the records.
> - **Who:** the session that runs the experiment, and the project lead, who runs the laptop step.
> - **Decision:** no red tests. The Experiment lane proves each scenario with a report section ([factory §2](../../docs/factory/README.md#2-lanes)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [data model](data-model.md#1-entities), [quickstart](quickstart.md#1-run-on-a-ci-runner).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. This slice has no `test-map.json`: a map entry needs a test on `main`, and the harness never merges.

Phases 1 to 3 run on the branch `test/exp-06-parse-speed`. Phase 4 runs on the feature branch. Do not run `/speckit-implement`: its red step does not apply to this lane.

## Phase 1: harness base (experiment branch)

- [x] T001 Create the branch `test/exp-06-parse-speed` from `main`. Add a package with exact pins of micromark 4.0.3, micromark-extension-gfm 3.0.0, `yaml` 2.9.1, esbuild 0.28.2 and Playwright 1.65.2 ([plan §4](plan.md#4-complexity-ledger), [research](research.md#1-decisions)). Keep it out of the workspace. Files: `bench/parse-speed/package.json`, `bench/parse-speed/pnpm-lock.yaml`
- [x] T002 [P] [S-001] [S-002] Write `buildTestFile` and `writeTestFiles`. Kinds and sizes come from FR-003 and `data-model.md` Test file.`kind`, Test file.`bytes` and Test file.`seed`. Record Test file.`sha256`. The worst case follows the research row "Worst-case file". Files: `bench/parse-speed/test-files.ts`
- [x] T003 [P] [S-001] [S-002] Write the prototype `parse(bytes)`: split the front matter, parse the body with micromark and GFM, then parse each rich block body with `yaml` (FR-001). Files: `bench/parse-speed/parse.ts`
- [x] T004 [P] [S-001] [S-002] [S-003] Write the sample loop and the summary. It runs `data-model.md` Samples.`warmUp`, then fills Samples.`milliseconds`. It computes Summary.`median`, Summary.`percentile95` by nearest rank, Summary.`verdict` and Summary.`marginPercent` (FR-002). Files: `bench/parse-speed/samples.ts`

## Phase 2: measures (experiment branch)

- [x] T005 [P] [S-001] Write `measureParse` for Node.js on each 50 KiB file (FR-004). Files: `bench/parse-speed/measure-node.ts`
- [x] T006 [S-001] Write `measureEdit`: split the body into top-level blocks, change one line in the middle block and re-parse that block, on files up to 1 MiB (FR-005). Files: `bench/parse-speed/measure-node.ts`
- [x] T007 [P] [S-001] [S-002] Bundle `parse.ts` with esbuild for a page and a Worker. Write `measureParse` for headless Chromium, with the clock inside the Worker above 256 KiB. Set `data-model.md` Measure.`throttle` through `Emulation.setCPUThrottlingRate`. Files: `bench/parse-speed/measure-browser.ts`, `bench/parse-speed/page.html`, `bench/parse-speed/worker.ts`
- [x] T008 [S-002] Write `findBodyByteLimit`: the 256 KiB sweep at a 4 times throttle. It stops at the first median of 4 s or more of CI time (FR-007, research row "Size sweep"). Files: `bench/parse-speed/measure-browser.ts`
- [x] T009 [P] [S-001] Bundle a check entry with esbuild, and build it with `node --build-sea`. Write `measureRequest`: spawn, send one request on standard input, and read one JSON line, start-up included (FR-006). Files: `bench/parse-speed/binary.ts`, `bench/parse-speed/sea-config.json`, `bench/parse-speed/measure-binary.ts`
- [x] T010 [S-001] [S-002] [S-003] Write `run.ts`. It runs every measure, or one with `--only`, and writes one `results.json` with the fields of `data-model.md` Run (FR-009). With `--report`, it reads runs and prints the report through `renderReport` and `getCalibrationFactor`. Files: `bench/parse-speed/run.ts`, `bench/parse-speed/report.ts`
- [x] T011 [S-001] [S-003] Add the workflow: on push to the branch, on `ubuntu-24.04`, with SHA-pinned actions and read-only permissions. It runs `run.ts` and uploads `results-ci.json` in the artefact `results-ci-attempt-N`. Files: `.github/workflows/parse-speed.yml`

## Phase 3: runs (experiment branch)

- [x] T012 [S-001] [S-002] Push the branch. Check that the job passes and that each measure has 30 samples. Files: none
- [x] T013 [S-003] Ask the project lead to run [quickstart §2](quickstart.md#2-run-on-the-laptop) and send `results-laptop.json` and the laptop model. Files: none
- [x] T014 [S-001] [S-003] The next day, re-run the job for the second CI run (research row "Runner"). Files: none

## Phase 4: report and records (feature branch)

- [x] T015 [S-001] [S-002] [S-003] Write the report from the three runs, with the sections budgets, body byte limit and calibration ([quickstart §3](quickstart.md#3-write-the-report)). Name the harness commit. Files: `features/002-parse-speed/report.md`
- [x] T016 Set the body byte limit in pins §10 and the calibration factor in pins §9, marked provisional until O20 closes. Close O16 (FR-010). Files: `docs/architecture/pins.md`, `docs/architecture/open-items.md`
- [x] T017 Run `tools/doccheck/run.sh` and `mise run factory:check`. Check the changed lines against the appetite of 550. Files: none
- [x] T018 In the last pull request, set SL-04 to Done in the delivery roadmap. Set SL-08 to Ready only if SL-05, SL-06 and SL-07 are Done. Files: `docs/architecture/delivery-roadmap.md`

## Order

T001 comes first. T002 to T004 run in parallel, then T005 to T011. T006 needs T005, T008 needs T007, and T010 needs T005 to T009. T012 needs T011. T013 can run once T010 exists. T015 needs T012 to T014.
