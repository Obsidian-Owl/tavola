# Tasks: heading ids and slugs

> **Summary**
> - **What:** the ordered tasks: docs, a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-github-probes). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: docs and setup (implementer, no product code)

- [X] T001 Record U72 and close O35. Correct format §7, grammar §5, fragment rule 2, the tree types note, the glossary row "Slug" and pins §6. Files: `docs/architecture/decision-register.md`, `docs/architecture/open-items.md`, `docs/architecture/format.md`, `docs/spec/tavola-grammar.md`, `docs/spec/fragment.md`, `docs/spec/tree-types.md`, `docs/glossary.md`, `docs/architecture/pins.md`, `docs/architecture/examples/quarterly-review.tavola.md`

## Phase 1: red tests (test author)

- [X] T003 [S-001 to S-003] Write the `syn-id-*` parser cases of plan §3, and correct `syn-html-comment-001`. Review round 2 adds `syn-id-slug-003` from probe 4. Files: `conformance/cases/syn/syn-id-*.json`, `conformance/cases/syn/syn-html-comment-001.json`
- [X] T004 [S-001 to S-003] Write `024/S-001 …` to `024/S-003 …`, one for each row of spec §1. Files: `tools/factory/test/scenarios/heading-ids.test.ts`, `tools/factory/test/scenarios/core-parse-commonmark.test.ts`
- [X] T005 Write `test-map.json`: S-001 to S-003 in layer 3. Set the spec status to `current`. Confirm that each test fails. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/024-heading-ids/spec.md`, `features/024-heading-ids/test-map.json`

## Phase 2: code (implementer)

- [X] T006 [S-001] Write `findExplicitId`, and pin its bounded reads with a spy. Files: `packages/core/src/ids/find-explicit-id.ts`, `packages/core/test/unit/find-explicit-id.test.ts`
- [X] T007 [S-002] Write `toSlugText`. Files: `packages/core/src/ids/to-slug-text.ts`
- [X] T008 [S-001 to S-003] Write `buildHeadingIds`, and call it from `parse`. Files: `packages/core/src/ids/build-heading-ids.ts`, `packages/core/src/parse/parse.ts`
- [X] T011 [S-003] Fix the quadratic comment trim of SL-55 that a hostile heading exposed. Files: `packages/core/src/parse/build-mapped-html.ts`, `packages/core/test/unit/build-mapped-html.test.ts`

## Phase 3: checks (verifier)

- [X] T009 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 250, and add the size log row. Run `mise run factory:goals` if the case counts change.
- [X] T010 Set SL-59 to Done. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`, `docs/architecture/goal-tracker.md`
