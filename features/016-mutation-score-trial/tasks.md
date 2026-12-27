# Tasks: mutation score trial

> **Summary**
> - **What:** the ordered tasks of SL-57, with test tasks before code tasks.
> - **Who:** the test author and the implementer.
> - **Decision:** one red commit holds the scenario tests, the unit tests and the test map. The code commit adds the rest.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [test map](test-map.json).

## 1. Red tests

| Id | Task | Scenario |
|---|---|---|
| T001 | Write `tools/factory/test/scenarios/mutation-score.test.ts` with one test for each scenario, named `016/S-001` to `016/S-003` | S-001, S-002, S-003 |
| T002 | Write `tools/factory/test/mutation.test.ts`: the table from a sample report, the score sum, and the file list from a base | FR-004, FR-005 |
| T003 | Write `test-map.json`, run each test, and commit them as red | All |

## 2. Code

| Id | Task | Scenario |
|---|---|---|
| T004 | Pin Stryker 10.2.0 and its Vitest runner in the catalogue and the root `package.json`. Update pins §7. | FR-008 |
| T005 | Add `vitest.mutation.config.ts`, `stryker.config.json` and `stryker.all.config.json`. Ignore `reports/` and `.stryker-tmp/`. | S-001, S-002 |
| T006 | Add `tools/factory/src/mutation.ts` and the `mutation` command of the factory CLI | S-001, S-002, S-003 |
| T007 | Add the `test:mutation` task to `mise.toml` and the `mutation` job to `ci.yml` | S-003 |

## 3. Proof and report

| Id | Task | Scenario |
|---|---|---|
| T008 | Run both sets on all of `packages/core/src/`. Write `report.md` with the scores, the run times, the kinds of survivor and a threshold proposal. | All |
| T009 | Run `/speckit-factory-verify`, add the size log row and set the SL-57 row to Done | All |
