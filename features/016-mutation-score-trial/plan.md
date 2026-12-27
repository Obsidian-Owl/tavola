# Plan: mutation score trial

> **Summary**
> - **What:** add Stryker 10.2.0, two Stryker configs, a Vitest config, a `factory mutation` command, a `mise` task and a CI job.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** the command lives in `tools/factory`, beside the other gates. It spawns Stryker and turns its JSON report into a Markdown table.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md), [report](report.md#1-scores).

## 1. Approach

Stryker runs from the workspace root. `stryker.config.json` holds the `unit` set: the Vitest runner, coverage per test and `vitest.mutation.config.ts`. That Vitest config takes `packages/core/test/unit/` and leaves out `limits.test.ts`. `stryker.all.config.json` holds the `all` set: the command runner runs the conformance suite, the three core scenario test files and the same Vitest config.

`factory mutation` picks the config of the set. It lists the files to mutate from `--file`, `--base` or `git ls-files`, and always passes them to `stryker run --mutate`. So the list of files lives only in `mutation.ts`. Stryker writes its JSON report to the path in the config, and the command reads that path from it. Stryker's output goes to standard error, so CI can append standard output to the job summary.

The command sets no Stryker threshold, so a low score never fails it. With pnpm's strict layout, Stryker finds the Vitest runner only through the `plugins` field of its config.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The mise task runs the factory mutation command. The command runs Stryker with the config of the set, on the changed core files. Stryker mutates the core source and runs the tests of the set. The command turns the JSON report into a table, and the CI job writes it to the summary.
  T["mise test:mutation"] --> F["factory mutation"]
  F --> S["Stryker: unit or all config"]
  S --> C["packages/core/src"]
  S --> J["reports/mutation JSON"]
  J --> F
  F --> M["ci.yml mutation job summary"]
```

| Item | Value |
|---|---|
| CALM change | None. `tools/**` is outside the model, and Stryker is a dev tool. |
| Decision records | None new. ENG-10 chose Stryker and a reporting job. U38 allows layer 3 tests on the real repository. U52 sets what the appetite counts. |
| Impact | Root `package.json`, `pnpm-workspace.yaml` and the lockfile. The three Stryker and Vitest configs, and `vitest.config.ts`. `.gitignore`, `biome.json` and `tools/doccheck/docs_check.py`. `mise.toml` and `.github/workflows/ci.yml`. `tools/factory/src/` and `tools/factory/test/`. The docs: pins §7, the glossary, the size log, and the SL-57 and SL-58 roadmap rows. |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/mutation-score.test.ts`: runs the `test:mutation` task with `--set unit` on `report.ts`, and reads the table |
| S-002 | 3 | The same file: runs the task with `--set all` on `report.ts`, and reads the table and the command of `stryker.all.config.json` |
| S-003 | 3 | The same file: reads the `mutation` job and `ci-ok` in `ci.yml`, and runs the task with `--base HEAD` |

`report.ts` has 8 mutants, so S-001 and S-002 take about 20 seconds together. Unit tests in `tools/factory/test/mutation.test.ts` guard the table, the score sum and the file list.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `@stryker-mutator/core` and `@stryker-mutator/vitest-runner` 10.2.0 | S-001 | None: ENG-10 names Stryker |
| `vitest.mutation.config.ts` | S-001, FR-003 | The root Vitest config: it has no `include`, and the limit tests time out under Stryker |
| `stryker.all.config.json` | S-002 | One config with a CLI switch: Stryker's CLI cannot set the command runner's command |
| `factory mutation` and `mutation.ts` | S-001, S-003 | Shell in the `mise` task: the changed file list and the table need logic and unit tests |
| pnpm overrides of `minimatch` 11.0.19 and `qs` 6.17.2 for Stryker | FR-008: dependency review fails on the versions that Stryker pins | None: no 10.x `minimatch` fix exists. Remove both when a Stryker release takes fixed versions. |
| Job `mutation` | S-003 | A step in the `unit` job: a slow mutation run would then delay `ci-ok` |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `test:mutation` (task) | Mutation score | `test:unit`, `test:browser`: the `area:name` form |
| `mutation` (CI job and factory command) | Mutation score | The `mutation` job of engineering §7 |
| `unit`, `all` (test sets of a mutation run) | Mutation test set, mutant, survivor | `test:unit` |
| `mutation-score.test.ts`, `mutation.ts` | Mutation score | `core-build.test.ts`: one file for the scenarios of a slice |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One package, no threshold, no nightly run. |
| Anti-abstraction: the framework directly | Pass. Stryker's own configs and JSON report. |
| Appetite: forecast of code and config | About 190 of 200: `mutation.ts` 70, the CLI command 30, the configs 45, CI YAML 25, the task and pins 20. Tests about 210. |

## 7. Read next

- [Tasks](tasks.md): the ordered tasks and the test map.
- [Report](report.md#1-scores): the scores of both sets.
