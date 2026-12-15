# Spec: name fixes

> **Summary**
> - **What:** `tools/factory` obeys its own name rules, with no baseline faults and no lint exemption.
> - **Who:** each agent and person who changes `tools/factory`, and the project lead, who reviews this spec.
> - **Decision:** the name checks report zero faults in `tools/factory`. The test task is `factory:test`. One module is the TypeScript exemplar.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [plan](plan.md#1-approach).

## 1. Journey

```mermaid
journey
  accTitle: An agent changes the factory tool
  accDescr: The agent reads the exemplar module and edits a file of the factory tool. The name checks and lint find no old fault, so any fault is new. The agent runs the factory tests with the factory:test task, and CI runs the same task.
  title An agent changes the factory tool
  section Before the code
    Read the exemplar module: 4: Agent
  section Edit
    Edit a file in tools/factory: 4: Agent
    Name checks and lint report only new faults: 5: Agent
  section Pull request
    Run mise run factory:test: 4: Agent
    ci-ok runs factory:test and the name checks: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 integration test under `tools/factory/test/scenarios/`. It runs the real check on the real `tools/factory` folder, not on a fixture.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The `tools/factory` folder of this branch | A user runs `factory:names --ratchet` | The command exits 0 and reports 0 faults. The baseline file holds no fault. | 3, from the plan |
| S-002 | The `tools/factory` folder of this branch and `.oxlintrc.json` | A user runs `mise run lint` | Lint exits 0, checks at least one file with both rules on, and reports no `id-length` or `id-denylist` fault. No override turns off either rule for `tools/factory`. | 3, from the plan |
| S-003 | `mise.toml` and the CI workflow | A user lists the `mise` tasks, and CI runs | The task `factory:test` runs the factory tests with the current coverage gates. No task, `depends` list or workflow step names `test:factory`. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | Each fault in `tools/factory/names-baseline.json` MUST get a new name from the glossary or from names §4 and §5. The baseline MUST then hold an empty list. |
| FR-002 | Each one-letter and denied name in `tools/factory` MUST get a name that says what the value holds. The exceptions of `.oxlintrc.json`, `i`, `j` and `T`, stay. |
| FR-003 | A file name in `tools/factory` that joins two words, such as `prbody.ts`, `redfirst.ts` or `editguard.test.ts`, MUST split them with a hyphen. |
| FR-004 | A rename MUST NOT change any command, flag, exit code or output text of the factory tool. One exception: the `pr` key of the review bundle (`meta.json` and the `review-bundle` output) becomes `pullRequest`. Only `review.ts` reads that key. |
| FR-005 | Each existing factory test MUST pass after the renames, with the coverage gates of `mise.toml` unchanged. |
| FR-006 | The task `test:factory` MUST become `factory:test` in `mise.toml`, the `depends` list of the CI task and `.github/workflows/ci.yml`. |
| FR-007 | Names §6 MUST link one `tools/factory` module as the TypeScript exemplar. The `implementer` agent brief MUST point to it. |
| FR-008 | Names §7 MUST drop each "until SL-51" note. The roadmap MUST show SL-50 and SL-51 as Done and SL-01 as Ready when this slice merges. |
| FR-009 | The short forms `Repo`, `repo`, `repoPath` and `pkg` in `tools/factory` MUST get full words (names §4). The scenario tests of SL-50 keep theirs, because only a change to their spec may edit them. |

## 4. Non-goals

- No change to what a factory command does, or to its output, flags or exit codes.
- No change to the name rules of names §2 to §5, or to the checks of SL-50.
- No Go or Python exemplar. SL-14 and SL-15 add them.
- No rename outside `tools/factory`, except the `mise` task and its callers.
- No new dependency.
- No change to the fixtures of SL-50 that hold bad names on purpose. They stay excluded from the checks.

## 5. Edge cases

- A word inside a string, such as the `pr-body` command name or an output message, is not a name. It stays the same (FR-004).
- A rename that clashes with a name in the same scope fails the type check. The author picks another glossary term.
- An exported name changes. Each import in `tools/factory` and its tests changes in the same commit, and `knip` finds no unused export.
- A later change adds a fault. The ratchet fails at once, because the baseline is empty.
- Records keep the old name. The roadmap row of SL-51 and the folders `features/` and `docs/archive/` may name `test:factory`. The S-003 test reads only `mise.toml` and `.github/workflows/`.

## 6. Open questions

None. The brief settled the scope, and the plan chooses the new names and the exemplar module.

## 7. Read next

- [Plan](plan.md#1-approach): the Names table, the exemplar and the test strategy.
- [Names §6](../../docs/factory/names.md#6-names-in-the-factory-flow) and [§7](../../docs/factory/names.md#7-checks): the exemplar and the checks.
