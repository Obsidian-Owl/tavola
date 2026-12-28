# Brief: the validator and `tavola check`

> **Summary**
> - **What:** Tavola has a parser but no validator. No tool reports the Structure or Schema rules, so an author or agent learns of an error only when a viewer shows a fallback.
> - **Who:** each author, agent and CI job that checks a Tavola file, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 1,000 changed lines of code and config. The roadmap row is too big for one pull request, so this brief proposes a split.

**Status:** approved by the project lead on 29 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [validator](../../docs/architecture/validator.md#1-stages), [rule registry](../../docs/spec/rules.md#registry), [diagnostic object](../../docs/spec/diagnostic.md#fields).

## 1. Problem

`parse` reports only the Parse stage rules of SL-09, SL-10 and SL-11, such as `syntax.encoding` and `schema.body-parse`. The [validator](../../docs/architecture/validator.md#1-stages) promises eight ordered stages, and the [CLI synopsis](../../docs/architecture/validator.md#2-where-the-validator-runs) promises `tavola check` with five formats. The binary of SL-13 answers `validate` with `op.unsupported`.

The SL-27 row asks for diagnostics, fixes, fence repair, SARIF and `tavola check`, with a case for each of the 127 rules of the [registry](../../docs/spec/rules.md#registry). That is five parts, so [guardrails §2.1](../../docs/factory/guardrails.md#21-size-the-work-scope-step) asks for a split. About 30 rules also check models that no slice has built yet: the deck model, theme files, the Mermaid subset and organisation policy.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-27 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#6-m2-renderer-and-validator)), cut down by the split below |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): five scenarios, and likely a CALM change for the `check` command |
| Appetite | 1,000 changed lines of code and config: a guide, not a gate |
| Forecast | 1,000 code and config, 700 tests, 1,200 test data and 870 review fixes: 3,770 in total. Closest slice: SL-13, a CLI on core, with tests at 0.87 of code. The test data is about 40 validator cases of 30 lines. |
| Risk class | high: `packages/core/src/`, `packages/cli/src/` and `conformance/cases/` |

This slice has three parts.

- **Engine.** `validate(bytes, options)` in `@tavola/core` runs the stages in order, with the skip rules of [validator §1](../../docs/architecture/validator.md#1-stages). It fills each location: code point columns, block id, JSON Pointer, snippet, fingerprint and rule URL. Configuration may raise a rule, or turn off a warning or a note, but never lower a conformance error.
- **Rules.** The Parse, Structure and Schema rules that the tree already supports: `syntax`, `meta`, `id`, `asset` and `limit`, and `schema` except `schema.diagram-subset`. That is 33 rules, plus the 2 layout rules of SL-62 once it merges. Each rule gets a Validator class case, and a test checks every message against the [message template](../../docs/architecture/validator.md#5-messages).
- **CLI.** `tavola check` with the `text`, `agent`, `json`, `jsonl` and `sarif` formats, `--fail-on`, `--config`, `--base` and the four exit codes. Also `tavola rules` and `tavola explain`, and `validate` in the serve protocol.

**Proposed split.** Three new slices take the rest of the row. Each needs this slice.

| New slice | Outcome |
|---|---|
| SL-74 Fixes and fence repair | Fix edits for every rule that has one, `--fix`, `--diff`, `--degrade`, and the six steps of [fence repair](../../docs/architecture/validator.md#6-fence-repair) with the 4 `fence` rules |
| SL-75 Safety and accessibility rules | The 18 `safety` rules and the 2 `a11y` rules, with their Unicode tables |
| SL-76 Reference and content rules | The 9 `ref` rules and 13 `content` rules, with the dataset CSV reader of [dataset CSV](../../docs/spec/dataset-csv.md#1-dialect) |

Each rule that checks a model of another slice goes to that slice. So `deck` goes to SL-33, `theme` to SL-22 and the two diagram rules to SL-24. `policy.unknown-key` goes to SL-30, and `export.alt-absent` to SL-35. Their Done-when cells gain "each of its rules has a validator case". The SL-27 row then says "each rule of its categories has a case".

## 3. Non-goals

- No fixes. Diagnostics from this slice have no `fixes` member. SL-74 adds fixes for all rules at once.
- No language server and no Agent Skill. SL-28 and SL-29 build on this validator.
- No stage 6, 7 or 8 rules, and no `--profile deck`. The stage runner has a slot for each.
- No change to the parse tree or to `parse`. The validator reads what `parse` returns.
- No new rule ids. A rule that the registry lacks goes to the project lead as an open item.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A rule's trigger in the registry is unclear | The case and the code disagree with the specification | The spec step lists each unclear trigger, and the project lead answers on a card |
| SL-62 (PR 48) changes `packages/core` and the rule registry | Two slices change one registry and one tree | This slice adds the layout rules only after PR 48 merges |
| SL-21 (PR 53) uses parse diagnostics in the viewer | The viewer and `tavola check` report different lists | The viewer keeps `parse` for now; a later slice moves it to `validate` |
| Validator code reads untrusted files | A slow check or a crash is a denial of service | Every rule is linear in the input. The validation thread checks the security fixes. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief and the split, in the Feature lane, on 29 December 2026. [U78](../../docs/architecture/decision-register.md#owner-decisions-u) records the split. Next: `/speckit-specify`.
