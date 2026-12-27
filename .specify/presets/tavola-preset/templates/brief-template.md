# Brief: [SHORT NAME]

> **Summary**
> - **What:** [the problem in one line]
> - **Who:** [the user who has the problem, and the project lead who approves this brief]
> - **Decision:** [the lane and the appetite that the project lead approves]

**Status:** draft. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes).

## 1. Problem

[Two to four sentences: what goes wrong today, for whom, and how we know.]

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | [the `SL-` id, or none] ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | [Fix, Small, Feature or Experiment] ([factory §2](../../docs/factory/README.md#2-lanes)) |
| Appetite | [the target for changed lines of code and config, such as 300: a guide, not a gate] |
| Forecast | [code and config, tests, test data and review fixes, with their total and the closest finished slice] ([slice size](../../docs/factory/sizing.md#2-forecast-steps)) |
| Risk class | [high, medium or low, from the paths that the change touches] |

## 3. Non-goals

- [A thing that this change does not do.]

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| [risk] | [what goes wrong] | [what we do] |

## 5. Next step

The project lead approves the lane and the appetite. Then run `/speckit-specify`.
