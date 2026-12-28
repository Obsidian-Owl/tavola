# Brief: generated user docs for the format

> **Summary**
> - **What:** Tavola has no user docs for the format. A person or agent who writes a file must read the specification and the architecture files.
> - **Who:** each person or agent who writes Tavola, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 500 changed lines of code and config. A command generates the user docs from sources in the repository, and a check fails when they are stale.

**Status:** current. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [rule registry](../../docs/spec/rules.md#rule-ids), [goal tracker](../../docs/architecture/goal-tracker.md#1-features).

## 1. Problem

The project lead asked on 28 December 2026 for user docs for the format, and said that they must be generated in full. Today the rules for authors sit in [format](../../docs/architecture/format.md#4-rich-blocks), [components](../../docs/architecture/components.md#3-the-dataset-block), the [grammar](../../docs/spec/tavola-grammar.md), the [schemas](../../docs/spec/schemas/) and the [rule registry](../../docs/spec/rules.md#rule-ids). These files serve implementers, not authors.

Hand-kept guides drift from the specification. The repository already holds most of what an author needs, in a form that a tool can read:

- Each JSON Schema gives the fields of a block or the front matter, with types, enums and descriptions.
- `schemas/examples/` holds a valid and an invalid example for each schema.
- Each conformance case gives an input and the tree that the parser makes. SL-66 adds `R-SYN` ids and `tools/spec-extract`, which turns specification examples into cases.
- The rule registry gives the trigger, severity and fix of each rule. The [diagnostic object](../../docs/spec/diagnostic.md) promises a rule page for each rule, and no slice owns them yet.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-71, a new row in [M1](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite) that needs SL-66 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): five scenarios, with no change to the CALM model |
| Appetite | 500 changed lines of code and config: a guide, not a gate |
| Forecast | 500 code and config, 450 tests, 40 test data and 200 review fixes: 1,190 in total. Closest slice: SL-61, a generated page with a stale check ([slice size](../../docs/factory/sizing.md#2-forecast-steps)). |
| Risk class | high: `mise.toml` and the factory check |

The slice has three parts.

- **Generator.** `mise run docs:user` writes the user docs to `docs/user/`. It reads only files in the repository, and the same inputs always give the same bytes.
- **Pages.** A block page for each schema gives a field table, one valid example and the rules that name the block. A syntax page gives each `R-SYN` requirement with its case input. A rule page for each rule id gives its trigger, severity and fix. An index page links them all.
- **Checks.** `factory:check` fails when a page is stale. Each example on a page is a passing conformance case or schema example. Each page passes doccheck.

Each page says what works today: a block or rule with no passing case shows "Specified, not built".

## 3. Non-goals

- No hand-written prose in `docs/user/`. A wrong or unclear page is fixed in its source file.
- No web site. The [Pages workflow](../../docs/architecture/engineering.md#7-ci-on-github-actions) and the `tavola.page` set-up publish `docs/user/` later.
- No Agent Skill files. SL-29 can reuse the generator for its `references/` files.
- No `tavola` command or embedding API reference. The slices that build them add their pages.
- No change to the specification text, except a schema description that the field table needs.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| Specification text is written for implementers | The pages read as a reference, not a tutorial | The project lead chooses the source of the prose on a card. A gap goes to its source file. |
| SL-62 and SL-59 change schemas, rules and cases | Their pull requests must regenerate the pages | The stale check names the command that fixes it |
| Long schema descriptions break the docs standard | Doccheck fails on a generated page | The generator fails with the source file and field |
| SL-66 changes `tools/spec-extract` while this slice runs | Two slices change one tool | This slice reads its output and never edits the tool |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, on 28 December 2026. The project lead chose repository text as the only source of prose. Next: `/speckit-specify`.
