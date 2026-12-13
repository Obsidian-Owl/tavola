# Tasks: [FEATURE NAME]

> **Summary**
> - **What:** the ordered tasks: red tests, then code, then checks.
> - **Who:** the test author, the implementer and the verifier.
> - **Decision:** each scenario has a red test before any code.

**Status:** draft. **Read next:** [plan](plan.md#3-test-strategy), [test map](test-map.json).

Each task gives its id, its scenario ids and the files that it changes. Only these files change.

## Phase 1: red tests (test author)

- [ ] T001 [S-001] Write the test `NNN/S-001 ...`. Files: [path]
- [ ] T002 Run the tests and confirm that each one fails for the stated reason. Commit with the trailer `Factory-Step: red`.

## Phase 2: code (implementer)

- [ ] T003 [S-001] [What changes]. Files: [path]

## Phase 3: checks (verifier)

- [ ] T004 Run `/speckit-factory-verify`.
