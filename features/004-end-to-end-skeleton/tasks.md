# Tasks: end-to-end skeleton

> **Summary**
> - **What:** the ordered tasks: a setup commit, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. Only these files change. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: setup (implementer, no product code)

[Factory §5](../../docs/factory/README.md#5-proof-by-tests) rule 2 limits what the red commit changes, so the runners must exist before it ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)). This phase adds no file under `packages/core/src/`.

- [X] T001 [S-002, S-003] Pin Vitest 5.1.2, Vite 8.4.4 and `@playwright/test` 1.66.0 in the catalogue. Add them and `@types/node`, which the catalogue already pins, as root dev dependencies, and add `packages/core` to the workspace. Run `pnpm install` to update the lockfile. Files: `pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml`
- [X] T002 [S-001] Add the `@tavola/core` manifest: `private`, `type: module`, version `0.0.0`, no dependencies, and an `exports` entry for `./dist/index.js` with its types. Add its tsconfig: composite, `rootDir` `src`, `outDir` `dist`, `rewriteRelativeImportExtensions`, `types: []`. Add the test tsconfig with Node types, and the root reference. Files: `packages/core/package.json`, `packages/core/tsconfig.json`, `packages/core/test/tsconfig.json`, `tsconfig.json`
- [X] T003 [P] [S-003] Add `playwright.config.ts`: `testDir` `packages/core/test/browser`, `testMatch` `*.spec.ts`, one Chromium project, `forbidOnly`, no `webServer`. Files: `playwright.config.ts`
- [X] T004 [S-002, S-003] Add the tasks `test:unit` (`NO_COLOR=1 pnpm exec vitest run --dir packages/core/test/unit --reporter=verbose`, so the output names each test file in plain text) and `test:browser` (`pnpm exec playwright test`, which `depends` on `types`). Add both to the `ci` task. Files: `mise.toml`
- [X] T005 [S-002] Add the jobs `unit` and `browser`, with the controls of FR-006, and add both to the `needs` of `ci-ok`. The `browser` job runs `pnpm exec playwright install --with-deps chromium` before its task. The `factory` job runs the same install before red-first, so the S-003 red run reaches its own check. Files: `.github/workflows/ci.yml`
- [X] T006 [P] Ignore `packages/*/dist/` in Git, Biome, oxlint and knip, and `test-results/` in Git and Biome. Make `playwright.config.ts` a high-risk path, and write CODEOWNERS. Add the `packages/core` workspace to knip. Files: `.gitignore`, `biome.json`, `.oxlintrc.json`, `knip.json`, `tools/factory/factory.config.json`, `.github/CODEOWNERS`
- [X] T007 Run `mise run format`, `mise run workflows:check` and `mise run calm:validate`. Commit as `build(core): add the runners, tasks and CI jobs of the skeleton`.

## Phase 1: red tests (test author)

- [X] T008 [S-001, S-002] Write `004/S-001 …` and `004/S-002 …`, one for each row of spec §2. They run in the repository root, with `REPO_ROOT` from `names-fixture.ts`. S-001 runs the `run` line of the `types` task with `sh`, checks `packages/core/dist/index.js` and `index.d.ts`, then runs `node --input-type=module -e "await import('@tavola/core')"` in `packages/core`. S-002 runs the `run` line of the `test:unit` task with `sh`, and expects at least one passing test of `packages/core`. It reads `ci.yml` for the `unit` and `browser` jobs, their tasks and the `needs` of `ci-ok`, and the `depends` of the `ci` task. Each child process gets `childEnvironment()` from `child-environment.ts`, which sets `NODE_V8_COVERAGE` empty, so the coverage gates of `factory:test` do not move. Files: `tools/factory/test/scenarios/core-build.test.ts`, `tools/factory/test/scenarios/child-environment.ts`
- [X] T009 [P] [S-003] Write `004/S-003 Chromium imports the built @tavola/core with no error`. It routes `https://tavola.invalid/` to a page and to `packages/core/dist/`, and fails each other request. It fails with a clear message when `dist/index.js` is missing. It collects page errors and console errors, and expects none. It saves a screenshot to its output folder, and the `browser` job uploads `test-results/`. Files: `packages/core/test/browser/load.spec.ts`
- [X] T010 [P] [S-002] Write the unit test `@tavola/core exports no name yet`. It imports `../../src/index.ts`. Files: `packages/core/test/unit/index.test.ts`
- [X] T011 Write `test-map.json`: S-001 and S-002 in layer 3, S-003 in layer 5. Set the spec status to `current`. Run each test, and confirm that each fails because `packages/core/src/` does not exist. Commit with the trailer `Factory-Step: red`. Then run `mise run factory:red-first`. It must find S-003 by its token through the layer 5 command (FR-007). Files: `features/004-end-to-end-skeleton/spec.md`, `features/004-end-to-end-skeleton/test-map.json`

## Phase 2: code (implementer)

- [X] T012 [S-001, S-002, S-003] Add the module as a doc comment that names the package, with no statement. The package type makes it a module. One `oxlint-disable` comment allows the empty file until SL-09. Run `mise run types`, `mise run test:unit` and `mise run test:browser`. Files: `packages/core/src/index.ts`

## Phase 3: checks (verifier)

- [X] T013 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 300. Cite the URL of the pull request run where `ci-ok` passes with the `unit` and `browser` jobs: the Done when proof of SL-01.
- [X] T014 Set SL-01 to Done, and SL-02, SL-03 and SL-16 to Ready if all their needs are Done. Add the I/O ban lint rules to the SL-09 row. Files: `docs/architecture/delivery-roadmap.md`
- [X] T015 Record the plan's doc edits: the Vite pin, the glossary rows Unit test and Browser test, U40 and its link in factory §5, and the `name.spec.ts` row of names §5.1. Files: `docs/architecture/pins.md`, `docs/glossary.md`, `docs/architecture/decision-register.md`, `docs/factory/README.md`, `docs/factory/names.md`
