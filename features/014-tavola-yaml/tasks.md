# Tasks: Tavola YAML

> **Summary**
> - **What:** the ordered tasks: a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [X] T012 Add the twelve glossary rows, U51, the U range and ENG-02 on the CALM `core` node, in the docs commit before setup. Files: `docs/glossary.md`, `docs/architecture/decision-register.md`, `calm/tavola.arch.json`
- [X] T001 [S-004] Pin `yaml` 2.9.1 in the catalogue. Add it and `@tavola/schemas` to `@tavola/core` as development dependencies. Add the schemas reference to the core tsconfig. Run `pnpm install`. Files: `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `packages/core/package.json`, `packages/core/tsconfig.json`
- [X] T002 Run `mise run format`. Commit as `build(core): add the yaml pin and the schemas dependency`.

## Phase 1: red tests (test author)

- [X] T003 [S-001 to S-006] Write `014/S-001 …` to `014/S-006 …`, one for each row of spec §2, as the plan's test strategy says. Files: `tools/factory/test/scenarios/tavola-yaml.test.ts`
- [X] T004 Write `test-map.json`: S-001 to S-006 in layer 3. Set the spec status to `current`. Run each test, and confirm that each fails because `parseTavolaYaml` does not exist. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/014-tavola-yaml/spec.md`, `features/014-tavola-yaml/test-map.json`

## Phase 2: code (implementer)

- [X] T005 [S-001 to S-006] Write the types, the position table and the diagnostics of plan §1. Files: `packages/core/src/yaml/types.ts`, `packages/core/src/yaml/parse-state.ts`, `packages/core/src/yaml/build-yaml-diagnostic.ts`
- [X] T006 [S-001, S-002] Write the scalar parsers. Files: `packages/core/src/yaml/parse-scalar.ts`, `packages/core/src/yaml/parse-block-scalar.ts`
- [X] T007 [S-003, S-004, S-005, S-006] Write the block parser, the flow parser with its JSON mode, and `toJsonValue`. Files: `packages/core/src/yaml/parse-tavola-yaml.ts`, `packages/core/src/yaml/parse-flow.ts`, `packages/core/src/yaml/to-json-value.ts`
- [X] T008 Export the names of plan §5 from the folder and the package. Run `mise run types` and the scenario tests. Update the export test of the package. Files: `packages/core/src/yaml/index.ts`, `packages/core/src/index.ts`, `packages/core/test/unit/index.test.ts`
- [X] T009 [P] Write the differential test of plan §3. Files: `packages/core/test/unit/yaml-differential.test.ts`
- [X] T013 Serve each module of the core build in the SL-01 browser test, because the entry now imports `yaml/index.js`. Files: `packages/core/test/browser/load.spec.ts`, `features/004-end-to-end-skeleton/spec.md`

## Phase 3: checks (verifier)

- [X] T010 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 1,300.
- [X] T011 Set SL-54 to Done. Files: `docs/architecture/delivery-roadmap.md`
