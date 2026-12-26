# Brief: end-to-end skeleton

> **Summary**
> - **What:** no product code exists, so no slice can prove a scenario in `@tavola/core` or in a browser.
> - **Who:** each session that builds SL-02, SL-03, SL-09 or SL-16, and the project lead, who approves this brief.
> - **Decision:** Small lane, with an appetite of 300 changed lines.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [engineering §5.1](../../docs/architecture/engineering.md#51-test-layers).

## 1. Problem

The workspace holds only `tools/factory`. No `packages/` folder exists, and no Vitest or Playwright runner is installed. `ci-ok` runs the factory tests with `node --test`, but it has no `unit`, `build` or `browser` job from [engineering §7](../../docs/architecture/engineering.md#7-ci-on-github-actions). So SL-02, SL-03 and SL-16 have no package to import and no runner to prove their scenarios. SL-01 is on the [critical path](../../docs/architecture/delivery-roadmap.md#3-critical-path).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-01 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#4-m0-experiments-and-draft-01)) |
| Lane | Small ([factory §2](../../docs/factory/README.md#2-lanes)): 3 scenarios. The CALM model already has the `core` node, so the model does not change. |
| Appetite | 300 changed lines, tests included. Workflow YAML is verbose, so the CI jobs take about a third. |
| Risk class | high: `packages/core/`, `.github/`, `mise.toml`, `pnpm-workspace.yaml`, `tsconfig.json` and the lint settings |

The slice has three parts, one for each scenario:

- **Core builds.** An empty `@tavola/core` in `packages/core/` joins the pnpm workspace and `tsc -b`. Another package can import it by name.
- **Unit runner.** Vitest runs one test of `@tavola/core` through a `mise` task, in a new `unit` job of `ci-ok`.
- **Browser runner.** Playwright Test loads the built `@tavola/core` in Chromium through a `mise` task, in a new `browser` job of `ci-ok`.

A Vitest test is layer 1, so it cannot prove a scenario. A layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) proves the first two parts. The Playwright test is layer 5 and proves the third.

Shared and unowned paths: `package.json`, the lockfile and `.github/` are shared paths. The brief also adds layer 3 tests in `tools/factory/test/scenarios/`, the Vitest and Playwright pins to the workspace catalogue, and `packages/core` entries to `knip.json`. None of these is in the Owns cell.

## 3. Non-goals

- No parse code, no tree types and no runtime dependency in `@tavola/core`. SL-09 and SL-03 add them.
- No conformance harness or `conformance/` folder. SL-02 adds them.
- No Firefox or WebKit job, no visual or axe-core test and no pinned Playwright container. SL-16 and later slices add them.
- No I/O ban lint rules of [engineering §3](../../docs/architecture/engineering.md#3-languages-and-tools) yet. SL-09 adds them with the first code that they check.
- No Go or Python runner. SL-14 and SL-15 add them.
- No esbuild bundle, size budget, coverage gate, Stryker run, Changesets, publint or npm publication.
- No six-job `unit` matrix. One job on Linux is enough for one test.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The Chromium download in CI is slow or blocked | The `browser` job times out or fails | Install only Chromium with the pinned Playwright version. harden-runner stays in `audit` in M0, so egress does not block it. |
| A placeholder export becomes an unused API | Knip or a reviewer flags it, or SL-09 must remove it | Export nothing that the scenarios do not need. The plan names each export in its Names table. |
| The trace tool cannot read the Vitest output | A scenario shows no passing test | Prove the unit runner with a layer 3 test that runs the real `mise` task on the real repository, as U38 allows. |
| The diff exceeds the appetite | The review takes too long | Over the appetite, record the reason and the simplest cut, such as one CI job that runs both runners. Over twice it, go back to the project lead (U36). |

## 5. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
