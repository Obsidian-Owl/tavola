# Spec: [FEATURE NAME]

> **Summary**
> - **What:** [the change in one line]
> - **Who:** [the user who gains, and the reviewer of this spec]
> - **Decision:** [the behaviour that the reviewer approves, in one or two lines]

**Status:** draft. **Read next:** [brief](brief.md#1-problem), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: [journey title]
  accDescr: [one sentence that tells the steps in words]
  title [journey title]
  section [step group]
    [step]: 3: [actor]
```

## 2. Scenarios

Each scenario has one browser test (layer 5 or 6) or conformance test (layer 3). Its test name starts with its token, such as `NNN/S-001`.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | [state before] | [action] | [result that a test can check] | [layer and file, from the plan] |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | [The system MUST ...] |

## 4. Non-goals

- [Copy from the brief, and add any found here.]

## 5. Edge cases

- [What happens when ...?]

## 6. Open questions

At most three. Each one blocks the plan until the project lead answers.

- [NEEDS CLARIFICATION: question]

## 7. Read next

- [Plan](plan.md): the design and the test strategy.
