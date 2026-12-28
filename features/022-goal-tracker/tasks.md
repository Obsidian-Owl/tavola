# Tasks: goal tracker and parser case targets

> **Summary**
> - **What:** the ordered tasks of SL-61, with test tasks before code tasks.
> - **Who:** the test author and the implementer.
> - **Decision:** one red commit holds the scenario tests. The code commit adds the unit tests, the command and the two docs files.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [test map](test-map.json).

Each task gives its id, its scenario ids and the files that it changes. Only these files change.

## Phase 1: red tests (test author)

- [X] T001 [S-001 to S-003] Write `022/S-001` to `022/S-003`, one for each row of spec §2. Files: `tools/factory/test/scenarios/goal-tracker.test.ts`
- [X] T002 Write `test-map.json`, run each test, and confirm that each fails because the `goals` command does not exist. Commit with the trailer `Factory-Step: red`. Files: `features/022-goal-tracker/test-map.json`

## Phase 2: code (implementer)

- [X] T003 [S-001, S-003] Add `goals.ts` and its unit tests. Files: `tools/factory/src/goals.ts`, `tools/factory/src/lexicon.ts`, `tools/factory/test/goals.test.ts`
- [X] T004 [S-001 to S-003] Add the `goals` command and the stale page check of `check`, and the `factory:goals` task. Files: `tools/factory/src/cli.ts`, `mise.toml`
- [X] T005 [S-001, S-003] Write goal results: seed §1 from the reports on `main`, and write the case targets of §2. Run `mise run factory:goals`. Files: `docs/architecture/goal-results.md`, `docs/architecture/goal-tracker.md`

## Phase 3: records and proof

- [X] T006 Record U67. Add the home row, the glossary rows, open item O53 and a link from the delivery roadmap. `docs/README.md` gets no row: it is at its budget of 10,000 characters. Files: `docs/architecture/decision-register.md`, `docs/STANDARD.md`, `docs/glossary.md`, `docs/architecture/open-items.md`, `docs/architecture/delivery-roadmap.md`
- [X] T007 Run `/speckit-factory-verify`. Add the size log row, and set SL-61 to Done and SL-66 to Ready. Files: `docs/architecture/size-log.md`, `docs/architecture/delivery-roadmap.md`
