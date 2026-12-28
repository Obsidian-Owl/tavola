# Plan: parser case back-fill tools and requirement ids

> **Summary**
> - **What:** requirement tables in the grammar, a fence reader in `tools/spec-extract`, a coverage command and a `parts` input in `tools/conformance`, and a `cases` mutation set.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** the `R-SYN` tables live in the grammar, beside the rules they number. Written cases carry a `source` member, so the tools tell them from hand-written cases.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

The grammar is already the home of the parser rules, so each of its sections gains a requirement table. A numbered rule list or rule table becomes a requirement table in place, so each rule keeps one home. Two new sections hold base syntax and limits, and link format §2 and pins §10 for the values. Format links the tables (FR-004).

`tools/spec-extract` is a small TypeScript package with no dependency. It scans each Markdown file of `docs/spec/` line by line, and tracks every code fence, so an `example` fence inside a `text` fence stays text. It writes one JSON case for each example, in a fixed member order. Biome then formats the cases as it formats every JSON file, so a second run changes no byte.

The coverage run is a new `coverage` command of the conformance harness. It reads the requirement rows of `docs/spec/`, the cases and `conformance/requirement-gaps.json`. The harness reader gains the `parts` input form of U73.

The `cases` mutation set runs the conformance suite alone. `@tavola/assets` gains a `tavola-source` export condition, which points at its source, and the set runs Node with that condition. The set also mutates in place. A Stryker sandbox links each package `node_modules` back to the repository, so a sandbox copy of the asset source never loads.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Files that this change touches
  accDescr: Spec-extract reads the examples in the spec and writes cases. The coverage command reads the requirement tables, the cases and the gap list. The harness reads the cases, including parts inputs. The cases mutation set runs the harness on the core and asset sources.
  SPEC["docs/spec requirement tables and examples"] --> EX["tools/spec-extract"]
  EX --> CASES["conformance/cases"]
  SPEC --> COV["conformance coverage"]
  CASES --> COV
  GAPS["requirement-gaps.json"] --> COV
  CASES --> RUN["conformance run"]
  MUT["factory mutation --set cases"] --> RUN
  RUN --> SRC["core and assets sources"]
```

| Item | Value |
|---|---|
| CALM change | none: `tools/**` is outside the model, and no package connection changes |
| Decision records | U73 |
| Impact | `tools/conformance/src/case.ts` changes the case reader of every adapter run |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001, S-002, S-003 | 3 | `tools/factory/test/scenarios/spec-extract.test.ts` |
| S-004, S-007 | 3 | `tools/factory/test/scenarios/requirement-coverage.test.ts` |
| S-005 | 3 | `tools/factory/test/scenarios/conformance-harness.test.ts` (a new test in the 007 file goes in the red commit) |
| S-006 | 3 | `tools/factory/test/scenarios/mutation-cases.test.ts` |

Each test copies a fixture into a temporary folder and runs the command as a program. S-007 reads the repository, so it fails until the tables and the case ids exist.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `source` member in written cases | S-002 | A separate folder for written cases. The case path rule of conformance §2 names one folder for each area. |
| `tavola-source` export condition | S-006 | Build the assets before each mutant. That adds about 3 seconds to each of 4,500 mutants. |
| `inPlace` in the cases set | S-006 | A sandbox, as the other sets use. Its package links reach the source in the repository, so no asset mutant ran (seen on 28 December 2026). |
| `requirement-gaps.json` | S-004 | No gap list. Then this slice must write a case for every rule at once, which is the work of three slices. |
| `--base` of the coverage run | S-004 | A rule that the gap list only shrinks, checked by review. A pull request could then delete a case and list its rule, and CI would pass. |
| `tools/spec-extract` package ([pins §7](../../docs/architecture/pins.md#7-tools)) | S-001, S-002, S-003 | An `extract` command in `tools/conformance`. The harness runs cases and must not write them, and the pins name a separate tool. |
| Tree check before and after an in-place run | S-006 | A check of the source folders only. Stryker also writes outside them, so a run that a signal stops could leave changes that the check misses. |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `findExamples` | Specification example | none |
| `buildExampleCase` | Specification example, Conformance case | none |
| `findCoverageProblems` | Requirement coverage | `findSchemaMismatches` |
| `loadRequirementIds`, `loadGapIds` | Requirement ids, Gap list | `loadCases` |
| `findJoinedGaps` | Gap list | `findCoverageProblems` |
| `findTreeChanges` | Mutation test set | `changedFiles` |
| Gap list | new glossary row: the ids with no case yet | none |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | pass: the area folder comes from the id, with no config |
| Anti-abstraction: the framework directly, one model for each concept | pass: one case model, in `case.ts`. `spec-extract` writes the same shape, and the harness loads each written case through `case.ts` in CI. |
| Appetite: forecast of code and config | Forecast 350 of 350. Built: 570 (1.6 times) before review, because the fence scanner, the formatter call and the problem reports of `spec-extract` took 337. At the head after three review rounds: 749 (2.1 times), with the gap list, the base check of the coverage run, the in-place guard and the output path check of `spec-extract`. Over twice the appetite, so the size goes to the project lead ([factory §2](../../docs/factory/README.md#2-lanes)). The simplest cut considered was examples with no nested fences and no biome call. It was not taken: grammar examples hold fences, and biome would flag every written case. Tests 472, test data 303 (requirement rows and case ids). |
| Cases-only mutation score, 28 December 2026 | 56.6% of 4,574 mutants: `@tavola/core` 53.2% of 4,038, `@tavola/assets` 82.1% of 536. The YAML files score 27% to 44%. SL-68 to SL-70 report against this baseline. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
