# Specification quality checklist: the validator and `tavola check`

> **Summary**
> - **What:** the quality checks of the SL-27 spec before the plan.
> - **Who:** the session that writes the plan, and the project lead.
> - **Decision:** each item passes. The project lead chose the split (U78) and left `syntax.block-unknown-newer` for O49.

**Status:** current. **Read next:** [spec](../spec.md#2-scenarios).

## Content quality

- [x] Each scenario states observable output, not code structure.
- [x] Each rule links the home of its fact.
- [x] All sections of the template are complete.

## Completeness

- [x] No open question remains.
- [x] Each rule is testable, and a scenario covers it.
- [x] The edge cases and the non-goals bound the scope.
- [x] The needs SL-10, SL-13, SL-55 and SL-59 are done.

## Readiness

- [x] Each scenario has a layer 3 test.
- [x] The spec stays inside the brief and its non-goals.
