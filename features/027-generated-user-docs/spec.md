# Spec: generated user docs

> **Summary**
> - **What:** `mise run docs:user` writes the user docs of the format to `docs/user/`, from the schemas, the rule registry, the requirement tables and the cases. `factory:check` fails when a page is stale.
> - **Who:** each person or agent who writes Tavola, and the project lead, who reviews this spec.
> - **Decision:** each page comes only from text in the repository (U75). Each example on a page is a case input or a schema example, so the checks of the suite prove it.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [rule registry](../../docs/spec/rules.md#rule-ids), [conformance case](../../docs/spec/conformance.md#2-conformance-case).

## 1. Journey

```mermaid
journey
  accTitle: A rule change reaches the user docs
  accDescr: A session changes a schema field and runs the user docs command, which writes the pages again. The factory check passes, and an author reads the new field on its block page.
  title A rule change reaches the user docs
  section Pull request
    Change a schema field: 4: Agent
    Run the user docs command: 4: Agent
    The factory check passes: 5: Agent
  section Main
    Read the field on its block page: 5: Author
```

## 2. Scenarios

Each scenario has a layer 3 test of a repository fact ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each test runs the command on a fixture copy of the input files.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | A `chart` schema with a required field, an enum field, a `$ref` field and an object field, a valid example, a case with an `ok` chart block, and a rule whose trigger names `chart` | A user runs `factory user-docs` | The block page of `chart` has a row for each field, with its type, whether it is required, its values and its description. It shows the case input, the example body and a link to the rule. | 3, from the plan |
| S-002 | Two requirement rows in one specification file: one with a case whose input holds a code fence, and one in the gap list | A user runs `factory user-docs` | The requirement page of that file gives each row under its heading. The first row shows its case input inside a longer fence, with a link to the case. The second row reads "No case yet". | 3, from the plan |
| S-003 | Two categories of the rule registry, and a case that expects one of the rules | A user runs `factory user-docs` | Each category has a rule page. Each rule has its own heading, with its severity, stage, trigger, fix and home. The expected rule names its case. The index page links every page. | 3, from the plan |
| S-004 | A changed page and an extra file in `docs/user/`, then the same folder after the command runs | A user runs `factory check` each time | The first run reports both files, names `mise run docs:user` and exits non-zero. The second run reports no user docs problem, and a second command run changes no byte. | 3, from the plan |
| S-005 | A field description with a sentence of 26 words | A user runs `factory user-docs` | The command exits non-zero with the schema file and the field. It writes no page. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `factory user-docs` MUST write `docs/user/`: an index, one block page for each schema in `docs/spec/schemas/`, one requirement page for each file of `docs/spec/` with a requirement table, and one rule page for each category of the [rule registry](../../docs/spec/rules.md#registry). |
| FR-002 | Every word on a page MUST come from a file in the repository (U75). A page MUST NOT hold hand-written text, and no tool or model writes prose for it. |
| FR-003 | The output MUST depend only on the input files, so a second run changes no byte. The command MUST remove a file in `docs/user/` that it does not write. |
| FR-004 | A block page MUST give one row for each property of the schema, and one row for each property of an object property, named `parent.child`. A row gives the type, "yes" for a required property, the enum, const or default values, and the description. A `$ref` gives the type of its target. |
| FR-005 | A block page MUST show each valid example of `schemas/examples/` for its schema, and the input of the first case whose rich blocks all have the schema name and the status `ok`. It MUST link each rule whose trigger names the block in code font. |
| FR-006 | A requirement page MUST give each requirement row under its specification heading, with the text of the row and a link to its home. A requirement with a case MUST list its cases and show the text input of the first, if that input has 1,000 characters or fewer. A requirement with no case MUST read "No case yet". |
| FR-007 | A shown input MUST sit in a fence that is longer than every run of backticks in the input. |
| FR-008 | A rule page MUST give each rule of its category under its own heading, with its severity, stage, trigger, fix and home. A rule that a case expects MUST list the case. |
| FR-009 | Each page MUST pass the [documentation checks](../../docs/STANDARD.md#8-checks) as an L3 file. A description on a page with a sentence of more than 25 words MUST stop the command with the file and the field. |
| FR-010 | `factory check` MUST report each stale, missing or extra page as a problem that names `mise run docs:user`. |
| FR-011 | A table or file that the command cannot read MUST stop it with an error that names the file. |

## 4. Non-goals

The [brief](brief.md#3-non-goals) lists the non-goals: no hand-written prose, no web site, no Agent Skill files, no `tavola` command reference and no change to the specification text beyond a description.

## 5. Edge cases

- A case input holds a `mermaid` fence. The doccheck Mermaid step reads only fences outside another fence, so a shown case is not checked as a diagram.
- A case input holds bytes that are not text, such as an encoding case. The page lists the case and shows no input.
- A schema has no examples folder, such as the theme schema. Its schema `examples` key is used. With neither, the page shows no example.
- SL-62 adds layout blocks, rules and cases. Their pages appear with no change to the code, once the pull request runs the command.
- A rule id holds a dot, such as `syntax.encoding`. Its heading anchor is `syntaxencoding`, the GitHub form.

## 6. Open questions

None. The project lead chose repository text as the only source of prose.

## 7. Read next

- [Plan](plan.md): the design and the test strategy.
