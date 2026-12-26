# Spec quality checklist: harness guards

> **Summary**
> - **What:** the quality check of the harness guards spec before the plan.
> - **Who:** the project lead and the session that writes the plan.
> - **Decision:** the spec is ready for the plan.

**Status:** current. **Read next:** [spec](../spec.md#2-scenarios), [brief](../brief.md#1-problem).

**Created:** 2026-12-16.

## Content quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- The users of this feature are agents and the project lead, and the product is a factory tool. So the spec names the hook inputs, the commands and the settings files. These are the user's interface, not a design choice. Spec 001 does the same. The plan chooses the design.
- The Tavola preset template has no success criteria section. The Then column of each scenario and the rules FR-003 to FR-005 are the measurable outcomes.
- FR-008 has no layer 3 test, because only a live OpenCode server loads the plugin. S-002 proves the guard input that the plugin sends. The verify step checks the plugin in a live OpenCode session.
- Validation: one pass, all items pass.
