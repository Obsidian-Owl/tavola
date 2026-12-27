# Tasks: plain tools and YAML

> **Summary**
> - **What:** the ordered tasks of EXP-02 and EXP-18: build the harness on its branch, run it, then write the report.
> - **Who:** the session that runs the experiment, and the project lead, who approves the app checks.
> - **Decision:** no red tests. The Experiment lane proves each scenario with a report section ([factory §2](../../docs/factory/README.md#2-lanes)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [quickstart](quickstart.md#1-run-in-the-cloud).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. This slice has no `test-map.json`: a map entry needs a test on `main`, and the harness never merges.

Phases 1 to 4 run on the branch `test/exp-02-18-plain-tools`. Phase 5 runs on the feature branch. Do not run `/speckit-implement`: its red step does not apply to this lane.

## Phase 1: harness base (experiment branch)

- [x] T001 Create the branch `test/exp-02-18-plain-tools` from `main`. Add exact pins of the [ledger](plan.md#4-complexity-ledger) tools. Keep the folder out of the workspace, with its own `pnpm-workspace.yaml` that copies the engineering §4 settings. Pin the full Python tree with hashes. Files: `bench/plain-tools/package.json`, `bench/plain-tools/pnpm-workspace.yaml`, `bench/plain-tools/pnpm-lock.yaml`, `bench/plain-tools/requirements.txt`, `bench/plain-tools/read-go/go.mod`, `bench/plain-tools/read-go/go.sum`
- [x] T002 [P] [S-001] [S-002] [S-004] Write the five sample files of FR-001, each with unique id probes. Files: `bench/plain-tools/samples/*.tavola.md`
- [x] T003 [P] [S-003] Write the ten slug headings of FR-004, and `slugs.ts`, which compares GitHub anchors with github-slugger. Files: `bench/plain-tools/samples/slugs.tavola.md`, `bench/plain-tools/slugs.ts`

## Phase 2: Markdown checks (experiment branch)

- [x] T004 [S-001] [S-004] Write `renderWithGitHub`, `renderWithMarkdownIt` and `renderWithMicromark` (FR-003, research row "GitHub"). Files: `bench/plain-tools/render.ts`
- [x] T005 [S-001] [S-004] Write `findVisibleComments`: load each page in Chromium and search the text and the accessibility tree for each probe (FR-002). Files: `bench/plain-tools/visible-text.ts`
- [x] T006 [P] [S-002] Format each sample with Prettier and mdformat. Compare the comment bytes, and list each other changed line (FR-005). Files: `bench/plain-tools/format.ts`

## Phase 3: YAML checks (experiment branch)

- [x] T007 [S-005] [S-006] Write `buildCases`: 200 seeded cases from the three schemas, with their expected values, and 20 non-canonical inputs (FR-006, FR-007). Files: `bench/plain-tools/cases.ts`
- [x] T008 [P] [S-005] Write the three readers. Each prints typed JSON (FR-008, research row "Typed JSON"). Files: `bench/plain-tools/read-js.ts`, `bench/plain-tools/read_py.py`, `bench/plain-tools/read-go/main.go`
- [x] T009 [P] [S-006] Write `renderCanonicalYaml` and the two-run check (FR-009). Files: `bench/plain-tools/canonical-writer.ts`
- [x] T010 [S-001] [S-002] [S-003] [S-004] [S-005] [S-006] Write `run.ts`. It runs each check, writes the result lines, and with `--report` prints the report (FR-010). Files: `bench/plain-tools/run.ts`, `bench/plain-tools/report.ts`

## Phase 4: runs (experiment branch)

- [x] T011 [S-001] [S-002] [S-003] [S-004] [S-005] [S-006] Run [quickstart §1](quickstart.md#1-run-in-the-cloud) and push the branch. Files: `bench/plain-tools/results-cloud.jsonl`
- [x] T012 [S-001] [S-002] [S-003] Run [quickstart §2](quickstart.md#2-run-on-the-project-leads-computer) with the project lead. Files: `bench/plain-tools/results-device.jsonl`

## Phase 5: report (feature branch)

- [x] T013 [S-001] [S-002] [S-003] [S-004] [S-005] [S-006] Write the report from both runs, with one section for each scenario. Name the harness commit. Files: `features/011-plain-tools-yaml/report.md`
- [x] T014 Run `tools/doccheck/run.sh`, `factory:check` and `factory:names -- --commits`. Files: none
- [x] T015 Set SL-06 to Done in the delivery roadmap (FR-011). Set SL-08 to Ready only if SL-05 and SL-07 are Done too. Add O35 to O38 for the proposed fixes, list them in the SL-08 row, and update the traceability status. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/open-items.md`, `docs/architecture/traceability.md`, `docs/glossary.md`, `docs/README.md`

## Order

T001 comes first. T002 and T003 run in parallel, then T004 to T009. T005 needs T004, and T010 needs T004 to T009. T011 needs T010. T012 can run once T002 exists. T013 needs T011 and T012.
