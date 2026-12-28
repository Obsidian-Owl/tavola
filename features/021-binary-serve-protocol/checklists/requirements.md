# Specification quality checklist: binary and serve protocol

> **Summary**
> - **What:** the quality checks of the SL-13 spec before the plan.
> - **Who:** the session that writes the plan, and the project lead.
> - **Decision:** each item passes. The project lead chose the `bytes` member and the SL-60 split.

**Status:** current. **Read next:** [spec](../spec.md#2-scenarios).

## Content quality

- [x] Each scenario states observable output, not code structure.
- [x] Each rule links the home of its fact.
- [x] All sections of the template are complete.

## Completeness

- [x] No open question remains.
- [x] Each rule is testable, and a scenario or the CI job of FR-011 covers it.
- [x] The edge cases and the non-goals bound the scope.
- [x] The need SL-09 is done.

## Readiness

- [x] Each scenario has a layer 3 test.
- [x] The spec stays inside the brief and its non-goals.
