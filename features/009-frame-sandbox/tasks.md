# Tasks: frame sandbox

> **Summary**
> - **What:** the ordered tasks: docs and setup, red tests, then code, then checks.
> - **Who:** the implementer, the test author and the verifier.
> - **Decision:** each scenario has a red test before any product code. The setup commit before it holds no product source ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** current. **Read next:** [plan](plan.md#3-test-strategy), [research](research.md#1-decisions). The red commit adds `test-map.json`.

Each task gives its id, its scenario ids and the files that it changes. `[P]` marks a task that can run beside the others of its phase.

## Phase 0: docs and setup (no product code)

- [X] T001 Record U45, the CALM change, the glossary rows Boot script and Frame bundle, browser §1, §3, §5, §6 and §8, implementation §3.1, components §5, open item O39, and SL-16 In flight. Run `mise run calm:validate` and doccheck. Files: `docs/architecture/decision-register.md`, `docs/architecture/browser.md`, `docs/architecture/implementation.md`, `docs/architecture/components.md`, `docs/architecture/open-items.md`, `docs/glossary.md`, `docs/architecture/delivery-roadmap.md`, `calm/tavola.arch.json`
- [X] T002 [S-001] Add the `@tavola/view` manifest and tsconfig, as for `@tavola/core`, with the DOM library. Add `packages/view` to the workspace and the `tsc -b` references. Files: `packages/view/package.json`, `packages/view/tsconfig.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `pnpm-lock.yaml`
- [X] T003 [P] [S-001, S-002, S-003, S-004] Add a second Playwright project, `conformance`, with `testDir` `conformance/browser`. Add `conformance/browser/tsconfig.json` with a reference to `packages/view`, and the knip entries. Files: `playwright.config.ts`, `conformance/browser/tsconfig.json`, `tsconfig.json`, `knip.json`
- [X] T004 Commit the setup as `build(view): add the view package and the conformance browser project`.

## Phase 1: red tests (test author)

- [X] T005 [S-003] Write the support files: the hostile bundle, the echo bundle, the host pages with the three CSPs, and the net log reader. Files: `conformance/browser/support/hostile-bundle.ts`, `conformance/browser/support/host-page.ts`, `conformance/browser/support/net-log.ts`
- [X] T006 [P] [S-001, S-002, S-004] Write `009/S-001`, `009/S-002` and `009/S-004`. Files: `conformance/browser/frame-sandbox.spec.ts`
- [X] T007 [P] [S-003] Write `009/S-003`: the control run, then each of the six cells. Files: `conformance/browser/leak-matrix.spec.ts`
- [X] T008 Write `test-map.json`. Set the spec status to `current`. Confirm that each test fails because `packages/view/dist/` does not exist. Commit with the trailer `Factory-Step: red`. Files: `features/009-frame-sandbox/spec.md`, `features/009-frame-sandbox/test-map.json`

## Phase 2: code (implementer)

- [X] T009 [S-001, S-004] Add `buildFramePage` and the boot script, and the Trusted Types policy `tavola-frame`. Files: `packages/view/src/frames/frame-page.ts`, `packages/view/src/frames/boot.ts`, `packages/view/src/frames/trusted-types.ts`
- [X] T010 [S-001, S-002] Add `mountFrame` and `MountedFrame`, and the package entry. Files: `packages/view/src/frames/mount.ts`, `packages/view/src/index.ts`
- [X] T011 Run `mise run types` and `mise run test:browser` until each scenario passes. The scenario tests do not change.

- [X] T014 [S-004] Ban HTML sinks in `packages/view/src/` by lint, except in `trusted-types.ts`. Test the rule on a seeded bad file, and test the `tavola-frame` guard at layer 1. Files: `.oxlintrc.json`, `mise.toml`, `knip.json`, `tsconfig.json`, `packages/view/src/frames/mount.ts`, `packages/view/test/`

## Phase 3: checks (verifier)

- [X] T012 Run `/speckit-factory-verify`. Count the changed lines against the appetite of 900.
- [X] T013 Set SL-16 to Done. Set SL-17 to Ready. Add LC17 and LC18 to the SL-21 row, as [research §1](research.md#1-decisions) decides. Files: `docs/architecture/delivery-roadmap.md`
