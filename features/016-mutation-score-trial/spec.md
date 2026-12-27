# Spec: mutation score trial

> **Summary**
> - **What:** `mise run test:mutation` runs Stryker on `@tavola/core` with a named test set and prints a labelled score table. A CI job runs it on the changed core files.
> - **Who:** each session that adds core code, and the project lead, who reviews this spec and sets a threshold from the report.
> - **Decision:** two test sets, `unit` and `all`. The CI job runs the `all` set up to a mutant cap, writes the table to its summary and never blocks the merge (U53).

**Status:** current. **Read next:** [brief](brief.md#1-problem), [factory steps](../../docs/factory/README.md#3-steps-and-gates), [pins §12.1](../../docs/architecture/pins.md#121-coverage-and-mutation-score).

## 1. Journey

```mermaid
journey
  accTitle: A session reads the mutation score of its change
  accDescr: A session changes core code and opens a pull request. The mutation job scores the changed files with the unit tests and writes the table to its summary. The session reads the survivors. To see the score of every test, it runs the all set by hand.
  title A session reads the mutation score of its change
  section Pull request
    Change core code: 4: Agent
    The mutation job scores the changed files: 4: Agent
    Read the score table in the summary: 5: Agent, Reviewer
  section Laptop
    Run the all set by hand: 3: Agent
```

## 2. Scenarios

Each scenario has a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. S-001 and S-002 run the real task on one small core file.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The workspace of this branch, after `mise run install` | A user runs `mise run test:mutation -- --set unit --file packages/core/src/parse/report.ts` | The command exits 0. It prints a Markdown table labelled with the `unit` set, with a score for the file and for all files. | 3, from the plan |
| S-002 | The same workspace | A user runs the task with `--set all` on the same file, then with `--cap 1` too | The command exits 0, and the table names the `all` set. The `all` set runs the conformance cases, the core parser scenario tests and the core unit tests. With the cap, it says the unit set ran instead. | 3, from the plan |
| S-003 | The CI workflow, and a base with no change to `packages/core/src/` | A user reads `ci.yml`, and runs the task with `--base HEAD` | A `mutation` job runs `test:mutation` with the `all` set, a cap and the base of the pull request, and writes to the job summary. `ci-ok` does not need it. The command prints that no core parser file changed, and exits 0. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `factory mutation` MUST take `--set unit` or `--set all`, and `unit` is the default. Any other set is a usage error. |
| FR-002 | The `unit` set MUST run the Vitest tests of `packages/core/test/unit/` with coverage per test. The `all` set MUST also run the conformance suite and the core parser scenario tests, through the Stryker command runner. |
| FR-003 | Both sets MUST leave out `limits.test.ts`, and the table MUST say so. |
| FR-004 | With `--base REF`, the command MUST mutate only the files under `packages/core/src/` that changed from REF and still exist. With `--file FILE`, it MUST mutate that file. With neither, it MUST mutate all of `packages/core/src/`. With `--base` or neither, it MUST leave out `packages/core/src/yaml/`, as the brief's non-goals state. It MUST pass the list to Stryker, so the configs hold no file list. |
| FR-005 | For each file and for all files, the table MUST give the score and the counts of killed, timed out, survived and no coverage mutants. It MUST also give the count of scored mutants. Stryker's score is the detected count over the detected and undetected counts. |
| FR-006 | The command MUST print the table on standard output, and Stryker's own output on standard error. It MUST exit 0 for any score, and non-zero only when Stryker fails. |
| FR-007 | The `mutation` job MUST follow the workflow controls of [engineering §7](../../docs/architecture/engineering.md#7-ci-on-github-actions): pinned SHAs, `permissions` set to read, no credentials kept and harden-runner. It MUST run only on a pull request. |
| FR-009 | With `--cap N` and the `all` set, a dry run MUST count the mutants first. Over N, or when the count is unknown, the command MUST run the `unit` set and say so above the table ([U53](../../docs/architecture/decision-register.md#owner-decisions-u)). |
| FR-008 | Stryker MUST use the version of [pins §7](../../docs/architecture/pins.md#7-tools), as exact pins in the workspace catalogue. |

## 4. Non-goals

The [brief](brief.md#3-non-goals) lists the non-goals: no threshold, no TypeScript checker, no weekly run, no other package and no new tests to raise the score.

## 5. Edge cases

- A pull request deletes a core file. FR-004 drops it, because Stryker cannot mutate a missing file.
- A pull request changes only a test, a doc or the YAML code. The job prints that no core parser file changed, and passes.
- Stryker cannot start, for example because a test fails before any mutant runs. The command exits non-zero with Stryker's error, and the job shows red. `ci-ok` still passes.
- Stryker reports a mutant as a compile or runtime error. FR-005 leaves it out of the score, as Stryker does.

## 6. Open questions

None. The brief settled the sets, the CI job and the non-goals.

## 7. Read next

- [Plan](plan.md#3-test-strategy): the files, the task and the test strategy.
- [Report](report.md#1-scores): the scores of both sets.
