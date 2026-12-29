# Tasks: the doc view draws the layout blocks

> **Summary**
> - **What:** the ordered tasks: format docs and cases, a setup commit with fixtures and axe-core, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: format docs, cases and setup (implementer, no product code)

- [x] T001 [S-001, S-002] Write R-LAY-207 and R-LAY-505 with their examples, the `trend` schema field, the viewer rules and U83. The glossary is at its word budget, so it gains only the U83 range. Files: `docs/spec/layout-blocks.md`, `docs/spec/schemas/kpi.schema.json`, `docs/architecture/decision-register.md`, `docs/glossary.md`
- [x] T002 Run `mise run spec:extract`, and commit the new `lay` cases. Files: `conformance/cases/lay/*`
- [x] T003 Add `@axe-core/playwright` and the layout fixtures. Files: `package.json`, `pnpm-lock.yaml`, `packages/view/test/browser/fixtures/layout-*`, `playwright.config.ts`, `mise.toml`. The timing project runs on its own, so red-first can run S-010 while the other browser tests fail.

## Phase 1: red tests (test author)

- [x] T004 [S-001, S-002] Write the format scenario test. Files: `tools/factory/test/scenarios/layout-view-format.test.ts`
- [x] T005 [P] [S-003 to S-009] Write the viewer layout tests. Files: `packages/view/test/browser/layout-blocks.spec.ts`
- [x] T006 [P] [S-010] Write the timing test. Files: `packages/view/test/browser/layout-speed.spec.ts`
- [x] T007 [P] [S-011] Write the axe-core test. Files: `packages/view/test/browser/layout-axe.spec.ts`
- [x] T008 Write `test-map.json`. Set the spec status to `current`. Confirm that each test fails for want of the code. Commit with the trailer `Factory-Step: red`.

## Phase 2: code (implementer)

- [x] T009 [S-001] Check `highlight` in the layout pass. Files: `packages/core/src/blocks/build-layout-blocks.ts`
- [x] T010 [S-003 to S-006, S-008, S-009] Write the grid, details and toc builders and their style sheet. Files: `packages/view/src/doc/build-layout.ts`, `packages/view/src/doc/build-block.ts`, `packages/view/src/doc/layout.css`, `packages/view/scripts/build-viewer.ts`
- [x] T011 [S-007] Write the kpi builder and `drawTrend`, with a unit test. Files: `packages/view/src/doc/build-layout.ts`, `packages/view/src/doc/draw-trend.ts`, `packages/view/test/unit/draw-trend.test.ts`
- [x] T012 Regenerate the user docs for layout blocks. Files: `docs/user/**`

## Phase 3: checks (verifier)

- [x] T013 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 950.
- [x] T014 Set SL-63 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
