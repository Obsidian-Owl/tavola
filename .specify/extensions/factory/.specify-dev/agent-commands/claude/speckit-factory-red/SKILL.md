---
name: speckit-factory-red
description: Write the scenario tests and the test map, prove that each one fails, and commit them as red
compatibility: Requires spec-kit project structure with .specify/ directory
metadata:
  author: Obsidian-Owl
  source: factory:commands/speckit.factory.red.md
  version: 0.1.0
user-invocable: true
disable-model-invocation: false
---

# Red: write the failing tests first

Write one test for each scenario. Prove that each test fails for the stated reason. Commit the tests with their test map and the spec status, and nothing else. Read `docs/factory/README.md` (factory §5) for the rules.

## User input

```text
$ARGUMENTS
```

## Rules

- You are the test author. Write tests only. Never write product code in this step.
- Each scenario `S-NNN` in `spec.md` gets at least one test in layer 3 (conformance), 5 (browser) or 6 (visual). Unit tests never prove a scenario.
- Each test name starts with the token `NNN/S-NNN`, where the first `NNN` is the feature number.
- Each browser test saves a screenshot.
- No `.skip`, `.only`, `.fixme` or `.todo`.
- Test the behaviour that a user sees, not the inner structure of the code.

## Steps

1. **Load.** Find the feature folder from `.specify/feature.json`. Read `spec.md`, `plan.md` and `tasks.md`.
2. **Map.** Write or update `test-map.json` from the plan's test strategy. Each entry has `scenario`, `layer` and `file`.
3. **Write.** Write the tests that phase 1 of `tasks.md` lists.
4. **Run.** Run each new test. Each one MUST fail. Each failure MUST show the reason that the scenario states, such as a missing element. A failure from a syntax error or a bad import does not count. Correct the test and run it again.
5. **Status.** In `spec.md`, change `**Status:** draft.` to `**Status:** current.`
6. **Commit.** Commit the tests, `test-map.json` and `spec.md` in one commit. End the message with the trailer `Factory-Step: red`. In `spec.md`, the commit changes only the status, from draft to current. It changes no other file.
7. **Check.** Run `mise run factory:check`. CI runs `mise run factory:red-first`, which runs the tests at this commit and expects them to fail. Its output must name each scenario token, such as `001/S-001`. A run that a signal stops, or that fails before the tests run, does not count.

## Output

A table: scenario, test name, file, failure reason. Then the next step: `/speckit-implement`.