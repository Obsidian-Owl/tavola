# Tasks: mutation score trial

> **Summary**
> - **What:** the ordered tasks of SL-57, with test tasks before code tasks.
> - **Who:** the test author and the implementer.
> - **Decision:** one red commit holds the scenario tests. The code commit adds the unit tests and the rest.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [test map](test-map.json).

Each task gives its id, its scenario ids and the files that it changes. Only these files change.

## Phase 1: red tests (test author)

- [X] T001 [S-001 to S-003] Write `016/S-001` to `016/S-003`, one for each row of spec §2. Files: `tools/factory/test/scenarios/mutation-score.test.ts`
- [X] T002 Write `test-map.json`, run each test, and confirm that each fails because the `test:mutation` task does not exist. Commit with the trailer `Factory-Step: red`. Files: `features/016-mutation-score-trial/test-map.json`

## Phase 2: code (implementer)

- [X] T003 Pin Stryker 10.2.0 and its Vitest runner in the catalogue and the root `package.json`. Override the `minimatch` and `qs` versions that dependency review flags. Update pins §7. Files: `pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`, `docs/architecture/pins.md`
- [X] T004 [S-001, S-002] Add the Stryker configs and the Vitest config of mutation runs. Keep the sandbox and the reports out of the other tools. Files: `stryker.config.json`, `stryker.all.config.json`, `vitest.mutation.config.ts`, `vitest.config.ts`, `.gitignore`, `biome.json`, `tools/doccheck/docs_check.py`
- [X] T005 [S-001 to S-003] Add `mutation.ts`, its unit tests and the `mutation` command of the factory CLI. Files: `tools/factory/src/mutation.ts`, `tools/factory/src/cli.ts`, `tools/factory/test/mutation.test.ts`
- [X] T006 [S-003] Add the `test:mutation` task and the `mutation` job. Files: `mise.toml`, `.github/workflows/ci.yml`

## Phase 3: proof and report

- [X] T007 Run both sets on the core. Write the report with the scores, the run times, the kinds of survivor and a threshold proposal. Files: `features/016-mutation-score-trial/report.md`
- [X] T008 Run `/speckit-factory-verify`. Add the size log row, the glossary change and the roadmap rows. Files: `docs/architecture/size-log.md`, `docs/glossary.md`, `docs/architecture/delivery-roadmap.md`
