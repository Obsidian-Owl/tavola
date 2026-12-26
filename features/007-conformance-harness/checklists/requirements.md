# Spec quality checklist: conformance harness

> **Summary**
> - **What:** the quality checks of the SL-02 spec before the plan.
> - **Who:** the session that writes the plan, and the project lead.
> - **Decision:** each item passes, except the two choices that wait on the project lead.

**Status:** current. **Read next:** [spec](../spec.md#2-scenarios), [brief](../brief.md#1-problem).

## Content quality

- [x] The spec names tools only where the slice outcome names them: the Node adapter, `mise` and `ci-ok`.
- [x] Each section of the template has content.
- [x] The spec stays inside the lane and the non-goals of the brief.

## Completeness

- [ ] No open question remains. Two choices wait on the project lead, and the spec follows the recommended option of each.
- [x] Each rule is testable, and each scenario has one test layer.
- [x] Three scenarios, within the Small lane.
- [x] The edge cases cover an empty suite, no claimed class, a duplicate id, an unknown class and standard error.
- [x] The non-goals bound the scope, and name the later slice where the roadmap gives one.

## Readiness

- [x] Each scenario proves one part of the brief.
- [x] The spec fits on one page.
