# Plan: goal tracker and parser case targets

> **Summary**
> - **What:** add `goals.ts` and a `factory goals` command to `tools/factory`, a `mise` task, goal results and the generated tracker page.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** the command reads Markdown tables with its own checked reader and writes one page. `factory check` compares that page with a fresh render.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

`goals.ts` holds pure functions. `loadGoalInputs(root)` reads five sources: the traceability §1 table, the pins §11 table, the experiments tables, goal results and the case files. `renderGoalTracker(inputs)` returns the page text. No function reads the clock, so the output depends on the input files only (FR-007).

Proof ids come from each proof cell, by the pattern `[A-Z]+(-[A-Z]+)?-[0-9]+`. A result belongs to a row when its proof id is one of the row's ids. The latest result is the last row with the newest date. The trend compares the verdicts of the two newest results of the same proof id and measure (FR-005).

The case count reads `conformance/cases/**/*.json`. It counts a file whose `classes` holds `parser`, under the area with the longest prefix of its `id`. A case with no area counts under "Other".

`factory goals` writes the page. `factory check` renders it again and reports a problem when the file differs or is missing (FR-008). The check runs only where goal results exist, so the fixtures of other factory tests need no goal files. `mise run factory:goals` runs the command. `ci-ok` already runs `factory:check`, so no CI change is needed.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The goals command reads traceability, pins section 11, the experiments, goal results and the case files. It writes the goal tracker page. The factory check renders the page again and compares it with the file.
  T["traceability §1"] --> G["factory goals"]
  P["pins §11"] --> G
  E["experiments §1"] --> G
  R["goal-results.md"] --> G
  C["conformance/cases"] --> G
  G --> O["goal-tracker.md"]
  O --> K["factory check"]
```

| Item | Value |
|---|---|
| CALM change | None. `tools/**` is outside the model. |
| Decision records | U67: goal results is the one home of each measured result, a result pull request adds its row, and the case targets live in its §2. |
| Impact | `tools/factory/src/goals.ts`, `cli.ts`, `tools/factory/test/`. `mise.toml`. New `docs/architecture/goal-results.md` and `goal-tracker.md`. `tools/factory/src/lexicon.ts`, which now exports `cellsOf`. A STANDARD §4 home row, no docs index row (T006), two glossary rows, U67, the size log and the roadmap rows of SL-61 and SL-66. |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/goal-tracker.test.ts`: a fixture copy of the five sources; runs `factory goals` and reads the rows of the page |
| S-002 | 3 | The same file: changes the page, runs `factory check`, then runs `factory goals` and `factory check` again |
| S-003 | 3 | The same file: three areas of case files and one case with no area; reads the case table of the page |

Unit tests in `tools/factory/test/goals.test.ts` guard the proof id pattern, the trend order, the longest prefix and the table errors of FR-009.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `goals.ts` and `factory goals` | S-001, S-003 | A hand-written page: it goes stale, and nothing checks it |
| Stale page check in `factory check` | S-002 | A new CI job: `factory check` already runs in `ci-ok` |
| `buildTableRows` in `goals.ts` | FR-009 | `tableRows` in `lexicon.ts`: it has no column check, no cell count check and no line numbers, and its callers need none. Both share `cellsOf`. |
| `loadParserCases` in `goals.ts` | S-003 | `loadCases` in `tools/conformance/src/case.ts`: importing it ties the factory tool to the conformance tool. The tracker needs only the id and the classes, and it stops on a case with no string id. CI runs the full case checks. |
| `goal-results.md` | S-001, FR-001 | Results in the traceability Status column: that column holds a design state, not a dated value with a trend |

No new dependency, package or config option.

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `factory goals`, `factory:goals` (command and task) | Goal tracker | `factory:check`, `factory:names`: the `area:name` form |
| `goal-tracker.md`, `goal-tracker.test.ts`, `goals.ts` | Goal tracker | "Scorecard" means OpenSSF Scorecard (engineering §7) |
| `goal-results.md` | Goal result | "Report" means an experiment report, the evidence of a result |
| `meets`, `partly`, `misses`, `baseline` (verdicts) | Goal result | The verdict words of the experiment reports |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One module, one command, no new CI job. |
| Anti-abstraction: the framework directly | Pass. It reuses `cellsOf` from `lexicon.ts`. |
| Appetite: forecast of code and config | Warning: 396 of 300, or 1.3 times the appetite. `goals.ts` is 383 lines after formatting, because each table needs a reader with errors that name the row (FR-009). The simplest cut considered was to drop §4 of the page, "Other results", which saves about 15 lines and hides the ENG-10 score. Tests are 331 lines. |

## 7. Read next

- [Tasks](tasks.md): the ordered tasks and the test map.
