# Tasks: asset section with verified hashes

> **Summary**
> - **What:** the ordered tasks: a setup commit with the package and the cases, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product logic ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`. The unit tests import the new modules, so they come with the code.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product logic)

- [X] T001 Add the empty `@tavola/assets` package to the workspace, the build, knip and the unit test run. Files: `packages/assets/package.json`, `packages/assets/tsconfig.json`, `packages/assets/test/tsconfig.json`, `packages/assets/src/index.ts`, `pnpm-workspace.yaml`, `tsconfig.json`, `knip.json`, `mise.toml`, `pnpm-lock.yaml`
- [X] T002 [S-001 to S-006] Write the asset cases in `conformance/cases/pkg/`, with `classes: ["parser"]`. Valid: 4. Grammar: 10. Rules: 6. Mismatch: 2. Magic: 2. Limits: 3. Grammar 010 came with review round 1, and limit 003 with round 2. Files: `conformance/cases/pkg/pkg-asset-*.json`

## Phase 1: red tests (test author)

- [X] T003 [S-001 to S-008] Write `020/S-001 …` to `020/S-008 …` as the plan's test strategy says. Files: `tools/factory/test/scenarios/asset-section.test.ts`, `tools/factory/test/scenarios/parser-cases.ts`
- [X] T004 Write `test-map.json`. Set the spec status to `current`. Confirm that each test fails for want of the reader. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/020-asset-section/spec.md`, `features/020-asset-section/test-map.json`

## Phase 2: code (implementer)

- [X] T005 [P] Write the SHA-256, the base64 decoder and the magic bytes, with unit tests. Files: `packages/assets/src/hash-sha256.ts`, `from-base64.ts`, `has-magic-bytes.ts`, `packages/assets/test/unit/*.test.ts`
- [X] T006 [S-001 to S-006] Write the header line parser and the section reader. Files: `packages/assets/src/parse-header-line.ts`, `parse-asset-section.ts`, `index.ts`
- [X] T007 [S-001 to S-008] Call the reader from `parse`, and add `ParseResult.assetBytes`. Files: `packages/core/src/parse/parse.ts`, `report.ts`, `packages/core/package.json`, `packages/core/tsconfig.json`
- [X] T008 Record U65, the status `limit` and the Hashes row. Files: `docs/architecture/decision-register.md`, `docs/glossary.md`, `docs/spec/tree-types.md`, `docs/spec/assets-section.md`, `docs/architecture/implementation.md`, `docs/architecture/pins.md`, `calm/tavola.arch.json`, `.oxlintrc.json`, `docs/architecture/engineering.md`

## Phase 3: checks (verifier)

- [X] T009 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 450.
- [X] T010 Set SL-11 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
