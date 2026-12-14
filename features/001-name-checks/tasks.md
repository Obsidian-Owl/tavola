# Tasks: name checks

> **Summary**
> - **What:** the ordered tasks: red tests, then code, then checks.
> - **Who:** the test author, the implementer and the verifier.
> - **Decision:** each scenario has a red test before any code.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [contract](contracts/names-command.md#1-usage).

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase. Each test runs `node tools/factory/src/cli.ts` as a process in a fixture repository from `test/helpers.ts` (`Repo`), and asserts on its exit code and output ([contract §2](contracts/names-command.md#2-output)).

## Phase 1: red tests (test author)

- [X] T001 [P] [S-001, S-002, S-003, S-004, S-005, S-006] Write six tests, `001/S-001 …` to `001/S-006 …`, one for each row of spec §2. The fixtures copy the real glossary and names docs, and add a synonym row. Files: `tools/factory/test/scenarios/names-rules.test.ts`, `tools/factory/test/scenarios/names-fixture.ts`
- [X] T002 [P] [S-007] Write `001/S-007 …`: two commits after the base, then `names --commits --base`. Files: `tools/factory/test/scenarios/names-commits.test.ts`
- [X] T003 [P] [S-008] Write `001/S-008 …`: `names document` lists both symbols as `kind name file:line`. Files: `tools/factory/test/scenarios/names-find.test.ts`
- [X] T004 [P] [S-009, S-010] Write `001/S-009 …` and `001/S-010 …` with a baseline of five faults. Assert that S-009 names only the new fault. Files: `tools/factory/test/scenarios/names-ratchet.test.ts`
- [X] T005 [P] [S-011] Write `001/S-011 …`: oxlint with the repository `.oxlintrc.json` on the fixture fails with both rule names. Files: `tools/factory/test/scenarios/names-lint.test.ts`
- [X] T006 [P] [S-012] Write `001/S-012 …`: hook JSON on standard input, exit 2, the fault of the edited file only, and a run time of 2 seconds or less (FR-009). Files: `tools/factory/test/scenarios/names-hook.test.ts`
- [X] T007 [P] [S-013] Write `001/S-013 …`: a plan with a Names row for a word with no glossary row. Files: `tools/factory/test/scenarios/names-plan.test.ts`
- [X] T008 Write `test-map.json`: one layer 3 entry for each scenario, with the test file of [plan §3](plan.md#3-test-strategy). Set the spec status to `current`. Run `node --test 'tools/factory/test/scenarios/*.test.ts'`, and confirm that each test fails because the `names` command does not exist. Commit with the trailer `Factory-Step: red`. Files: `features/001-name-checks/spec.md`, `features/001-name-checks/test-map.json`

## Phase 2: code (implementer)

- [X] T009 [S-004] Add the glossary table "Synonyms not used in code" (U33), and the rows "Name check" and "Ratchet baseline" ([plan §5](plan.md#5-names)). Link the table from names §7. Files: `docs/glossary.md`, `docs/factory/names.md`
- [X] T010 [S-001 to S-013] Add `oxc-parser` to the devDependencies (U37). Add the config block `names` (data-model.md: `Config names.paths`, `names.exclude`, `names.schemaCases`, `names.externalKeys`). Add the scenario test glob to `testFiles`, and set layer 3 in `layerCommands` ([research](research.md#1-decisions)). Files: `tools/factory/package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tools/factory/factory.config.json`, `tools/factory/src/config.ts`, `tools/factory/test/helpers.ts`
- [X] T011 [S-002, S-003, S-004, S-013] Write `loadLexicon` and `splitWords`. Fill each field of data-model.md `Lexicon` from its doc table. Stop with the file and line when a table does not parse. Files: `tools/factory/src/lexicon.ts`, `tools/factory/test/lexicon.test.ts`
- [X] T012 [S-001 to S-006, S-008] Write `checkNames` and `findSymbols` with `oxc-parser`. Each fault is a data-model.md `NameProblem` (`file`, `line`, `rule`, `name`, `fix`). Check paths with `names.paths` and format keys with `names.schemaCases`. Files: `tools/factory/src/names.ts`, `tools/factory/test/names.test.ts`
- [X] T013 [S-007] Write `checkCommits`. Read the scopes from the CALM node ids, `factory`, `review`, `features` (U35) and the docs topic files. Skip merge and revert commits. Files: `tools/factory/src/commits.ts`, `tools/factory/test/commits.test.ts`
- [X] T014 [S-009, S-010] Write `checkRatchet` and the baseline write (data-model.md `RatchetBaseline`), with the states of [data model §4](data-model.md#4-ratchet-states). Files: `tools/factory/src/names.ts`
- [X] T015 [S-012, S-013] Write `checkPlanNames`. Add the command `names` with the modes of the [contract](contracts/names-command.md#1-usage). Files: `tools/factory/src/names.ts`, `tools/factory/src/cli.ts`
- [X] T016 [S-009] Run `names --write` and commit the baseline of the current faults. Files: `tools/factory/names-baseline.json`
- [X] T017 [S-011] Add `unicorn/filename-case` (`kebabCase`), `id-length` and `id-denylist` (names §4). Turn `id-length` and `id-denylist` off for `tools/factory/**` until SL-51. Files: `.oxlintrc.json`
- [X] T018 [S-007, S-009] Add the `mise` task `factory:names`. Add CI steps for `--ratchet` and `--commits --base "$BASE"` to the factory gates job. Files: `mise.toml`, `.github/workflows/ci.yml`
- [X] T019 [S-012] Add the `PostToolUse` hook on `Edit|MultiEdit|Write` that runs `names --hook`. Files: `.claude/settings.json`
- [X] T020 [S-013] Add the preset command `speckit.analyze.md` (prepend) that runs `factory:names --plan` and reports each fault as critical. Install it, so that `speckit:drift` passes. Files: `tools/speckit/tavola-preset/commands/speckit.analyze.md`, `tools/speckit/tavola-preset/preset.yml`, `.specify/presets/tavola-preset/commands/speckit.analyze.md`, `.specify/presets/tavola-preset/preset.yml`, `.specify/presets/tavola-preset/.composed/speckit.analyze.md`, `.claude/skills/speckit-analyze/SKILL.md`
- [X] T021 [S-001 to S-013] Set each SL-50 row of names §7 to "Active" (FR-012). Record U33 to U35 and U37. Files: `docs/factory/names.md`, `docs/factory/README.md`, `docs/architecture/decision-register.md`, `docs/architecture/pins.md`, `docs/architecture/delivery-roadmap.md`, `docs/README.md`

## Phase 3: checks (verifier)

- [X] T022 Run each command of the [quickstart](quickstart.md#1-run-the-checks).
- [X] T023 Run `/speckit-factory-verify`. Record the diff size against the appetite, with a reason for each line over it.

## Order and parallel work

The Phase 1 tasks T001 to T007 run in parallel, then T008. In Phase 2, T009 and T010 come first. T011 comes before T012 to T015. T013, T017, T019 and T020 can run beside T012. T016 runs after T014 and T015. T021 comes last.
