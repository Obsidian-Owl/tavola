# Tasks: dataset and chart blocks in the viewer

> **Summary**
> - **What:** the ordered tasks: a setup commit with the package shell and the fixtures, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [x] T001 Add the `@tavola/chart` package shell with its dependencies at exact pins, and its workspace and TypeScript references. Files: `packages/chart/package.json`, `packages/chart/tsconfig.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.json`, `packages/view/tsconfig.json`, `packages/view/scripts/tsconfig.json`, `packages/view/package.json`, `knip.json`, `REUSE.toml`
- [x] T002 Write the chart and dataset fixtures, and the helper that opens the built viewer with a fixture. Files: `packages/view/test/browser/fixtures/charts/*`, `packages/view/test/browser/support/*`, `tools/factory/test/scenarios/chart-fixture.ts`

## Phase 1: red tests (test author)

- [x] T003 [S-001] Write the CSV parser test. Files: `tools/factory/test/scenarios/dataset-csv.test.ts`
- [x] T004 [P] [S-002, S-003] Write the dataset table, sort, row limit and copy tests. Files: `packages/view/test/browser/dataset-table.spec.ts`
- [x] T005 [P] [S-004] Write the Scene frame CSP case for each chart type. Files: `conformance/browser/scene-frame.spec.ts`, `conformance/browser/support/host-page.ts`
- [x] T006 [P] [S-005, S-006, S-007] Write the compiler data, expression and profile tests. Files: `tools/factory/test/scenarios/chart-compiler.test.ts`
- [x] T007 [P] [S-008] Write the scene check test. Files: `tools/factory/test/scenarios/scene-check.test.ts`
- [x] T008 [P] [S-009, S-010] Write the accessibility and colour scheme tests. Files: `packages/view/test/browser/chart-draw.spec.ts`
- [x] T009 [P] [S-011, S-012] Write the load rule and failure display tests. Files: `packages/view/test/browser/chart-load.spec.ts`
- [x] T010 Write `test-map.json`. Set the spec status to `current`. Run each test, and confirm that each fails for want of the code. Commit with the trailer `Factory-Step: red`. Files: `features/033-chart-blocks/spec.md`, `features/033-chart-blocks/test-map.json`

## Phase 2: code (implementer)

- [x] T011 [S-001] Write `parseDatasetCsv`, with unit tests. Files: `packages/core/src/blocks/parse-dataset-csv.ts`, `packages/core/src/index.ts`, `packages/core/test/unit/*`, and `sideEffects` in `packages/core/package.json` and `packages/schemas/package.json`
- [x] T012 [S-005, S-006, S-007] Write the compiler, the profile check, the base style and the default theme object. Files: `packages/chart/src/*`
- [x] T013 [S-004, S-008] Write the frame bundle, `toScene` and the path context, with unit tests. Files: `packages/chart/src/frame/*`, `packages/chart/test/unit/*`, `packages/chart/test/tsconfig.json`
- [x] T014 [S-002, S-003] Write the dataset table and "Copy as CSV". Files: `packages/view/src/chart/build-dataset.ts`, `packages/view/src/doc/*`, `packages/view/src/doc/doc-view.css`
- [x] T015 [S-008 to S-012] Write the scene check, the SVG builder, the draw queue, the time limit, the redraw and the failure display. Files: `packages/view/src/chart/*`, `packages/view/src/doc/*`, `packages/view/package.json`, `packages/view/test/unit/*`, `packages/view/test/browser/chart-engine.spec.ts`, `packages/view/test/browser/viewer-safety.spec.ts`, `packages/view/test/browser/viewer-theme.spec.ts`, `features/031-theme-file/spec.md`, `packages/view/test/browser/fixtures/nodes.tavola.md.txt`
- [x] T016 [S-004, S-011] Bundle the frame entry into the viewer, add the boot hash to the CSP, and measure `chart.js`. Files: `packages/view/scripts/build-viewer.ts`, `packages/view/src/viewer/viewer.ts`, `packages/view/src/theme/compile-theme.ts`, `mise.toml`
- [x] T017 Record the versions in pins §5, the `chart.js` size in pins §8, and the CALM controls. Files: `docs/architecture/pins.md`, `docs/spec/scene-format.md`, `docs/architecture/components.md`, `docs/architecture/browser.md`, `docs/architecture/conflict-log.md`, `docs/architecture/implementation.md`, `docs/architecture/security.md`, `calm/tavola.arch.json`

## Phase 3: checks (verifier)

- [x] T018 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 1,500. Show the seven chart fixtures of the six chart types in light and dark.
- [x] T019 Set SL-23 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`, and the U82 roadmap budget in `docs/architecture/decision-register.md`, `docs/STANDARD.md`, `docs/glossary.md`, `docs/architecture/open-items.md` and `tools/doccheck/docs_check.py`
