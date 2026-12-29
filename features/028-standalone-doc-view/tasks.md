# Tasks: doc view in the standalone viewer

> **Summary**
> - **What:** the ordered tasks: a setup commit with the test project, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [spec](spec.md#2-scenarios). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [X] T001 Add the Playwright project `view` for `packages/view/test/browser`. Commit as `chore(view): add the view browser test project`. Files: `playwright.config.ts`, `conformance/browser/tsconfig.json`

## Phase 1: red tests (test author)

- [X] T002 Write the fixtures and a helper that opens the built viewer and sets a file on its picker. Files: `packages/view/test/browser/support/open-viewer.ts`, `packages/view/test/browser/fixtures/*`
- [X] T003 [S-001, S-002] Write `028/S-001 …` and `028/S-002 …`. Files: `packages/view/test/browser/viewer-open.spec.ts`
- [X] T004 [P] [S-003, S-004, S-007] Write the layout, contents and print tests. Files: `packages/view/test/browser/doc-layout.spec.ts`
- [X] T005 [P] [S-005, S-006, S-008] Write the node, sort and link tests. Files: `packages/view/test/browser/doc-nodes.spec.ts`
- [X] T006 [P] [S-009, S-010] Write the CSP, Trusted Types and slow file tests. Files: `packages/view/test/browser/viewer-safety.spec.ts`
- [X] T007 [P] [S-011] Write the LC17 and LC18 leak test with the net log of SL-16. Files: `conformance/browser/image-leak.spec.ts`
- [X] T008 [P] [S-012] Write the first screen, Worker count and budget test. Files: `packages/view/test/browser/viewer-speed.spec.ts`
- [X] T009 Write `test-map.json`. Set the spec status to `current`. Run each test, and confirm that each fails for want of the viewer. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/028-standalone-doc-view/spec.md`, `features/028-standalone-doc-view/test-map.json`

## Phase 2: code (implementer)

- [X] T010 [S-005, S-006, S-008] Write the builders, the link kinds, the sort and the image check, with unit tests. Files: `packages/view/src/doc/*`, `packages/view/test/unit/*`, `packages/assets/src/index.ts`
- [X] T011 [S-001 to S-004, S-007] Write the style sheet and `renderDocument`. Files: `packages/view/src/doc/*`, `packages/view/src/index.ts`
- [X] T012 [S-009, S-010, S-012] Write the viewer page, the parse Worker, the `createScriptURL` rule and the build script with its budgets. Files: `packages/view/src/viewer/*`, `packages/view/src/frames/trusted-types.ts`, `packages/view/scripts/build-viewer.ts`, `packages/view/package.json`, `packages/view/scripts/tsconfig.json`, `tsconfig.json`, `mise.toml`, `knip.json`
- [X] T016 [S-009, S-012] Fix the review findings, with tests that prove each fix. Files: `packages/view/src/**`, `packages/view/test/unit/read-image-size.test.ts`, `packages/view/test/browser/review-fixes.spec.ts`, `packages/view/test/browser/footnote-timing.spec.ts`, `playwright.config.ts`
- [X] T017 [S-012] Time the first screen in the page, as the median of three cold opens (issue 65). Files: `packages/view/test/browser/viewer-speed.spec.ts`, `packages/view/test/browser/support/first-screen.ts`
- [X] T013 Record U76, the O40, O43, O46, O59 and O62 rows, the pins §10 row and the CALM control. Files: `docs/architecture/decision-register.md`, `docs/architecture/open-items.md`, `docs/architecture/pins.md`, `docs/glossary.md`, `calm/tavola.arch.json`

## Phase 3: checks (verifier)

- [X] T014 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 1,250. Give the EXP-07 measures.
- [X] T015 Set SL-21 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
