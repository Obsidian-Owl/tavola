# Tasks: HTML mapper and reserved containers

> **Summary**
> - **What:** the ordered tasks: a setup commit with the cases, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [X] T001 [S-001 to S-006] Write the parser cases in `conformance/cases/syn/`, with `classes: ["parser"]`. Breaks: 1. Pairs: 2. Unpaired and overlapping tags: 2. Comments and other raw HTML: 2. Containers: 2. Container edges: 3. Commit as `test(core): add the parser cases of the HTML mapper and containers`. Files: `conformance/cases/syn/syn-html-*.json`, `conformance/cases/syn/syn-container-*.json`

## Phase 1: red tests (test author)

- [X] T002 [S-001 to S-004] Write `017/S-001 …` to `017/S-004 …` as the plan's test strategy says. Files: `tools/factory/test/scenarios/html-mapper.test.ts`, `tools/factory/test/scenarios/parser-cases.ts`
- [X] T003 [P] [S-005 to S-007] Write `017/S-005 …` to `017/S-007 …`. S-007 builds its bodies at run time. Files: `tools/factory/test/scenarios/containers.test.ts`, `tools/factory/test/scenarios/parser-cases.ts`
- [X] T004 [P] Leave out of the SL-09 differential test each CommonMark example whose reference holds a mapped `html` node. Files: `tools/factory/test/scenarios/core-parse-commonmark.test.ts`
- [X] T005 Write `test-map.json`: S-001 to S-007 in layer 3. Set the spec status to `current`. Run each test, and confirm that each fails for want of the new nodes. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/017-html-mapper-containers/spec.md`, `features/017-html-mapper-containers/test-map.json`

## Phase 2: code (implementer)

- [X] T006 [S-005, S-006] Write the fence parser, with unit tests. Files: `packages/core/src/parse/parse-container-fence.ts`, `packages/core/test/unit/parse-container-fence.test.ts`
- [X] T007 [S-005 to S-007] Write the container construct and the `container` node in the builder, with the nesting cap. Files: `packages/core/src/parse/container-construct.ts`, `packages/core/src/parse/build-tree.ts`
- [X] T008 [S-001 to S-004] Write the mapper pass, with unit tests for the pair stack, and call it from `parse`. Files: `packages/core/src/parse/build-mapped-html.ts`, `packages/core/src/parse/parse.ts`, `packages/core/test/unit/build-mapped-html.test.ts`
- [X] T009 Record U54 and the U-range rows. Files: `docs/architecture/decision-register.md`, `docs/glossary.md`, `docs/architecture/open-items.md`, `docs/spec/tree-types.md`

## Phase 3: checks (verifier)

- [X] T010 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 650.
- [X] T011 Set SL-55 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
