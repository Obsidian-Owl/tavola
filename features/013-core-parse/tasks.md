# Tasks: core parse

> **Summary**
> - **What:** the ordered tasks: a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [X] T001 [S-003, S-004] Pin micromark 4.0.3 and `micromark-extension-gfm` 3.0.0 as runtime dependencies of `@tavola/core`. Pin `mdast-util-from-markdown` 2.1.0, `mdast-util-gfm` 3.1.0 and `commonmark-spec` 0.31.2 as development dependencies, with `@tavola/schemas` as a workspace development dependency. Run `pnpm install`. Files: `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `packages/core/package.json`, `packages/core/tsconfig.json`, `knip.json`, `tools/factory/package.json`
- [X] T002 [P] [S-001 to S-005, S-007] Write the parser cases in `conformance/cases/syn/`, with `classes: ["parser"]` and only Parse stage diagnostics. Regions and version: 8 cases. Mode: 3. Base syntax: 6, with multibyte text and CRLF. Footnotes and alerts: 3. Encoding: 1. S-005 writes the limit cases at run time. Files: `conformance/cases/syn/*.json`
- [X] T005 Add the pins §7.1 rows of the three development dependencies. Run `mise run format`. Commit as `build(core): add the parser pins, the parser cases and the I/O ban`. The red-first worktree links only the root `node_modules`, so the test-only packages sit in the root manifest. Files: `docs/architecture/pins.md`, `package.json`

## Phase 1: red tests (test author)

- [X] T006 [S-001, S-002, S-004, S-005, S-007] Write `013/S-001 …`, `013/S-002 …`, `013/S-004 …`, `013/S-005 …` and `013/S-007 …` as the plan's test strategy says. Files: `tools/factory/test/scenarios/core-parse.test.ts`
- [X] T007 [P] [S-003] Write `013/S-003 …`: the base syntax cases, and the differential test on the 652 CommonMark examples. Files: `tools/factory/test/scenarios/core-parse-commonmark.test.ts`
- [X] T008 [P] [S-006] Write `013/S-006 …`: lint on a fixture copy of `packages/core/src/`, and a fixture test that opens a socket. Files: `tools/factory/test/scenarios/core-parse-guards.test.ts`
- [X] T009 Write `test-map.json`: S-001 to S-007 in layer 3. Set the spec status to `current`. Run each test, and confirm that each fails because `parse` does not exist. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/013-core-parse/spec.md`, `features/013-core-parse/test-map.json`

## Phase 2: code (implementer)

- [X] T010 [S-005] Write the UTF-8 decode with U+FFFD and the byte map, with unit tests. Files: `packages/core/src/parse/decode-utf8.ts`, `packages/core/src/parse/byte-map.ts`, `packages/core/src/parse/report.ts`, `packages/core/test/unit/decode-utf8.test.ts`
- [X] T011 [S-001, S-002, S-005] Write the region split, the limits, the version line and the mode, with unit tests. Files: `packages/core/src/parse/split-regions.ts`, `packages/core/src/parse/read-version.ts`, `packages/core/test/unit/split-regions.test.ts`
- [X] T012 [S-003, S-005] Write the event-to-tree builder for CommonMark, with the depth limits. Files: `packages/core/src/parse/build-tree.ts`, `packages/core/src/parse/prepare-lists.ts`, `packages/core/src/parse/tree-node.ts`, `packages/core/test/unit/limits.test.ts`, `packages/core/test/unit/list-pass.test.ts`
- [X] T013 [S-003, S-004] Write the GFM nodes and the alert pass. Files: `packages/core/src/parse/build-tree.ts`, `packages/core/src/parse/find-alerts.ts`, `packages/core/test/unit/find-alerts.test.ts`
- [X] T014 [S-001 to S-005] Write `parse` and the package entry, with the names of plan §5. Replace the placeholder test of SL-01. Files: `packages/core/src/parse/parse.ts`, `packages/core/src/index.ts`, `packages/core/test/unit/index.test.ts`, `packages/core/test/browser/load.spec.ts`
- [X] T015 [S-007] Make the Node adapter claim `parser` and answer each case with `parse`. The SL-02 test of the hello now expects `parser`. Files: `tools/conformance/src/node-adapter.ts`, `tools/conformance/tsconfig.json`, `tools/factory/test/scenarios/conformance-harness.test.ts`
- [X] T015a [P] [S-006] Add an oxlint override for `packages/core/src/**/*.ts`. It bans the imports `node:*`, `fs`, `path` and `child_process`. It bans the globals `fetch`, `XMLHttpRequest`, `WebSocket` and `EventSource`. It bans the HTML sink properties of `packages/view/src`. oxlint has no rule for `import()`, so a unit test bans it. Files: `.oxlintrc.json`, `packages/core/test/unit/no-dynamic-import.test.ts`
- [X] T015b [P] [S-006] Add the Vitest setup file that fails a socket, `fetch` or a child process in a core unit test. Files: `packages/core/test/unit/hermetic-setup.ts`, `packages/core/test/unit/hermetic.test.ts`, `vitest.config.ts`
- [X] T015c [S-006] Narrow the SL-16 sink lint test to the overrides of `packages/view/`. Files: `packages/view/test/unit/sink-lint.test.ts`

## Phase 3: checks (verifier)

- [ ] T016 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 1,200 and the accepted estimate of about 3,000.
- [ ] T017 Set SL-09 to Done, and SL-55 to Ready. Set SL-10 to Ready if SL-54 is Done. Files: `docs/architecture/delivery-roadmap.md`
