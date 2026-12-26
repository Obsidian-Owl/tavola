# Tasks: spec risk class

> **Summary**
> - **What:** the ordered tasks: red tests, then the config and the docs, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before the config changes.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 1: red tests (test author)

- [X] T001 [S-001, S-002] Write `005/S-001 …` and `005/S-002 …`, one for each row of spec §2. S-001 copies the real factory config into a `Fixture`. On a branch it commits one file, then runs `run(["risk", "--base", "main"])` and checks the first line. It covers `spec.md` and `test-map.json` as high, and `brief.md` and `contracts/spec.md` as low. S-002 reads `.github/CODEOWNERS` for both lines, and expects no problem from `checkCodeowners` on `REPO_ROOT`. Files: `tools/factory/test/scenarios/spec-risk-class.test.ts`
- [X] T002 Write `test-map.json`: S-001 and S-002 in layer 3. Set the spec status to `current`. Run each test, and confirm that each fails on the missing glob or the missing line. Commit with the trailer `Factory-Step: red`. Files: `features/005-spec-risk-class/spec.md`, `features/005-spec-risk-class/test-map.json`

## Phase 2: code (implementer)

- [X] T003 [S-001, S-002] Add `features/*/spec.md` and `features/*/test-map.json` to the high globs. Run `mise run factory:codeowners`. Files: `tools/factory/factory.config.json`, `.github/CODEOWNERS`
- [X] T004 [P] Move both files to the High row of factory §10, and add U41 to the register, to factory §13 and to the glossary U range. Files: `docs/factory/README.md`, `docs/architecture/decision-register.md`, `docs/glossary.md`

## Phase 3: checks (verifier)

- [X] T005 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 150.
- [X] T006 Set SL-52 to Done. Files: `docs/architecture/delivery-roadmap.md`

## Phase 4: review round 1 fixes

- [X] T007 [S-001] Add a rename case to S-001 in a red commit. Then pass `--no-renames` to the diff of `changedFiles`, so `factory risk` sees the old path (R1-SEC-01, FR-005). Files: `tools/factory/test/scenarios/spec-risk-class.test.ts`, `tools/factory/src/git.ts`
- [X] T008 Report a feature folder, `spec.md` or `test-map.json` that a symbolic link leads to, with a unit test (R1-SEC-02, FR-006). Files: `tools/factory/src/features.ts`, `tools/factory/test/trace.test.ts`
