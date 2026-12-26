# Research: end-to-end skeleton

> **Summary**
> - **What:** the design choices of the SL-01 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** root runners, a setup commit before red, a routed origin for the browser test and pins that meet the release age rule.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Commit order | A setup commit holds the pins, the Playwright config, the tasks, the CI jobs and the core manifest. The red commit follows. | [Factory §5](../../docs/factory/README.md#5-proof-by-tests) rule 2 limits what the red commit changes. Without the config, Playwright loads each test file in the repository, and the red run fails before it names its token. | Config in the red commit: the scenario test guard rejects it. The project lead accepted this order as U40. |
| Where the runners sit | Root `devDependencies` and the root catalogue | Biome, oxlint and `tsc` sit there too. `@tavola/core` keeps zero dependencies. | Dev dependencies of `@tavola/core`: each later package would repeat them |
| Vite | 8.4.4, the newest release older than the 7-day release age of `pnpm-workspace.yaml` on 26 December 2026 | Vitest 5.1.2 needs Vite 6, 7 or 8 as a peer, and pnpm installs no peer by itself | Vite 7: older, with no gain |
| Playwright Test | 1.66.0, as pins §7.1 says | 1.66.1 came out on 17 December, so a later slice can move the pin | 1.66.1: a change of a pin is not part of this slice |
| Browser origin | `page.route` answers `https://tavola.invalid/` from `packages/core/dist/` | No server and no socket. `.invalid` can never resolve (RFC 6761). | A static server with `webServer`: one more process and an open port |
| Vitest config | None. The task passes `--dir packages/core/test/unit` and `--reporter=verbose`. | The default config finds the test, and the flag keeps the `.spec.ts` browser test out | `vitest.config.ts`: a file with one setting |
| Build output | `packages/core/dist/`, ignored by Git, Biome, oxlint and knip | The `exports` entry needs real JavaScript. `tools/factory` emits only declarations to a cache. | Source export of `.ts`: Node and Chromium cannot load it as is |
| Emit with `.ts` imports | The core tsconfig sets `rewriteRelativeImportExtensions` | The base config allows `.ts` imports, and `tsc` emits only with this flag on | Turn off `allowImportingTsExtensions` for the core: unlike the rest of the workspace |
| Chromium in CI | `pnpm exec playwright install --with-deps chromium` in the `browser` job | It installs only the browser that FR-005 needs. harden-runner is in `audit` mode in M0. | The pinned container: the brief makes it a non-goal |
| Hermetic setup file | Not in this slice | Engineering §5.1 asks for a setup file that fails a socket or `fetch`. One test with no I/O gains nothing from it, and SL-09 adds it with real code. | Add it now: no scenario needs it |
| Home of browser tests | A smoke test of one package lives in `packages/NAME/test/browser/`. `playwright.config.ts` points only there for now. | Engineering §2 makes `conformance/browser/` the home of the conformance specs, which SL-16 adds. SL-16 then widens `testDir` or adds a project. | A test in `conformance/browser/` now: SL-16 owns that folder |
| Scenario test file name | `core-build.test.ts`, not the slice name | "Skeleton" has no glossary row, so `end-to-end-skeleton.test.ts` fails the name check. The file proves that the core builds and that its tests run in CI. | A new glossary row for a word that names one slice |
