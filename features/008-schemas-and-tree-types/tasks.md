# Tasks: schemas and tree types

> **Summary**
> - **What:** the ordered tasks: a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [X] T001 [S-001, S-002, S-003] Pin ajv 8.20.0, esbuild 0.28.2 and json-schema-to-typescript 16.0.0 in the catalogue. Add `packages/schemas` to the workspace, and deny the esbuild install script in `allowBuilds`. Run `pnpm install`. Files: `pnpm-workspace.yaml`, `pnpm-lock.yaml`
- [X] T002 [S-002] Add the `@tavola/schemas` manifest: `private`, `type: module`, version `0.0.0`, the three development dependencies, no runtime dependency, and an `exports` entry for `./dist/index.js` with its types. Add its tsconfig, the scripts tsconfig with Node types, and both root references. Files: `packages/schemas/package.json`, `packages/schemas/tsconfig.json`, `packages/schemas/scripts/tsconfig.json`, `tsconfig.json`
- [X] T003 [S-001, S-003] Make the `run` line of `types` run `node packages/schemas/scripts/build-schemas.ts` before `tsc -b`. Make `knip` depend on `types`. Files: `mise.toml`
- [X] T004 [P] Ignore `packages/schemas/src/generated/` in Git, Biome and oxlint. Add the `packages/schemas` workspace to knip. Files: `.gitignore`, `biome.json`, `.oxlintrc.json`, `knip.json`
- [X] T005 [P] [S-001] Write the examples: one valid and one invalid file for each schema, except the theme, whose schema holds its valid example. The chart has a second valid example with an 80-character title of characters outside the Basic Multilingual Plane. Files: `schemas/examples/*/*.json`
- [X] T006 Run `mise run format`. Commit as `build(schemas): add the package manifest, pins, build task and examples`. The examples are test input, not product source, so they come before the red commit.

## Phase 1: red tests (test author)

- [X] T007 [S-001, S-002, S-003] Write `008/S-001 …`, `008/S-002 …` and `008/S-003 …`, one for each row of spec §2, as the plan's test strategy says. The coverage exclude of `factory:test` keeps the package builds that the child processes load out of the gates ([research](research.md#1-decisions)). Files: `tools/factory/test/scenarios/schemas-build.test.ts`
- [X] T008 Write `test-map.json`: S-001, S-002 and S-003 in layer 3. Set the spec status to `current`. Run each test, and confirm that each fails because the build script does not exist. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/008-schemas-and-tree-types/spec.md`, `features/008-schemas-and-tree-types/test-map.json`

## Phase 2: code (implementer)

- [X] T009 [S-001, S-002, S-003] Write the build script of plan §1. Files: `packages/schemas/scripts/build-schemas.ts`
- [X] T010 [S-001, S-002, S-003] Write `findSchemaMismatches` and the package entry, with the exports of plan §5. Run `mise run types` and the scenario tests. Files: `packages/schemas/src/find-schema-mismatches.ts`, `packages/schemas/src/index.ts`

## Phase 3: checks (verifier)

- [X] T011 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 450.
- [X] T012 Set SL-03 to Done, and SL-09 to Ready if all its needs are Done. Files: `docs/architecture/delivery-roadmap.md`
- [X] T013 Record the plan's doc edits: the json-schema-to-typescript pin, the glossary rows Schema and Schema mismatch, and U44. Files: `docs/architecture/pins.md`, `docs/glossary.md`, `docs/architecture/decision-register.md`
- [X] T014 Update the CALM `schemas` node and the `core-uses-schemas` link, the `@tavola/schemas` row of implementation §2 and the `schemas/` row of engineering §2 (review R1-ARC-01). Files: `calm/tavola.arch.json`, `docs/architecture/implementation.md`, `docs/architecture/engineering.md`
