# Tasks: generated user docs

> **Summary**
> - **What:** the ordered tasks of SL-71, with test tasks before code tasks.
> - **Who:** the test author and the implementer.
> - **Decision:** one red commit holds the scenario tests. The code commit adds the unit tests, the command and the generated pages.

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [test map](test-map.json).

Each task gives its id, its scenario ids and the files that it changes. Only these files change.

## Phase 1: red tests (test author)

- [X] T001 [S-001 to S-005] Write `027/S-001` to `027/S-005`, one for each row of spec §2. Files: `tools/factory/test/scenarios/user-docs.test.ts`
- [X] T002 Write `test-map.json`, run each test, and confirm that each fails because the `user-docs` command does not exist. Commit with the trailer `Factory-Step: red`. Files: `features/027-generated-user-docs/test-map.json`

## Phase 2: code (implementer)

- [X] T003 [S-001 to S-003, S-005] Add `user-docs.ts` and its unit tests. Files: `tools/factory/src/user-docs.ts`, `tools/factory/test/user-docs.test.ts`
- [X] T004 [S-001 to S-005] Add the `user-docs` command, the stale page check of `check` and the `docs:user` task. Files: `tools/factory/src/cli.ts`, `mise.toml`
- [X] T005 Skip a fence inside another fence in the Mermaid step. Run `mise run docs:user` and doccheck. Files: `tools/doccheck/mermaid_check.js`, `docs/user/`

## Phase 3: records and proof

- [X] T006 Record U75, add the glossary row and raise the glossary budget to 6,700 words. Files: `docs/architecture/decision-register.md`, `docs/glossary.md`, `docs/STANDARD.md`, `tools/doccheck/docs_check.py`
- [X] T007 Run `/speckit-factory-verify`. Add the size log row, and set SL-71 to Done. Files: `docs/architecture/size-log.md`, `docs/architecture/delivery-roadmap.md`
