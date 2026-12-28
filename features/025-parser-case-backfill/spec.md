# Spec: parser case back-fill tools and requirement ids

> **Summary**
> - **What:** each normative parser rule gets an `R-SYN` id. `tools/spec-extract` writes each specification example as a case. A coverage run checks that each rule has a case. A case can give a large input as repeated text.
> - **Who:** each implementation that runs the suite, the case slices SL-68 to SL-70, and the project lead, who reviews this spec.
> - **Decision:** a rule with no case fails CI unless the gap list holds it. An id joins the gap list only as [conformance §2](../../docs/spec/conformance.md#2-conformance-case) allows. Extracted cases are written files that CI keeps current (U73).

**Status:** current. **Read next:** [brief](brief.md#1-problem), [conformance case format](../../docs/spec/conformance.md#1-specification-example), [goal results §2](../../docs/architecture/goal-results.md#2-case-targets).

## 1. Journey

```mermaid
journey
  accTitle: A rule gets its first case
  accDescr: A case slice writes an example beside its rule in the specification. It runs the extract command, which writes the case. It removes the rule from the gap list, and the coverage run passes. The mutation run on the cases alone shows the new kills.
  title A rule gets its first case
  section Pull request
    Write an example beside the rule: 4: Agent
    Run spec-extract: 4: Agent
    Remove the rule from the gap list: 4: Agent
    The coverage run passes: 5: Agent
    Report the cases-only mutation score: 4: Agent
  section Review
    Read each example beside its rule: 5: Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each test runs the tools on a fixture copy, except S-007, which reads the repository.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A spec file with two `example` fences: one with a tab marker and a nested code fence, one with a file name and diagnostics | A user runs `spec-extract` | Two case files exist, under the area folder of each id. Each holds the exact input bytes, the tree, the diagnostics and the `source` path. A second run changes no byte. | 3, from the plan |
| S-002 | A written case that a person edited, an example whose text changed, and a case whose example was removed | A user runs `spec-extract --check`, then `spec-extract`, then `--check` again | The first check names each of the three files and the command that fixes them, and exits non-zero. After the write, the second check passes and the orphan case is gone. | 3, from the plan |
| S-003 | Four broken examples: a missing section, a tree that is not JSON, an unknown info member, and the id of a hand-written case | A user runs `spec-extract` | It stops with the spec file, the line and the fault of each, and writes no case. | 3, from the plan |
| S-004 | Requirement tables with four ids, cases for two of them, and a gap list | A user runs the coverage run | It reports four faults, and each one fails the run. An id has no case and is not in the gap list. A gap id has a case. A gap id has no table row. A case names an undefined id. With these fixed, the run passes. Against a base, a covered id that moves into the gap list fails the run. | 3, from the plan |
| S-005 | A case whose input repeats a 3-byte text 100,000 times after a header, and a case whose parts go over the size cap | The harness runs the cases | The adapter gets the exact 300,000 repeated bytes after the header. The run stops on the second case, and names its file and the cap. | 3, from the plan |
| S-006 | A git copy of the repository | A user runs `factory mutation --set cases` on the PNG and JPEG lines of the magic bytes check of `@tavola/assets` | Stryker makes mutants there, and the `pkg` cases kill at least one. So the mutants of the asset source reach the cases. With a change in the copy, the command refuses to start. If the run leaves a change, the command fails. | 3, from the plan |
| S-007 | The repository | A user runs the coverage run and `spec-extract --check` | Both pass. Each `R-SYN` id sits in the range of its area in FR-002, and no case cites `R-SYN-001` to `R-SYN-009`. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | Each normative parser rule of the format MUST have one requirement id in a requirement table in `docs/spec/`. A table row MUST start with the id, then the rule in BCP 14 words. |
| FR-002 | `R-SYN` ids MUST be numbered by area. `1NN` is base syntax, `2NN` file regions and encoding, and `3NN` front matter and version. `4NN` is rich blocks, `5NN` ids (SL-59) and `6NN` reserved containers. `7NN` is common rules and raw HTML, `8NN` Tavola YAML and `9NN` limits. `R-SYN-001` to `R-SYN-009` MUST stay unused. |
| FR-003 | The 49 `syn` cases on `main` MUST each name the id of the one rule that they test. A case that tests more than one rule names its main rule. |
| FR-004 | The requirement row MUST be the home of its rule ([STANDARD §4](../../docs/STANDARD.md#4-one-fact-one-place)). Format MUST link the requirement tables of the grammar. |
| FR-005 | `spec-extract` MUST read each `example` fence in `docs/spec/`. The info string MUST give `id=` and `requirement=`. It MAY give `classes=`, with `parser` as the default, and `file=`, with `case.tavola.md` as the default. |
| FR-006 | In the input of an example, `→` MUST stand for a tab. Each input line MUST end with an LF. |
| FR-007 | `spec-extract` MUST write `conformance/cases/<AREA>/<ID>.json`, where the area is the first part of the id. Each written case MUST hold a `source` member with the spec file path. It MUST remove a case with a `source` that no example writes. |
| FR-008 | `spec-extract --check` MUST fail on a written case that differs from its example, or that no example writes, and MUST name `mise run spec:extract`. |
| FR-009 | The coverage run MUST fail on four faults. An id has no case and the gap list lacks it. A gap id has a case. A gap id has no table row. A case names an id with no table row. With a base, it MUST also fail when an id that the base defined joins the gap list. The change that first adds the gap list MAY list such ids. |
| FR-010 | A case input MAY be `{"parts", "fileName"}`. Each part holds `text` and an optional whole `times` of 1 or more. The harness MUST send the parts in order as one byte string. A total over 40 MiB MUST stop the run. |
| FR-011 | `factory mutation --set cases` MUST mutate the sources of `@tavola/core` and `@tavola/assets`, and MUST run only the conformance suite. It mutates the source in place, so it MUST refuse to start or end with a change in the repository. |
| FR-012 | CI MUST run `spec-extract --check` and the coverage run in each pull request. |

## 4. Non-goals

The [brief](brief.md#3-non-goals) lists the non-goals: no parser change, no `syn-id` cases, no SL-62 cases, no validator cases and no Chromium run. This slice also writes no new case. SL-68 to SL-70 write them. The CI mutation job keeps its `all` set.

## 5. Edge cases

- An example input holds a line with one `.`. It cannot, so such an input is a hand-written case.
- An example input holds `→` as a character. It cannot, so such an input is a hand-written case.
- An input with no final line end, a CR or invalid UTF-8 is a hand-written case.
- A written case and a hand-written case share an id. `spec-extract` stops, as for any repeated id.
- SL-59 adds `R-SYN-5NN` ids. Its pull request adds a case for each, or adds them to the gap list.

## 6. Open questions

None. The project lead approved the split and chose the generated input on 28 December 2026 (U73).

## 7. Read next

- [Plan](plan.md): the design and the test strategy.
