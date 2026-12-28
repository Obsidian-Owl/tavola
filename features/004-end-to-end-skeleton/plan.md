# Plan: end-to-end skeleton

> **Summary**
> - **What:** add an empty `@tavola/core`, Vitest and Playwright Test at the workspace root, two `mise` tasks and two CI jobs that `ci-ok` needs.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** one setup commit before the red commit holds the runner config but no product code. Layer 3 tests run the real tasks on the real repository (U38).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

The runners sit at the workspace root, like Biome and oxlint, so `@tavola/core` has no dependency at all. A setup commit adds the runner pins, the Playwright config, the `mise` tasks, the CI jobs and the `@tavola/core` manifest. The red commit then adds the scenario tests, the unit test and the test map. Each fails because `packages/core/src/` does not exist. The code commit adds `src/index.ts`, an empty module. `tsc -b` builds it to `packages/core/dist/`, and the `exports` entry points there.

The browser test needs no server. Playwright answers each request to a reserved `.invalid` origin from `packages/core/dist/`, so the test opens no socket to a host (FR-005).

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The core package builds with tsc. Vitest tests its source, and Playwright loads its build in Chromium. Two mise tasks run the runners, and two CI jobs that ci-ok needs call the tasks. The CALM core node gains its first folder of code.
  C["core node: packages/core"] --> T["tsc -b: dist"]
  C --> U["test:unit: Vitest"]
  T --> B["test:browser: Playwright in Chromium"]
  U --> J["ci.yml unit job"]
  B --> K["ci.yml browser job"]
  J --> O["ci-ok"]
  K --> O
```

| Item | Value |
|---|---|
| CALM change | None. The `core` node already names `packages/core/**`. The package has no dependency, so it needs no relationship. |
| Decision records | [U40](../../docs/architecture/decision-register.md#owner-decisions-u): the setup commit before the red commit. ENG-10 chose Vitest and Playwright Test. U38 allows the layer 3 tests on the real repository. |
| Impact | Root `package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `playwright.config.ts`, `knip.json`, `biome.json`, `.oxlintrc.json`, `.gitignore`, `mise.toml`, `.github/workflows/ci.yml`, `tools/factory/factory.config.json`, `.github/CODEOWNERS`, `packages/core/`, `tools/factory/test/scenarios/`, a Vite row in pins §7.1, two glossary rows, U40 and its link in factory §5, a `name.spec.ts` row in names §5.1 |

The `no-io` control of the `core` node still holds: the package has no code. Its tsconfig loads no Node types, so a Node import fails the type check. SL-09 adds the lint rules (spec §4).

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/core-build.test.ts`: runs the `types` task, checks `packages/core/dist/`, then imports `@tavola/core` by name in Node |
| S-002 | 3 | `tools/factory/test/scenarios/core-build.test.ts`: probes that a child process takes no coverage, runs the `run` line of the `test:unit` task, and reads `ci.yml` and the `ci` task |
| S-003 | 5 | `packages/core/test/browser/load.spec.ts`: Chromium imports `dist/index.js` from a routed origin |

The unit test `packages/core/test/unit/index.test.ts` is layer 1. It guards the empty export list, and S-002 counts it.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Package `@tavola/core` | S-001 | None: the slice outcome names it |
| Vitest 5.1.2 and its peer Vite, root dev dependencies | S-002 | `node --test`: engineering §5.1 names Vitest for layer 1 |
| `@playwright/test` 1.66.0, root dev dependency | S-003 | Vitest browser mode: §5.1 keeps it for DOM units of `@tavola/view` |
| `playwright.config.ts` | S-003 | No config: Playwright would then load every test file in the repository |
| Tasks `test:unit`, `test:browser` | S-002, S-003 | One task: CI runs them in separate jobs, as engineering §7 names |
| Jobs `unit`, `browser` | S-002 | One job: the browser job needs Chromium, the unit job does not |
| `packages/core/test/tsconfig.json`, and `@types/node` (already in the catalogue) as a root dev dependency | S-002, S-003 | Tests in the source project: they need Node types, which the source must not load |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `test:unit`, `test:browser` (tasks) | Unit test, browser test (new rows) | `factory:test`: the `area:name` form, with the area first |
| `unit`, `browser` (CI jobs) | Unit test, browser test | The job names of engineering §7 |
| `@tavola/core` | core | The `core` CALM node, and its folder `packages/core/` |
| `core-build.test.ts`, `load.spec.ts`, `index.test.ts` | core, build; browser test; unit test | `name-fixes.test.ts`: one file for the scenarios of a slice. Not the slice name, because "skeleton" has no glossary row ([research](research.md#1-decisions)). |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No export, coverage gate, bundle or second browser engine. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. Each runner uses its own CLI, with one config file at most. |
| Appetite: estimate of changed lines | About 290 of 300. CI YAML about 55, the layer 3 test about 90, config and manifests about 110, the two core tests about 35. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
