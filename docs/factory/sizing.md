# Slice size

> **Summary**
> - **What:** how a brief forecasts the size of a slice, and how each slice records its size.
> - **Who:** the agents that write briefs, plans and verify reports, and the project lead, who approves each brief.
> - **Decision:** the appetite limits code and config only. A forecast also sizes tests, test data and review fixes, from the closest finished slice (U52).

**Status:** current. **Read next:** [factory §2](README.md#2-lanes), [guardrails §2.1](guardrails.md#21-size-the-work-scope-step).

## 1. What each class counts

Each class counts changed lines, added and deleted, outside the paths that [factory §2](README.md#2-lanes) leaves out. The first match in this table wins.

| Class | Paths | In the appetite |
|---|---|---|
| Test data | Files under a `cases/`, `examples/`, `fixtures/` or `samples/` folder. Data files under a `test/` or `tests/` folder: JSON, Markdown, HTML, SVG or text, but not `tsconfig.json`. | No |
| Tests | Files named `*.test.*` or `*.spec.*`, and other files under a `test/`, `tests/` or `scenarios/` folder | No |
| Code and config | Every other counted file | Yes |

Tests and test data still appear in the forecast and in the verify report. Their size is not a measure of their worth.

## 2. Forecast steps

The brief writes the forecast, and the plan checks it against the spec.

1. **Pick the closest slice.** Choose the finished slice in the [size log](../architecture/size-log.md#1-rows) most like this one: the same package, lane or kind of work.
2. **Size the code and config.** Scale the closest slice's code and config by the parts and scenarios of this one. The appetite is this number, rounded up.
3. **Size the tests.** Multiply the code and config by the closest slice's ratio of tests to code. A slice with little code, such as a factory guard, has a high ratio.
4. **Size the test data.** Count the cases or examples that the slice needs, times their usual length.
5. **Add review fixes.** Add 30% of the sum of steps 2 to 4. Reviews add about that much, and most of it is tests.

The brief states the forecast as four numbers and their total, and names the closest slice.

## 3. Size log

The [size log](../architecture/size-log.md#1-rows) holds each slice's appetite, its forecast without review fixes and its size before review. It lives outside `docs/factory/`, so a new row stays low risk.

## 4. Review of the rubric

After ten more rows, measure review growth from git history: the merged size against the logged size. Check the 30% allowance and the class rules against it. Record a change as an owner decision that amends U52.
