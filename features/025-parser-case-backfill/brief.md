# Brief: parser case back-fill

> **Summary**
> - **What:** the parser cases miss most rules of the specification, no case can prove which rule it tests, and no tool turns specification examples into cases.
> - **Who:** each implementation that runs the suite, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 350 changed lines of code and config for SL-66. Three case slices follow, SL-68 to SL-70, with no code.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [goal results §2](../../docs/architecture/goal-results.md#2-case-targets), [conformance case format](../../docs/spec/conformance.md#1-specification-example).

## 1. Problem

The [M1 exit](../../docs/architecture/roadmap.md#21-milestone-exit-criteria) needs 400 parser cases. On `main` at e6f6d2b, `conformance/cases/` holds 76. SL-66 owns 284 of the 324 still missing, and SL-59 owns the 40 id cases. Areas such as Tavola YAML and limits have no case at all.

The count is not the real gap. The suite is the only proof that a Go, Python or browser parser gets, so it must find faults alone.

- **Rules with no case.** The 49 `syn` cases cite `R-SYN-001` to `R-SYN-009`, and no spec file defines them. Each id covers a whole area, so the [coverage run](../../docs/architecture/implementation.md#43-language-policy) cannot say which rule has no case.
- **Mutants that survive.** With the conformance cases as the only test, a mutation run kills 53% of the 4,038 mutants of `@tavola/core`. It kills 73% in `blocks/`, 63% in `parse/` and 37% in `yaml/`. The run on 28 December 2026 could not reach `@tavola/assets`, because the Node adapter loads its built code.
- **No examples.** The M0 exit needs 150 specification examples, and `tools/spec-extract` does not exist.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-66 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)), then SL-68, SL-69 and SL-70 |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): five scenarios, no change to the CALM model |
| Appetite | 350 changed lines of code and config for SL-66. The case slices have no code. |
| Forecast | SL-66: 350 code and config, 210 tests, 300 test data and 260 review fixes: 1,120 in total. Closest slice: SL-02, the conformance harness ([slice size](../../docs/factory/sizing.md#2-forecast-steps)). Each case slice: about 100 cases, about 2,500 lines of examples and 750 review fixes. |
| Risk class | high: `docs/spec/` and `mise.toml` |

The work is too large for one reviewable pull request, so this brief splits it into four slices.

| Slice | Content | Cases |
|---|---|---|
| SL-66 | One `R-SYN` id for each normative rule, in requirement tables in `docs/spec/`, numbered by grammar section from `R-SYN-100` (SL-59 takes `R-SYN-5NN`). The undefined ids `R-SYN-001` to `R-SYN-009` stay unused. The 49 `syn` cases move to the new ids. `tools/spec-extract` writes each `example` fence as a case, and CI fails when a written case is stale. The coverage run fails when a case names an unknown id, or a rule with no case is missing from a gap list. An id joins the gap list only in the change that adds its table row. A cases-only mutation set joins `factory mutation`. | 0 new |
| SL-68 | Body: base syntax, alerts, footnotes, raw HTML and reserved containers | about 98 |
| SL-69 | Encoding, mode, front matter, version line and Tavola YAML | about 106 |
| SL-70 | Rich blocks, assets and limits. The gap list ends with only the rules that need the validator. | about 80 |

How the cases find real faults:

- **From the spec, not the parser.** Most cases are `example` fences in `docs/spec/examples/`, one file for each area, so a reviewer reads the rule beside its example. The author writes the expected tree and diagnostics from the rule, then runs the parser. Hand-written JSON cases keep to exact bytes, assets, limits and attacks.
- **Each case has a target.** A case aims at a rule with no case, a boundary, such as 32 or 33 nesting levels, or a named survivor. A case that hits none of these is dropped.
- **Measured by mutants.** Each pull request reports the cases-only mutation score before and after, by file. The target is 80% for `@tavola/core` and `@tavola/assets` after SL-70, the M2 figure of ENG-10. It lists each survivor that remains as equivalent, or outside the parser. The [goal results](../../docs/architecture/goal-results.md#1-results) log the score.
- **Faults go to the project lead.** When the parser breaks a rule, the case stays out of the merge, and an issue holds it. The project lead chooses the fix on a card. An unclear rule becomes open item O56.

## 3. Non-goals

- No change to the parser. A fault becomes an issue and a separate fix.
- No `syn-id` cases and no id rules: SL-59 owns them.
- No cases for SL-62 layout blocks: SL-62 brings its own.
- No validator cases. Rules that only the validator reports wait for SL-27.
- No Chromium run of the cases ([O53](../../docs/architecture/open-items.md)).

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| Restating format rules as requirements | The same rule in two files | The requirement table is the one home. Format rows that state the same rule link it. |
| Limit cases need inputs of up to 32 MiB | The repository grows | A case MAY give an input as text that the harness repeats. Adapters still get plain text (U73). |
| SL-59 changes heading trees | Heading cases break | Cases match as subsets, and none expects an id comment node |
| A mismatch is read as a parser fault | Expected results drift to what the parser prints | The rule text is the only source. The reviewer checks each case against its rule. |
| 2,500 lines of examples for each case slice | A long review | Examples sit beside their rules, and the written JSON is marked as generated |

## 5. Approval

The project lead approved the brief as drafted, with its four slices, on 28 December 2026. The same day, the project lead chose a generated input in the case format for large inputs (U73). Next: `/speckit-specify`.
