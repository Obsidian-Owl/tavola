# Tasks: parser case back-fill tools and requirement ids

> **Summary**
> - **What:** the ordered tasks of SL-66, with test tasks before code tasks.
> - **Who:** the test author and the implementer.
> - **Decision:** one red commit holds the scenario tests. The code commits add the tools, then the requirement tables and the case ids.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [test map](test-map.json).

Each task gives its id, its scenario ids and the files that it changes. Only these files change.

## Phase 1: red tests (test author)

- [X] T001 [S-001 to S-003] Write `025/S-001` to `025/S-003`. Files: `tools/factory/test/scenarios/spec-extract.test.ts`
- [X] T002 [S-004, S-007] Write `025/S-004` and `025/S-007`. Files: `tools/factory/test/scenarios/requirement-coverage.test.ts`
- [X] T003 [S-005] Add `025/S-005` to the harness scenario file. Files: `tools/factory/test/scenarios/conformance-harness.test.ts`
- [X] T004 [S-006] Write `025/S-006`. Files: `tools/factory/test/scenarios/mutation-cases.test.ts`
- [X] T005 Write `test-map.json`, run each test, and confirm that each fails for the missing feature. Set the spec status to current. Commit with the trailer `Factory-Step: red`. Files: `features/025-parser-case-backfill/test-map.json`, `features/025-parser-case-backfill/spec.md`

## Phase 2: code (implementer)

- [X] T006 [S-001 to S-003] Add `tools/spec-extract` and the `spec:extract` task. Like `tools/conformance`, its scenario tests are its tests. Files: `tools/spec-extract/**`, `mise.toml`, `pnpm-workspace.yaml`, `tsconfig.json`, `knip.json`
- [X] T007 [S-004, S-005] Add the `parts` input, the `coverage` command and the `conformance:coverage` task. Files: `tools/conformance/src/case.ts`, `tools/conformance/src/coverage.ts`, `tools/conformance/src/cli.ts`, `mise.toml`
- [X] T008 [S-006] Add the `cases` set and the `tavola-source` condition. Files: `tools/factory/src/mutation.ts`, `tools/factory/src/cli.ts`, `stryker.cases.config.json`, `packages/assets/package.json`
- [X] T009 [S-007] Write the requirement tables, link them from format, update the conformance case format, move the 49 `syn` cases to the new ids, and write the gap list. Files: `docs/spec/tavola-grammar.md`, `docs/architecture/format.md`, `docs/architecture/security.md`, `docs/architecture/implementation.md`, `docs/architecture/decision-register.md`, `docs/spec/conformance.md`, `conformance/cases/syn/*.json`, `conformance/requirement-gaps.json`
- [X] T010 [S-007] Run `spec-extract --check` and the coverage run in the conformance CI job. Files: `.github/workflows/ci.yml`

## Phase 3: records and proof

- [X] T011 Add the glossary row for the gap list. Run the cases set and log the score in goal results. Run `mise run factory:goals`. Files: `docs/glossary.md`, `docs/architecture/goal-results.md`, `docs/architecture/goal-tracker.md`
- [X] T012 Run `/speckit-factory-verify`. Add the size log row, and set SL-66 to Done and SL-68 to SL-70 to Ready. Files: `docs/architecture/size-log.md`, `docs/architecture/delivery-roadmap.md`
