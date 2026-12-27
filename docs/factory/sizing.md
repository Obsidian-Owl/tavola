# Slice size

> **Summary**
> - **What:** how a brief forecasts the size of a slice, and the log of forecast against actual for each merged slice.
> - **Who:** the agents that write briefs, plans and verify reports, and the project lead, who approves each brief.
> - **Decision:** the appetite limits code and config only. A forecast also sizes tests, test data and review fixes, from the closest finished slice (U52).

**Status:** current. **Read next:** [factory §2](README.md#2-lanes), [guardrails §2.1](guardrails.md#21-size-the-work-scope-step).

## 1. What each class counts

Each class counts changed lines, added and deleted, outside the paths that [factory §2](README.md#2-lanes) leaves out. The first match in this table wins.

| Class | Paths | In the appetite |
|---|---|---|
| Test data | Files under a `cases/`, `examples/`, `fixtures/` or `samples/` folder, and JSON, Markdown, HTML, SVG or text files under a `test/` or `tests/` folder. A `tsconfig.json` there is a test. | No |
| Tests | Files named `*.test.*` or `*.spec.*`, and other files under a `test/`, `tests/` or `scenarios/` folder | No |
| Code and config | Every other counted file | Yes |

Tests and test data still appear in the forecast and in the verify report. Their size is not a measure of their worth.

## 2. Forecast steps

The brief writes the forecast, and the plan checks it against the spec.

1. **Pick the closest slice.** Choose the finished slice in the [log](#3-log) most like this one: the same package, lane or kind of work.
2. **Size the code and config.** Scale the closest slice's code and config by the parts and scenarios of this one. The appetite is this number, rounded up.
3. **Size the tests.** Multiply the code and config by the closest slice's ratio of tests to code. A slice with little code, such as a factory guard, has a high ratio.
4. **Size the test data.** Count the cases or examples that the slice needs, times their usual length.
5. **Add review fixes.** Add 30% of the sum of steps 2 to 4. Reviews add about that much, and most of it is tests.

The brief states the forecast as four numbers and their total, and names the closest slice.

## 3. Log

The verify report counts each class. The pull request of each slice adds its row here before it merges. The first nine rows were measured on the squash commits of December 2026. Review growth compares the branch just before the first review with the merge. A slice in review shows pending.

| Slice | Feature folder | Appetite | Code and config | Tests | Test data | Total | Review growth |
|---|---|---|---|---|---|---|---|
| SL-50 | [001-name-checks](../../features/001-name-checks/brief.md#1-problem) | 1,200 | 1,138 | 666 | 0 | 1,804 | 15% |
| SL-51 | [002-name-fixes](../../features/002-name-fixes/brief.md#1-problem) | 400 | 417 | 694 | 0 | 1,111 | 76% |
| Harness guards | [003-harness-guards](../../features/003-harness-guards/brief.md#1-problem) | 350 | 192 | 491 | 0 | 683 | 49% |
| SL-01 | [004-end-to-end-skeleton](../../features/004-end-to-end-skeleton/brief.md#1-problem) | 300 | 152 | 155 | 0 | 307 | 9% |
| SL-52 | [005-spec-risk-class](../../features/005-spec-risk-class/brief.md#1-problem) | 150 | 23 | 94 | 0 | 117 | 139% |
| SL-53 | [006-antigravity-harness](../../features/006-antigravity-harness/brief.md#1-problem) | 300 | 27 | 304 | 0 | 331 | 26% |
| SL-02 | [007-conformance-harness](../../features/007-conformance-harness/brief.md#1-problem) | 450 | 583 | 370 | 0 | 953 | 20% |
| SL-03 | [008-schemas-and-tree-types](../../features/008-schemas-and-tree-types/brief.md#1-problem) | 450 | 222 | 325 | 184 | 731 | 23% |
| SL-16 | [009-frame-sandbox](../../features/009-frame-sandbox/brief.md#1-problem) | 900 | 572 | 383 | 25 | 980 | 39% |
| SL-56 | [015-estimation-rubric](../../features/015-estimation-rubric/brief.md#1-problem) | 60 | 17 | 0 | 0 | 17 | pending |

The appetites of these nine rows counted tests too, under U36. From SL-56 on, the appetite counts code and config only.

## 4. Review of the rubric

After ten more rows, check the 30% allowance and the class rules against the log. Record a change as an owner decision that amends U52.
