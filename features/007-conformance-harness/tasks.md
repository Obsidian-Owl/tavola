# Tasks: conformance harness

> **Summary**
> - **What:** the ordered tasks: a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any harness code. The setup commit before it holds no harness source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no harness code)

- [X] T001 [S-001] Add the private package `@tavola/conformance-tools`: `type: module`, the Node engines of the root, `@types/node` as a dev dependency. Add its tsconfig like `tools/factory`, the root reference, the workspace entry and the knip workspace. Run `pnpm install`. Files: `tools/conformance/package.json`, `tools/conformance/tsconfig.json`, `tsconfig.json`, `pnpm-workspace.yaml`, `knip.json`, `pnpm-lock.yaml`
- [X] T002 [S-001] Add the task `conformance`: `node tools/conformance/src/cli.ts run --adapter "node tools/conformance/src/node-adapter.ts"`. Add it to the `ci` task. Files: `mise.toml`
- [X] T003 [S-001] Add the job `conformance`, with the controls of the other jobs, and add it to the `needs` of `ci-ok`. Files: `.github/workflows/ci.yml`
- [X] T004 [P] Add `conformance/cases/.gitkeep`. Ignore `conformance/results/` in Git. Files: `conformance/cases/.gitkeep`, `.gitignore`
- [X] T005 Run `mise run format`, `mise run workflows:check` and `mise run calm:validate`. Commit as `build(conformance): add the package, task and CI job of the harness`.

## Phase 1: red tests (test author)

- [X] T006 [P] [S-001, S-002, S-003] Write the fixture adapter. Its first argument picks a behaviour: `pass` answers each case with the tree `{"type": "root", "mode": "tavola"}` and the diagnostics the case input names; `differ` drops a tree member, moves a column and adds a diagnostic; `exit`, `noise`, `bare`, `trailing`, `late`, `hang` and `linger` break the protocol after the handshake. Files: `tools/factory/test/scenarios/conformance-fixture.ts`
- [X] T007 [S-001, S-002, S-003] Write `007/S-001 …`, `007/S-002 …` and `007/S-003 …`, one for each row of spec §2. Each builds a suite in a temporary folder and runs `node tools/conformance/src/cli.ts run --suite <folder> --adapter "node <fixture> <behaviour>"` with `spawnSync`. S-001 reads the results file, then runs the Node adapter and checks its handshake line. S-002 checks exit 1 and each difference. S-003 checks exit 2, the cause in standard error and no results file, with `--timeout 500` for `hang` and `linger`. Each child gets an environment with no `NODE_V8_COVERAGE`. Files: `tools/factory/test/scenarios/conformance-harness.test.ts`
- [X] T008 Write `test-map.json`: S-001 to S-003 in layer 3. Set the spec status to `current`. Run the tests, and confirm that each fails because `tools/conformance/src/cli.ts` does not exist. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/007-conformance-harness/spec.md`, `features/007-conformance-harness/test-map.json`

## Phase 2: code (implementer)

- [X] T009 [S-001, S-003] Write `loadCases`: read each `*.json` under `cases/` in sorted order, check the members of conformance §2, check unique ids, and read each `path` input under `files/`. Files: `tools/conformance/src/case.ts`
- [X] T010 [P] [S-002] Write `matchCase`: the subset match of the tree and the full match of the diagnostics on four members, with one difference string for each mismatch. Files: `tools/conformance/src/match.ts`
- [X] T011 [P] [S-001, S-003] Write `startAdapter` and `sendRequest`: spawn the command with a shell, read lines with `readline`, check each response and its `id`, and stop on exit, a bad line or the time limit. Files: `tools/conformance/src/adapter.ts`
- [X] T012 [S-001, S-002, S-003] Write the `run` command: options, handshake checks of FR-005 and FR-009, the case loop, `writeResults` and the exit codes. Files: `tools/conformance/src/cli.ts`
- [X] T013 [P] [S-001] Write the Node adapter of FR-010. Files: `tools/conformance/src/node-adapter.ts`

## Phase 3: checks (verifier)

- [ ] T014 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 450. Cite the pull request run where `ci-ok` passes with the `conformance` job.
- [ ] T015 Set SL-02 to Done, and each slice whose needs are now all Done to Ready. Files: `docs/architecture/delivery-roadmap.md`
- [X] T016 Record U43 with the answers of the project lead. The plan commit added the glossary rows Node adapter and Results file. Files: `docs/architecture/decision-register.md`
