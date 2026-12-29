# Tasks: the validator and `tavola check`

> **Summary**
> - **What:** the ordered tasks: requirement rows and cases, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The cases commit comes before the red commit, because a red commit may hold only tests and the test map.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: requirements and cases (test author, no product code)

- [x] T001 Add the `R-VAL` requirement table to the rule registry, the conformance §1 example classes and the O49 note. Files: `docs/spec/rules.md`, `docs/spec/conformance.md`, `docs/architecture/open-items.md`
- [x] T002 [S-002, S-003] Write the Validator class cases in `conformance/cases/val/`. Each rule of FR-006 gets one case that reports it and one near miss. Each owned row of the one problem, one id table gets a case. Each case lists only `validator`. `val-valid-001`, `val-valid-002` and the `-002` cases are the near misses: a rule with no near miss of its own has its valid form in a valid case. Files: `conformance/cases/val/*.json`

## Phase 1: red tests (test author)

- [x] T003 [S-001 to S-004] Write `029/S-001 …` to `029/S-004 …`. S-002 and S-003 run the harness with `--classes validator` on the `val` area. Files: `tools/factory/test/scenarios/core-validate.test.ts`
- [x] T004 [P] [S-005 to S-008] Write `029/S-005 …` to `029/S-008 …`, with the SL-13 CLI fixture. S-007 makes a Git repository in a temporary folder. Files: `tools/factory/test/scenarios/cli-check.test.ts`
- [x] T005 [P] [S-009] Write `029/S-009 …`: build each slow input at run time. Files: `tools/factory/test/scenarios/cli-check-limits.test.ts`
- [x] T006 Write `test-map.json`. Set the spec status to `current`. Confirm that each test fails for want of `validate` and `check`. Commit with the trailer `Factory-Step: red`, then run `mise run factory:red-first`. Files: `features/029-validator-core/spec.md`, `features/029-validator-core/test-map.json`

## Phase 2: code (implementer)

- [x] T007 [S-004, S-007] Write the rule registry build into the schemas build. Files: `packages/schemas/scripts/build-schemas.ts`, `packages/schemas/src/index.ts`
- [x] T008 [S-001, S-003] Write the stage runner, the skip set and the location fill, with unit tests. Files: `packages/core/src/validate/validate.ts`, `packages/core/src/validate/locate.ts`, `context.ts`, `packages/core/src/index.ts`, `packages/core/test/`
- [x] T009 [S-002] Write the `syntax`, `meta` and `id` rules, with unit tests. Files: `packages/core/src/validate/syntax-rules.ts`, `meta-rules.ts`, `id-rules.ts`, `packages/core/test/`
- [x] T010 [S-003] Write the `schema` and `asset` rules, with unit tests. Files: `packages/core/src/validate/schema-rules.ts`, `asset-rules.ts`, `limit-rules.ts`, `packages/schemas/src/find-schema-mismatches.ts`, `packages/core/test/`
- [x] T011 [S-002, S-003] Let the Node adapter claim `validator`. Files: `tools/conformance/src/node-adapter.ts`
- [x] T012 [S-005 to S-009] Write `check`, `rules`, `explain`, the configuration, `--base`, the four writers and the `validate` op. Files: `packages/cli/src/*.ts`
- [x] T013 Record the CLI rows, the CALM control and decisions, and the glossary rows. Files: `docs/architecture/implementation.md`, `calm/tavola.arch.json`, `docs/glossary.md`

## Phase 3: checks (verifier)

- [x] T014 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 1,000.
- [x] T015 Set SL-27 to Done and SL-28, SL-74, SL-75 and SL-76 to Ready where their needs are done. Add the size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
