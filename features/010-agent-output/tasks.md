# Tasks: agent output

> **Summary**
> - **What:** the ordered tasks of EXP-01: build the harness on its branch, run it on the Mac, then write the report and the records.
> - **Who:** the session that runs the experiment, and the project lead, who starts Remote Control on the Mac.
> - **Decision:** no red tests. The Experiment lane proves each scenario with a report section ([factory §2](../../docs/factory/README.md#2-lanes)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [data model](data-model.md#1-entities), [quickstart](quickstart.md#1-check-the-harness).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. This slice has no `test-map.json`: a map entry needs a test on `main`, and the harness never merges.

Phases 1 to 4 run on the branch `test/exp-01-agent-output`. Phase 5 runs on the feature branch. Do not run `/speckit-implement`: its red step does not apply to this lane.

## Phase 1: checker (experiment branch)

- [ ] T001 Create the branch `test/exp-01-agent-output` from `main`. Add a package with exact pins of micromark 4.0.3, micromark-extension-gfm 3.0.0, `yaml` 2.9.1, ajv 8.20.0 and esbuild 0.28.2 ([plan §4](plan.md#4-complexity-ledger)). Keep it out of the workspace. Files: `bench/agent-output/package.json`, `bench/agent-output/pnpm-lock.yaml`, `bench/agent-output/pnpm-workspace.yaml`
- [ ] T002 [S-001] [S-005] Copy the EXP-06 `parse.ts`, and extend it to return the front matter, each fence with its offsets, each heading and each marker block. Files: `bench/agent-output/parse.ts`
- [ ] T003 [S-001] [S-005] Write `checkFile(bytes)`: fences, ids, front matter, `chart`, `dataset` and view markers, with the schemas in `docs/spec/schemas/` (FR-001, FR-007). Each diagnostic has the fields of the [diagnostic object](../../docs/spec/diagnostic.md#fields). Files: `bench/agent-output/check.ts`
- [ ] T004 [S-004] Write `applyFixes` for each `machineApplicable` fix of `checkFile`, at most 10 passes. Files: `bench/agent-output/fixes.ts`
- [ ] T005 [S-005] Write `findTrap`: map each diagnostic, and each broken flow mapping, to one of the five syntax traps. Files: `bench/agent-output/traps.ts`
- [ ] T006 [S-003] Write `checkMarkers`: compare the marker blocks of a deck with the intended slides of its task (research row "Markers"). Files: `bench/agent-output/markers.ts`

## Phase 2: Skill and tasks (experiment branch)

- [ ] T007 [S-001] Write the prototype Skill: `SKILL.md`, the vocabulary card, the `chart`, `dataset`, `front-matter` and `deck` references, and one report and one deck example (FR-002). Files: `bench/agent-output/skill/tavola/`
- [ ] T008 [S-002] Bundle `check.ts` with esbuild as `scripts/tavola-check.mjs`, with `--format agent` and `--fix`. Files: `bench/agent-output/build-skill.ts`, `bench/agent-output/skill/tavola/scripts/tavola-check.mjs`
- [ ] T009 [S-001] [S-003] Write the 40 tasks of FR-003, with the fields of `data-model.md` Task. Files: `bench/agent-output/tasks/`
- [ ] T010 [S-001] [S-005] Write the self-check of [quickstart §1](quickstart.md#1-check-the-harness): one fixture for each syntax trap, the Skill examples and the task coverage of FR-003. Files: `bench/agent-output/self-check.ts`, `bench/agent-output/fixtures/`

## Phase 3: runner (experiment branch)

- [ ] T011 [S-001] [S-002] Write `runTask` and `repairFile` for both CLIs, with the flags of the research rows "Agents", "Tools", "Repair loop" and "Resume". Append one line for each run to `results.jsonl`, and skip finished runs (FR-010). Files: `bench/agent-output/run.ts`
- [ ] T012 [S-004] Write `seedFault` and the fix check of FR-008. Files: `bench/agent-output/seed-faults.ts`, `bench/agent-output/fixes.ts`
- [ ] T013 [S-001] [S-002] [S-003] [S-004] [S-005] Write `renderReport`: each rate with its Wilson interval and verdict (FR-009). Files: `bench/agent-output/report.ts`
- [ ] T014 Run the self-check in this container. Push the branch. Files: none

## Phase 4: runs on the Mac (experiment branch)

- [ ] T015 Ask the project lead to start Remote Control on the Mac, and check that both CLIs are signed in. Files: none
- [ ] T016 [S-001] Run the pilot of [quickstart §2](quickstart.md#2-run-on-the-mac), and measure the Skill main files against their budgets. Report the run time to the project lead. Files: none
- [ ] T017 [S-001] [S-002] [S-003] [S-005] Run the whole set. Copy `results.jsonl` to the project files. Files: none

## Phase 5: report and records (feature branch)

- [ ] T018 [S-004] Run the fix check, with seeded faults up to 200. Files: none
- [ ] T019 [S-001] [S-002] [S-003] [S-004] [S-005] Write the report with the sections before repair, after repair, markers, fixes and syntax traps. Name each CLI version, model id and the harness commit (FR-010). Files: `features/010-agent-output/report.md`
- [ ] T020 Set the EXP-01 statuses in traceability, and set SL-05 to Done in the delivery roadmap (FR-011). Set SL-08 to Ready only if SL-04, SL-06 and SL-07 are Done. Files: `docs/architecture/traceability.md`, `docs/architecture/delivery-roadmap.md`
- [ ] T021 Run `tools/doccheck/run.sh`, `factory:check` and `factory:names -- --commits`. Files: none

## Order

T001 comes first, then T002. T003 to T006 need T002. T007 to T010 can run beside them, and T008 needs T003. T011 needs T008 and T009. T012 needs T004. T014 needs T010 to T013. T015 to T017 run in order after T014. T018 to T021 run in order after T017.
