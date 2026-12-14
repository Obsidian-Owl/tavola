# Spec: name checks

> **Summary**
> - **What:** scripts check the name rules of [names §7](../../docs/factory/names.md#7-checks), so a bad name fails before review.
> - **Who:** each agent and person who adds code, files or commits, and the project lead, who reviews this spec.
> - **Decision:** `factory:names` reports each name fault with its file, line, rule and fix. A ratchet in `ci-ok` fails only new faults.

**Status:** current. **Read next:** [brief](brief.md#1-problem), the plan (`plan.md`, next step).

## 1. Journey

```mermaid
journey
  accTitle: An agent adds a name
  accDescr: The agent searches for a term and reuses a name. It edits a file, and the hook reports a bad name at once. The agent fixes the name. CI runs the same check with the ratchet, and only new faults fail.
  title An agent adds a name
  section Before the code
    Search the term with factory:names TERM: 4: Agent
    Check the Names table of the plan: 4: Agent
  section Edit
    Edit a file: 3: Agent
    Hook reports a bad name on that file: 3: Agent
    Fix the name: 4: Agent
  section Pull request
    ci-ok runs every name check with the ratchet: 5: Agent, Reviewer
```

## 2. Scenarios

Each scenario has a layer 3 integration test. It runs the real command on a fixture folder under `tools/factory/test/scenarios/` ([answer 2](#6-answers)).

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A TypeScript file that obeys every rule of names §2 to §5 | A user runs `mise run factory:names` on it | The command exits 0 and prints no fault | 3, from the plan |
| S-002 | A TypeScript file with a type `parse_tree` and a module constant `maxBytes` | A user runs `factory:names` | One fault for each name, each with the file, line, rule (§5.1) and the name in the right case | 3, from the plan |
| S-003 | A function `handleBlock`, and a `check*` function outside `tools/factory` | A user runs `factory:names` | Two faults that cite §3. Each tells the user to use a verb of the lexicon. | 3, from the plan |
| S-004 | Names `docView`, `cfg`, `data` and a synonym of a glossary term | A user runs `factory:names` | Four faults that cite §4 or §2. A banned word or a synonym gives its replacement, such as `documentView` | 3, from the plan |
| S-005 | A doc `docs/DeliveryRoadmap.md` and a folder `review_runner` | A user runs `factory:names` | Two faults that cite §5.3 and the glob table row that each breaks | 3, from the plan |
| S-006 | A front matter schema key `slideLevel`, and a developer contract key `byteStart` | A user runs `factory:names` | One fault for `slideLevel` that cites §5.2. No fault for `byteStart`. | 3, from the plan |
| S-007 | Commits `Added stuff` and `fix(factory): drop the empty row` since the base | A user runs `factory:names --commits` | One fault for the first commit that cites §5.3. No fault for the second. | 3, from the plan |
| S-008 | Code with the symbols `parseDocument` and `DocumentView` | A user runs `factory:names document` | A list of both symbols, each with its kind, file and line | 3, from the plan |
| S-009 | A baseline of 5 faults, and a change that adds 1 new fault | `ci-ok` runs the name checks | The check fails and names only the new fault | 3, from the plan |
| S-010 | A baseline of 5 faults, and a change that removes 1 | `ci-ok` runs the name checks | The check passes and tells the user to lower the baseline to 4 | 3, from the plan |
| S-011 | A file `ThemeFile.ts` with a callback parameter `f` | A user runs `mise run lint` | Lint fails with `unicorn/filename-case` and `id-length` | 3, from the plan |
| S-012 | An agent edits one file, and adds a name `getInfo` | The `PostToolUse` hook runs | The agent gets the fault for that file only, within the time budget of FR-009 | 3, from the plan |
| S-013 | A plan with a Names row for a word that has no glossary row | `/speckit-analyze` runs its Names check | A critical finding names the row and the missing glossary word | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `factory:names` MUST check each rule of names §7 that the brief lists. |
| FR-002 | Each fault MUST give the file, the line, the rule id, such as `names §5.1`, the name and a fix. |
| FR-003 | The word check MUST split each identifier into words, and read the allowed short forms from glossary §5. |
| FR-004 | The path check MUST read its glob table from `tools/factory/factory.config.json` (U30). |
| FR-005 | The format key check MUST read each schema in `docs/spec/schemas/` and `schemas/`. |
| FR-006 | `factory:names TERM` MUST list each symbol whose words hold TERM, with its kind, file and line. |
| FR-007 | `ci-ok` MUST fail when the count of faults for any rule is above the baseline. It MUST pass, with advice, when the count is below. |
| FR-008 | The baseline MUST be a committed file. Each change to it MUST show in the diff of the pull request. |
| FR-009 | The hook MUST check only the edited file, in 2 seconds or less for a file of 1,000 lines. |
| FR-010 | The checks MUST add no new dependency except `oxc-parser`, the TypeScript parser (U30, U32, U37). |
| FR-011 | `/speckit-analyze` MUST run the Names check on `plan.md` through `factory:names`, not by a model's reading. |
| FR-012 | When this slice merges, each SL-50 row of names §7 MUST show the status "Active". |
| FR-013 | The synonym list MUST be a glossary table that gives each synonym and its term. `factory:names` MUST read it there ([answer 1](#6-answers)). |
| FR-014 | The trace matrix MUST find the scenario tests of `tools/factory/test/scenarios/` as layer 3 tests. |

## 4. Non-goals

- No fix of the current faults. SL-51 clears the baseline to zero.
- No Go or Python name checks. SL-14 and SL-15 add them.
- No exemplar module, no new dependency except `oxc-parser` (U37), and no change to the rules of names §2 to §5.
- No check of the meaning of a name. The `review-docs` agent keeps that job.
- No check of branch names. The agent platform sets them (§5.3).

## 5. Edge cases

- A name that is the key of an external standard, such as DTCG `colorSpace`, gets no fault (§5.2).
- A generated file, a fixture of a bad name or a file under `docs/archive/` gets no fault. The glob table lists each exclusion.
- A word inside a quoted string or a comment gets no fault. Only names count.
- A merge commit or a revert commit that Git writes gets no commit fault.
- The hook gets a file that does not parse. It reports nothing and does not stop the agent. CI still runs the full check.
- A rename removes one fault and adds another. The count stays the same, so the ratchet passes. The test of S-009 counts by rule, not in total.

## 6. Answers

The project lead answered these questions on 14 December 2026. No question is open.

1. The synonym list is a new glossary table, "Synonyms not used in code". Each row gives a synonym and its glossary term. The glossary stays the one lexicon.
2. A layer 3 integration test proves each scenario. It runs the real command on a fixture folder. The plan adds the test glob and its command to `factory.config.json`.

## 7. Read next

- The plan, `plan.md`, from `/speckit-plan`: the design and the test strategy.
- [Names §7](../../docs/factory/names.md#7-checks): the checks that this slice builds.
