# Tasks: a DTCG theme styles every page

> **Summary**
> - **What:** the ordered tasks: format docs, a setup commit with fixtures and font packages, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: format docs and setup (implementer, no product code)

- [x] T001 Write the FR-003 and FR-004 additions into the format: the token rows, contrast pairs and compiler rows, the schema groups, the pins §15 ranges and the `theme.contrast` trigger. Regenerate the user docs. Files: `docs/architecture/themes-and-pdf.md`, `docs/spec/schemas/theme.schema.json`, `docs/architecture/pins.md`, `docs/user/**`
- [x] T002 Add the four `@fontsource-variable` dev dependencies, the theme fixtures and the case builder. Commit as `chore(view): add the theme fixtures and font packages`. Files: `packages/view/package.json`, `pnpm-lock.yaml`, `packages/view/test/browser/fixtures/*`, `tools/factory/test/scenarios/theme-cases.ts`

## Phase 1: red tests (test author)

- [x] T003 [S-001 to S-004] Write the `val-theme-*` cases and their scenario test. Files: `conformance/cases/val/val-theme-*.json`, `tools/factory/test/scenarios/theme-rules.test.ts`
- [x] T004 [P] [S-005] Write the built-in theme and compiler test. Files: `tools/factory/test/scenarios/theme-compiler.test.ts`
- [x] T005 [P] [S-006 to S-012] Write the viewer theme tests. Files: `packages/view/test/browser/viewer-theme.spec.ts`
- [x] T006 Write `test-map.json`. Set the spec status to `current`. Confirm that each test fails for want of the code. Commit with the trailer `Factory-Step: red`. Files: `features/031-theme-file/spec.md`, `features/031-theme-file/test-map.json`

## Phase 2: code (implementer)

- [x] T007 [S-001 to S-003] Write `validateTheme`, with unit tests for contrast, aliases and colour spaces. Files: `packages/core/src/theme/*`, `packages/core/src/index.ts`, `packages/core/test/unit/theme-*.test.ts`
- [x] T008 [S-001 to S-004] Hook the theme rules into `validate`, and follow the theme name with `getThemeSource`. Files: `packages/core/src/validate/*`
- [x] T009 [S-005] Write `compileTheme` and the two built-in themes. Files: `packages/view/src/theme/*`, `packages/view/src/index.ts`
- [x] T010 [S-006 to S-012] Apply the theme in the viewer: the Worker check, the constructed sheet, the colour scheme switch, the title band, status roles, radius and the style sheet names. Files: `packages/view/src/viewer/*`, `packages/view/src/doc/*`
- [x] T011 [S-009] Inline the four fonts with their notices in the build. Files: `packages/view/scripts/build-viewer.ts`
- [x] T012 Record U80, the O32 close, engineering §4 step 2 and the CALM control. The glossary is at its word budget, so it gains no rows. Files: `docs/architecture/decision-register.md`, `docs/architecture/open-items.md`, `docs/architecture/engineering.md`, `docs/glossary.md`, `calm/tavola.arch.json`

## Phase 3: checks (verifier)

- [x] T013 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 1,410.
- [x] T014 Set SL-22 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
