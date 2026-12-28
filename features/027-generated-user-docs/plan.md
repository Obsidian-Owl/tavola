# Plan: generated user docs

> **Summary**
> - **What:** add `user-docs.ts` and a `factory user-docs` command to `tools/factory`, a `docs:user` task, and the generated pages in `docs/user/`.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** the command reads the sources with checked readers and renders every page in memory. It writes them, and `factory check` compares them with the files.

**Status:** current. **Read next:** [spec](spec.md#2-scenarios), [tasks](tasks.md).

## 1. Approach

`user-docs.ts` holds pure functions. `loadUserDocsInputs(root)` reads four sources: the schemas and `schemas/examples/`, the requirement tables of `docs/spec/`, the rule registry, and the case files with the gap list. `renderUserDocs(inputs)` returns a map from each page path to its text. No function reads the clock, so the output depends on the input files only (FR-003).

Each page is an L3 file: a title, then one `**Status:** ... **Purpose:** ... **Owner:**` line. The Owner cell links the sources of the page, so an author knows which file to fix (FR-002).

- **Schema pages.** `docs/user/schemas/<schema>.md`. The field table walks `properties`, and the `properties` of an object property. A `$ref` to `#/$defs/x` reads its target, also in another schema file. Descriptions keep their text, with `<`, `>` and `&` escaped. The command splits them into sentences and stops on one over 25 words (FR-009).
- **Requirement pages.** `docs/user/requirements/<file>.md`. A row starts with `| R-AAA-NNN |`, like the [coverage run](../../tools/conformance/src/coverage.ts). The nearest heading above a row groups it.
- **Rule pages.** `docs/user/rules/<rule-id>.md`, the path of the published rule pages. A row starts with `` | `category.name` | `` under a `### <Category> rules` heading.
- **Index.** `docs/user/README.md` links every page, with the count of field rows and requirements. It lists the rules by category.

A shown input sits in a fence of backticks, one longer than its longest run of backticks (FR-007). `factory user-docs` deletes the files of `docs/user/` that it does not write, then writes each page. `factory check` renders the pages and reports each file that differs, is missing or is extra (FR-010). The check runs only where `docs/spec/schemas/` exists, so the fixtures of other factory tests need no sources.

The Mermaid step of doccheck reads every `mermaid` fence, also one inside a longer fence. A shown case can hold such a fence, so `mermaid_check.js` skips each fence inside another fence.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The user docs command reads the schemas and their examples, the requirement tables, the rule registry and the cases. It writes the pages of docs/user. The factory check renders the pages again and compares them with the files.
  S["docs/spec/schemas"] --> U["factory user-docs"]
  X["schemas/examples"] --> U
  Q["requirement tables"] --> U
  R["rule registry"] --> U
  C["conformance/cases"] --> U
  U --> D["docs/user"]
  D --> K["factory check"]
```

| Item | Value |
|---|---|
| CALM change | None. `tools/**` is outside the model. |
| Decision records | U75: the user docs come only from the repository, `mise run docs:user` writes them, and `factory:check` fails when they are stale. |
| Impact | `tools/factory/src/user-docs.ts`, `cli.ts`, `tools/factory/test/`. `mise.toml`. `tools/doccheck/mermaid_check.js` and the glossary budget in `docs_check.py`. New `docs/user/`. A glossary row, U75, the U20 row, STANDARD §1 and §7, the size log and the SL-71 roadmap row. `docs/README.md` gets no row: it is at its budget of 10,000 characters, so the glossary row and STANDARD §1 lead to the index. |

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/user-docs.test.ts`: a fixture with one schema, its examples, one case and one rule; runs `factory user-docs` and reads the schema page |
| S-002 | 3 | The same file: two requirement rows, a case with a fence in its input and a gap list; reads the requirement page |
| S-003 | 3 | The same file: two rule categories and a case that expects a rule; reads the rule pages and the index |
| S-004 | 3 | The same file: changes a page and adds a file, runs `factory check`, then runs the command and `factory check` again |
| S-005 | 3 | The same file: a description with 26 words in one sentence; checks the exit code, the message and that no page exists |

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| `user-docs.ts` and `factory user-docs` | S-001 to S-003 | Hand-written guides: they go stale, and the project lead asked for generated docs |
| Stale page check in `factory check` | S-004 | A new CI job: `factory check` already runs in `ci-ok` |
| Own table reader `readTables` | S-002, S-003 | `cellsOf` in `lexicon.ts`: it splits on an escaped pipe, which requirement and rule rows hold, and it gives no heading |
| Own requirement row reader | S-002 | `loadRequirementIds` in `tools/conformance`: it gives ids only, with no text and no heading, and an import ties the two tools |
| Nested fence skip in `mermaid_check.js` | Edge case 1 | Indented case inputs: they change the text that an author copies |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `factory user-docs`, `docs:user` (command and task) | User docs | `factory:goals`, `docs:check`: the `area:name` form |
| `docs/user/`, `user-docs.ts`, `user-docs.test.ts` | User docs | "Guide" names no file. "Reference" means a skill reference file of SL-29. |
| Schema page, requirement page, rule page | User docs | "Rule page" is the page that the [diagnostic](../../docs/spec/diagnostic.md) `url` names |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. One module, one command, no new CI job. |
| Anti-abstraction: the framework directly | Pass. It reuses `isRecord` and `field` from `json.ts`. |
| Appetite: forecast of code and config | Warning: about 600 of 500, or 1.2 times the appetite. `user-docs.ts` needs a checked reader for each source. The simplest cut considered was to drop the requirement pages, about 60 lines. It was not taken, because the requirement pages hold every parser case input, the proof of S-002. |

## 7. Read next

- [Tasks](tasks.md): the ordered tasks and the test map.
