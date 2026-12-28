# Tasks: binary and serve protocol

> **Summary**
> - **What:** the ordered tasks: a setup commit with the package shell, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

- [X] T001 Add the package shell of `@tavola/cli`: its manifest with `@tavola/core` and esbuild (SL-19 adds the `tavola` bin), its `tsconfig.json`, and the workspace, `tsc -b` and knip entries. Commit as `chore(cli): add the @tavola/cli package shell`. Files: `packages/cli/package.json`, `packages/cli/tsconfig.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `tsconfig.json`, `knip.json`

## Phase 1: red tests (test author)

- [X] T002 [S-001 to S-005] Write `021/S-001 …` to `021/S-005 …` as the plan's test strategy says. A shared helper spawns the CLI, or `TAVOLA_BIN`, and pairs requests with responses. Files: `tools/factory/test/scenarios/cli-serve.test.ts`, `tools/factory/test/scenarios/cli-fixture.ts`
- [X] T003 [P] [S-006, S-007] Write `021/S-006 …` and `021/S-007 …`. S-006 builds 16,000 `*` pairs at run time. S-007 reads `VmHWM` from `/proc` on Linux. Files: `tools/factory/test/scenarios/cli-serve-limits.test.ts`
- [X] T004 [P] [S-008] Write `021/S-008 …`: run the harness with the binary adapter, and compare its results with the Node adapter's. Files: `tools/factory/test/scenarios/cli-binary.test.ts`
- [X] T005 Write `test-map.json`: S-001 to S-008 in layer 3. Set the spec status to `current`. Run each test, and confirm that each fails for want of the CLI. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. Files: `features/021-binary-serve-protocol/spec.md`, `features/021-binary-serve-protocol/test-map.json`

## Phase 2: code (implementer)

- [X] T006 [S-004] Write the request check of FR-003, FR-004 and FR-006, with unit tests. Files: `packages/cli/src/request.ts`, `packages/cli/test/request.test.ts`
- [X] T007 [S-002 to S-007] Write the Worker, the line reader with its cap, the queue and the deadline. Files: `packages/cli/src/parse-worker.ts`, `packages/cli/src/serve.ts`
- [X] T008 [S-001] Write the commands. Files: `packages/cli/src/cli.ts`
- [X] T009 [S-008] Write the binary adapter. Files: `tools/conformance/src/binary-adapter.ts`, `knip.json`, and for Windows `tools/conformance/src/adapter.ts` and `.gitattributes`
- [X] T010 [FR-010, FR-011] Write the build script, the `build:binary` task and the six-target `binary` job, which `ci-ok` needs. Files: `packages/cli/scripts/build-binary.ts`, `mise.toml`, `.github/workflows/ci.yml`
- [X] T011 Record U66, the protocol rows, the O46 answer and the CALM control. Files: `docs/architecture/decision-register.md`, `docs/architecture/implementation.md`, `docs/architecture/open-items.md`, `docs/glossary.md`, `docs/architecture/pins.md`, `docs/architecture/engineering.md`, `calm/tavola.arch.json`

## Phase 3: checks (verifier)

- [X] T012 Run `/speckit-factory-verify`. Count the changed lines by class against the appetite of 550. Measure one cold start and one request on the Linux runner.
- [X] T013 Set SL-13 to Done, and add its size log row. Files: `docs/architecture/delivery-roadmap.md`, `docs/architecture/size-log.md`
