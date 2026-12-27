# Tasks: rich blocks and front matter fields

> **Summary**
> - **What:** the ordered tasks: docs, a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: docs and setup (implementer, no product code)

- [X] T001 Add U55 and the U range, O49, and the roadmap rows of SL-10 and SL-59. Record U64 and raise the roadmap word budget. Files: `docs/architecture/decision-register.md`, `docs/architecture/open-items.md`, `docs/glossary.md`, `docs/architecture/delivery-roadmap.md`, `docs/STANDARD.md`, `tools/doccheck/docs_check.py`, `docs/README.md`. After review, record `@tavola/schemas` as a core dependency and move the typing rule to the grammar: `calm/tavola.arch.json`, `docs/architecture/engineering.md`, `docs/architecture/pins.md`, `docs/spec/tavola-grammar.md`, `docs/spec/tree-types.md`
- [X] T002 [S-002, S-005] Move `@tavola/schemas` from a development to a runtime dependency of `@tavola/core`. Run `pnpm install`. Make the tasks that run core build the schema sources first. Files: `packages/core/package.json`, `pnpm-lock.yaml`, `mise.toml`

## Phase 1: red tests (test author)

- [X] T003 [S-001 to S-005] Write the parser cases of plan §3. Files: `conformance/cases/syn/syn-fields-*.json`, `conformance/cases/syn/syn-rich-*.json`
- [X] T004 [S-001 to S-006] Write `018/S-001 …` to `018/S-006 …`, one for each row of spec §2. Files: `tools/factory/test/scenarios/core-rich-blocks.test.ts`
- [X] T005 Write `test-map.json`: S-001 to S-006 in layer 3. Set the spec status to `current`. Confirm that each test fails. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/018-rich-blocks-fields/spec.md`, `features/018-rich-blocks-fields/test-map.json`

## Phase 2: code (implementer)

- [X] T006 [S-001, S-002] Generate `SCHEMA_DOCUMENTS` and export it. Files: `packages/schemas/scripts/build-schemas.ts`, `packages/schemas/src/index.ts`
- [X] T007 [S-001] Write `toTypedValue` and `buildFrontMatter`. Files: `packages/core/src/blocks/type-by-schema.ts`, `packages/core/src/blocks/build-front-matter.ts`
- [X] T008 [S-002 to S-006] Write `buildRichBlock`, the walk `buildRichBlocks` and the new rule, and call the pass from `parse`. Files: `packages/core/src/blocks/build-rich-block.ts`, `packages/core/src/blocks/build-rich-blocks.ts`, `packages/core/src/parse/report.ts`, `packages/core/src/parse/parse.ts`

## Phase 3: checks (verifier)

- [X] T009 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 550, and add the size log row.
- [X] T010 Set SL-10 to Done. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
