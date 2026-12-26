# Spec: spec risk class

> **Summary**
> - **What:** a change to a feature's `spec.md` or `test-map.json` is high risk, and CODEOWNERS lists both files.
> - **Who:** the project lead, who approves each high-risk merge and reviews this spec.
> - **Decision:** two new high globs in the factory config. The other files of a feature folder stay low.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [factory §10](../../docs/factory/README.md#10-risk-classes-and-merge).

## 1. Journey

```mermaid
journey
  accTitle: A pull request changes a spec
  accDescr: An agent changes only the spec or the test map of a feature. The risk check says high, so the review panel uses the Audit charter. CODEOWNERS names the code owner, who approves the merge.
  title A pull request changes a spec
  section Pull request
    Change only spec.md or test-map.json: 3: Agent
    The risk check says high: 5: Agent
    The panel reviews with the Audit charter: 4: Reviewer
  section Merge
    A code owner approves: 5: Project lead
```

## 2. Scenarios

Each scenario has a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each reads the real factory config or the real CODEOWNERS.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A repository with the factory config of this branch | A branch changes only `features/NNN-name/spec.md`, or only `features/NNN-name/test-map.json`, or renames the spec to another name | `factory risk` says high for each. The rename is high too (FR-005). A branch that changes only `features/NNN-name/brief.md` stays low. | 3, from the plan |
| S-002 | The CODEOWNERS file and the factory config of this branch | A user reads CODEOWNERS and runs `factory check` | CODEOWNERS gives `/features/*/spec.md` and `/features/*/test-map.json` to the code owner, and `factory check` reports no CODEOWNERS problem | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | The high globs of `tools/factory/factory.config.json` MUST match `features/*/spec.md` and `features/*/test-map.json`. |
| FR-002 | Every other file in a feature folder, such as `brief.md`, `plan.md` or `contracts/spec.md`, MUST stay low risk. |
| FR-003 | `mise run factory:codeowners` MUST write `.github/CODEOWNERS`, and the file MUST match the config. |
| FR-004 | The §10 table of the factory overview MUST name both files in its High row. Owner decision U41 MUST record the reason. |
| FR-005 | `factory risk` MUST classify both the old and the new path of a renamed file. |
| FR-006 | `factory check` MUST report a feature folder, `spec.md` or `test-map.json` that a symbolic link leads to, at any level. A link would let a low-risk file change the scenarios. |

## 4. Non-goals

- No content rule that reads git history. Paths alone set the class (ENG-21).
- No change to the edit guard or the red-first check. The trace check gains one problem, a feature file that a symbolic link leads to (FR-006).
- No change to the ruleset or to code owner review (U25).

## 5. Edge cases

- A `spec.md` deeper in a feature folder, such as `features/NNN-name/contracts/spec.md`, stays low. Only the spec that the factory reads sets the class.
- A `spec.md` at the root of `features/` stays low. No feature reads it.
- A branch renames a feature's `spec.md` to another name. `factory risk` sees the old path, so it says high (S-001).
- A feature's `spec.md` is a symbolic link to a low-risk file. `factory check` reports a problem.
- A pull request that changes a spec and a medium file is high. The highest class wins (ENG-21).

## 6. Open questions

None. The brief settled the class and the cost.

## 7. Read next

- [Plan](plan.md#3-test-strategy): the test strategy and the changed files.
