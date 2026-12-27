# Spec: end-to-end skeleton

> **Summary**
> - **What:** an empty `@tavola/core` builds, and one Vitest test and one Playwright test of it run in `ci-ok`.
> - **Who:** each session that builds SL-02, SL-03, SL-09 or SL-16, and the project lead, who reviews this spec.
> - **Decision:** the workspace builds `@tavola/core`, runs its unit test and loads it in Chromium. `ci-ok` fails when any of the three fails.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [factory steps](../../docs/factory/README.md#3-steps-and-gates).

## 1. Journey

```mermaid
journey
  accTitle: A session builds on the skeleton
  accDescr: A session adds code to the core package. It builds the workspace, runs the unit test task and runs the browser test task on a laptop. Then ci-ok runs the same tasks on the pull request and fails if any of them fails.
  title A session builds on the skeleton
  section Laptop
    Add code to packages/core: 4: Agent
    Build the workspace: 5: Agent
    Run the unit test task: 5: Agent
    Run the browser test task: 4: Agent
  section Pull request
    ci-ok runs the same tasks: 5: Agent, Reviewer
```

## 2. Scenarios

S-001 and S-002 have a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each runs the real task on the real repository. S-003 has a layer 5 Playwright test.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The workspace of this branch, after `mise run install` | A user runs `mise run types` | The command exits 0 and writes the JavaScript and the declarations of `@tavola/core`. Node loads the package by its name, through its `exports` entry, with no error. | 3, from the plan |
| S-002 | The workspace of this branch and the CI workflow | A user runs the unit test task, and reads `ci.yml` | Vitest runs at least one test of `@tavola/core`, and each test passes. `ci-ok` needs a `unit` job and a `browser` job, and each runs its `mise` task. | 3, from the plan |
| S-003 | A build of `@tavola/core` | Playwright opens a page in Chromium that imports the built entry. The page gets each module that the entry imports from `dist/`, and nothing else. | The import succeeds, and the page logs no error. The test saves a screenshot of the page. | 5, from the plan |

S-002 checks the runner and its wiring in one row, because the slice outcome is one claim: the unit test runs in `ci-ok`.

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `packages/core/` MUST hold the package `@tavola/core`, in the pnpm workspace and in the `tsc -b` references. It MUST have no runtime dependency. |
| FR-002 | `@tavola/core` MUST export nothing that a scenario does not need. Knip MUST pass. |
| FR-003 | One `mise` task MUST run the Vitest tests, and one MUST run the Playwright tests. `mise run ci` MUST run both. |
| FR-004 | Vitest and Playwright Test MUST use the versions of [pins §7](../../docs/architecture/pins.md#7-tools), as exact pins in the workspace catalogue. |
| FR-005 | The browser test MUST run in Chromium only, and it MUST open no socket to a host outside the runner. |
| FR-006 | The `unit` and `browser` jobs MUST follow the workflow controls of [engineering §7](../../docs/architecture/engineering.md#7-ci-on-github-actions): pinned SHAs, `permissions` set to read, no credentials kept and harden-runner. |
| FR-007 | The layer 5 command of `factory.config.json` MUST find the S-003 test by its token. |

## 4. Non-goals

- No parse code, no tree types and no runtime dependency in `@tavola/core`. SL-09 and SL-03 add them.
- No conformance harness or `conformance/` folder. SL-02 adds them.
- No Firefox or WebKit job, no visual or axe-core test and no pinned Playwright container. SL-16 and later slices add them.
- No Go or Python runner. SL-14 and SL-15 add them.
- No I/O ban lint rules yet. SL-09 adds them with the first code that they check.
- No esbuild bundle, size budget, coverage gate, Stryker run, Changesets, publint or npm publication.
- No six-job `unit` matrix.

## 5. Edge cases

- The setup commit adds the runner config but no `packages/core/src/` ([U40](../../docs/architecture/decision-register.md#owner-decisions-u)). Each red run MUST still name its scenario token, and fail because the source does not exist.
- A build output is missing when the browser test runs. The test fails with a clear message, not a time-out.
- Chromium is not installed on a laptop. Playwright's own error names the install command, so the task adds no message.
- A test file under `packages/` uses `.only` or `.skip`. The skipped test check of `factory:check` fails it.

## 6. Open questions

None. The brief settled the runners, the proof layers and the exports.

## 7. Read next

- [Plan](plan.md#3-test-strategy): the task names, the CI jobs and the test strategy.
- [Engineering §5.1](../../docs/architecture/engineering.md#51-test-layers): the test layers.
