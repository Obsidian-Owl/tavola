# Tasks: layout block rules

> **Summary**
> - **What:** the ordered tasks: docs and schema, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The red step waits for PRs 43 and 45 to merge.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#3-rules). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: docs and schema (implementer, no product code)

- [ ] T001 Merge `main` after PRs 43 and 45 merge. Files: none of this slice
- [ ] T002 [S-001 to S-006] Write `docs/spec/layout-blocks.md`: syntax, tree, fallback, limits, `R-LAY` rows, and an `example` fence beside each row. Files: `docs/spec/layout-blocks.md`, `docs/spec/README.md`
- [ ] T003 [S-004] Write the `kpi` schema and its examples. Files: `docs/spec/schemas/kpi.schema.json`, `schemas/examples/kpi/`
- [ ] T004 [P] Change each other home that plan §2 lists, and record U74. Files: as plan §2 lists

## Phase 1: red tests (test author)

- [ ] T005 [S-001 to S-006] Run `mise run spec:extract` to write the `lay` cases. Files: `conformance/cases/lay/`
- [ ] T006 [S-001 to S-007] Write `026/S-001 …` to `026/S-007 …`, one for each row of spec §2. Files: `tools/factory/test/scenarios/layout-blocks.test.ts`
- [ ] T007 Write `test-map.json`: S-001 to S-007 in layer 3. Set the spec status to `current`. Confirm that each test fails for the stated reason. Commit with the trailer `Factory-Step: red`, then run `mise run factory:red-first`. Files: `features/026-layout-blocks/spec.md`, `features/026-layout-blocks/test-map.json`

## Phase 2: code (implementer)

- [ ] T008 [S-004] Add `kpi` to the built-in names, with `kind` `mapping` and its schema. Files: `packages/core/src/blocks/build-rich-blocks.ts`, `packages/core/src/blocks/build-rich-block.ts`
- [ ] T009 [S-001 to S-003, S-006, S-007] Write `buildLayoutBlocks`: container status by FR-001 to FR-005. Files: `packages/core/src/blocks/build-layout-blocks.ts`, `packages/core/test/unit/build-layout-blocks.test.ts`
- [ ] T010 [S-005, S-007] Add the alert title of FR-007 and FR-008 to the pass, and call it from `parse`. Files: `packages/core/src/blocks/build-layout-blocks.ts`, `packages/core/src/parse/parse.ts`

## Phase 3: checks (verifier)

- [ ] T011 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 300, and add the size log row. Run `mise run factory:goals` if the case counts change.
- [ ] T012 Set SL-62 to Done. Set SL-63 to Ready if its other needs are Done. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`, `docs/architecture/goal-tracker.md`
