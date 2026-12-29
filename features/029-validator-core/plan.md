# Plan: the validator and `tavola check`

> **Summary**
> - **What:** `validate` in `@tavola/core` runs the stages, with one module per rule category and a generated rule registry. `@tavola/cli` adds `check`, `rules` and `explain`.
> - **Who:** the implementer, and the reviewers of the review panel.
> - **Decision:** `validate` reads the `parse` result and the decoded text, never a second tree. `check` runs each file in the Worker of `serve`, with its time limit.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [tasks](tasks.md).

## 1. Approach

**Engine.** `packages/core/src/validate/validate.ts` calls `parse`, then runs one function per stage in order. Each stage function takes a shared context and returns diagnostics. The context holds the tree, the byte map, the front matter YAML and a set of skipped nodes. A stage adds a node to the skip set when the [validator §1](../../docs/architecture/validator.md#1-stages) table says that later stages skip it. Stages 6 to 8 are absent, not empty, so SL-74 to SL-76 add files, not hooks.

**Rules.** One module per category holds its checks: `syntax-rules.ts`, `meta-rules.ts`, `id-rules.ts`, `schema-rules.ts`, `asset-rules.ts` and `limit-rules.ts`. `context.ts` holds the shared context. Each check walks the tree once, or scans the text once. A rule never re-parses Markdown. A rule that needs a YAML span re-reads one body with `parseTavolaYaml`, which gives byte spans.

**Locations.** `report.ts` of `parse` already gives lines and code point columns. A new `locate.ts` adds `snippet`, `block`, `pointer`, `url` and `fingerprint`. The fingerprint uses the in-house SHA-256 of `@tavola/assets` (U65).

**Registry.** `packages/schemas/scripts/build-schemas.ts` already builds sources from `docs/spec/`. It also writes `generated/rules.ts` from the registry tables: id, severity, stage, trigger, fix and home. `validate` takes severities from it, and `rules` and `explain` print it. The registry tests read the same table, so a new row needs no code change in the CLI.

**CLI.** `packages/cli/src/check.ts` reads the paths, the configuration and `--base`. It sends each file to the existing Worker as a `validate` request, with the parse time limit of SL-13. A file past the limit gives `limit.exceeded` at line 1, column 1. One module per format writes the report: `write-text.ts`, `write-agent.ts`, `write-json.ts` and `write-sarif.ts`. `--base` reads the old file with `git show REF:PATH`, through `execFile` with an argument list.

**Serve.** `serve` maps the `validate` op to the same Worker. The Worker runs `validate` in place of `parse` for that op.

**Cases.** Each new case lists only the `validator` class, because the harness matches the full diagnostic list ([research](research.md#1-decisions)). The Node adapter claims `validator` and answers a `validator` request with `validate`. The example of [conformance §1](../../docs/spec/conformance.md#1-specification-example) changes its classes to `validator` to match. Each case cites one of five `R-VAL` requirement ids in a new table of [rules](../../docs/spec/rules.md#validator-requirements), so the coverage run knows it (FR-015). The cases count under the goal tracker's Other row.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: CALM nodes that this change touches
  accDescr: A person, an agent or CI runs tavola check in the cli node. The cli node runs validate of the core in a Worker with the time limit. The core reads the rule registry that the schemas node builds.
  P["Author, agent, CI"] -->|"tavola check, serve validate"| C["cli: time limit"]
  C -->|"validate in a Worker"| K["core: validate"]
  K -->|"rule registry, schema checks"| S["schemas"]
```

| Item | Value |
|---|---|
| CALM change | The `cli` control `serve-time-limit` now covers `check` too. The `core` node gains decisions AGT-01 to AGT-05 and U78. `cli-uses-core` and `core-uses-schemas` already exist. |
| Decision records | U78 records the split. No new decision: the spec follows [validator](../../docs/architecture/validator.md#1-stages) and [diagnostic](../../docs/spec/diagnostic.md#field-rules). |
| Docs | Conformance §1 example classes. Implementation §3.2: `check`, `rules`, `explain` and the `validate` op. Rules: the `R-VAL` table. O49 gains a note that its slice adds `syntax.block-unknown-newer`. |
| Impact | `packages/core/src/validate/` (new, high risk), `packages/cli/src/` (high), `packages/schemas/scripts/` (shared path), `tools/conformance/src/node-adapter.ts`, `conformance/cases/val/` (new area). |

## 3. Test strategy

The scenario tests run the CLI from source, or `TAVOLA_BIN` when it is set, as in SL-13. Unit tests in `packages/core/test/` cover each rule's edge cases. Cases live in `conformance/cases/val/`, one folder area for the validator.

| Scenario | Layer | Test file |
|---|---|---|
| S-001 | 3 | `tools/factory/test/scenarios/core-validate.test.ts` |
| S-002 | 3 | `tools/factory/test/scenarios/core-validate.test.ts` |
| S-003 | 3 | `tools/factory/test/scenarios/core-validate.test.ts` |
| S-004 | 3 | `tools/factory/test/scenarios/core-validate.test.ts` |
| S-005 | 3 | `tools/factory/test/scenarios/cli-check.test.ts` |
| S-006 | 3 | `tools/factory/test/scenarios/cli-check.test.ts` |
| S-007 | 3 | `tools/factory/test/scenarios/cli-check.test.ts` |
| S-008 | 3 | `tools/factory/test/scenarios/cli-check.test.ts` |
| S-009 | 3 | `tools/factory/test/scenarios/cli-check-limits.test.ts` |

S-002 and S-003 run the harness with `--classes validator` on the `val` area, and fail on any failed case. S-004 checks each message of those runs with the problem phrases and banned words of validator §5.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| A generated rule registry | S-004, S-007, FR-002 | A hand-kept table in code would copy the registry, against one fact in one place |
| A stage runner with a skip set | S-003 | Ad hoc checks in each rule would miss the [one problem, one id](../../docs/spec/rules.md#rule-ids) rows |
| A new case area `val` | S-002, S-003 | The `syn` cases list the `parser` class, and the harness matches full diagnostic lists |
| The Worker for `check` | S-009 | O46 inputs take seconds in micromark, and a main thread timer cannot stop them |
| One writer per format | S-005 | One writer with branches mixes four output contracts |
| `git show` for `--base` | S-007 | A Git library is a new dependency for one read |
| The nearest `tavola-check.json` | S-006, FR-008 | Only `--config` would make each CI job name the file, and FR-008 asks for the nearest one |
| `--fail-on` | S-005, FR-009 | A fixed error level gives a CI job no way to fail on warnings |
| The anyOf branch join in `findSchemaMismatches` | S-003 | The raw ajv errors give one `anyOf` problem and hide the `required` key that the cases expect |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `validate` | Validator | `parse` |
| `ValidateOptions`, `ValidateResult` | Validator | `ParseOptions`, `ParseResult` |
| `RULE_ROWS`, `RuleRow` | Rule registry | none |
| `Severity` | Severity | `Diagnostic` |
| `findSettingFault` | Rule setting | `assertSetting` |
| `buildFileDiagnostic`, `toRuleUrl` | Diagnostic | `locate` |
| `tavola check`, `tavola rules`, `tavola explain` | Native binary | `tavola version`, `tavola serve` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. Stages 6 to 8 have no slot code. No fix types. |
| Anti-abstraction: one model for each concept | Pass. One diagnostic type from `@tavola/schemas`, one tree, one registry. |
| Appetite: forecast of code and config | Warning: 2,261 of 1,000, over twice the appetite. The forecast was about 1,000: engine 200, 34 rules 420, registry 60, CLI 280, serve 40. The rule modules and the CLI each took about twice their share. The simplest cut moves SARIF, the agent format, `rules`, `explain` and `--base` to a new slice, about 450 lines. The project lead accepted 2,261 lines on 29 December 2026. Review fixes in three rounds bring it to 2,888. Tests 1,325, test data 1,922. |

## 7. Read next

- [Tasks](tasks.md): the red tests, then the code.
- [Research](research.md#1-decisions): the checked facts.
