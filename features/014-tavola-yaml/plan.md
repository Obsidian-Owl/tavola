# Plan: Tavola YAML

> **Summary**
> - **What:** an in-house parser in `packages/core/src/yaml/`: a block parser, a flow parser with a strict JSON mode, and a scalar reader.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** recursive descent with a depth check before each collection. Each scalar keeps its style and its source text ([U51](../../docs/architecture/decision-register.md#owner-decisions-u)). The first error stops the parse.

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

The parser reads the text once, from left to right, by UTF-16 index. A position table turns an index into a UTF-8 byte offset, a line and a code point column. The option `start` moves the byte offset and the line.

| File | Part |
|---|---|
| `types.ts` | The node, comment, option and result types of §5 |
| `parse-state.ts` | The cursor, the depth and node counters, the byte offset table and the stop of the first error |
| `parse-tavola-yaml.ts` | The entry, the block parser (mappings and sequences) and the checks for features outside the subset |
| `parse-flow.ts` | Flow mappings and sequences. The option `json` makes it strict: double-quoted names and strings, no plain scalar but `true`, `false`, `null` and numbers, no comment and no trailing comma. |
| `parse-scalar.ts` | Plain, single-quoted and double-quoted scalars, line folding, escapes and the typing row of grammar §8 |
| `parse-block-scalar.ts` | Literal and folded block scalars, with their chomping and indentation indicators |
| `build-yaml-diagnostic.ts` | The line and column of a stop, and its `Diagnostic` with its JSON Pointer |
| `to-json-value.ts` | `toJsonValue` |
| `index.ts` | The exports of the folder |

A stop throws one internal `YamlStop` with its diagnostic. The entry catches it and returns the result with no root. So `parseTavolaYaml` never throws (FR-002). The depth and node counters live on one parse state, which both parsers share.

The block parser keeps the YAML 1.2 rules for indentation, compact nested collections (`- a: 1`), plain multi-line scalars and the block scalar indicators. It rejects a tab in indentation. It treats `---` and `...` at column 1 as document markers, even inside a block scalar.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: The core gains the yaml folder. Its entry uses the block parser, the flow parser and the scalar reader. The core uses the Diagnostic type of the schema package. The layer 3 tests and the differential test call the built core.
  E["yaml/parse-tavola-yaml.ts"] --> F["yaml/parse-flow.ts"]
  E --> R["yaml/parse-scalar.ts"]
  F --> R
  E --> D["yaml/build-yaml-diagnostic.ts"]
  D --> S["@tavola/schemas: Diagnostic type"]
  E --> L["Layer 3 tests"]
  E --> X["Differential test with yaml 2.9.1"]
```

| Item | Value |
|---|---|
| CALM change | The `core` node adds ENG-02 to its decisions. The `core-uses-schemas` link gains its first code import. No new node or link. |
| Decision records | [U51](../../docs/architecture/decision-register.md#owner-decisions-u): each scalar keeps its style and its source text, and spans count from the start of the text plus the option `start`. ENG-02 chose an in-house parser. U38 allows layer 3 tests. |
| Impact | `calm/tavola.arch.json`, `packages/core/`, `tools/factory/test/scenarios/`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, the twelve glossary rows of §5, the U range, U51, the SL-54 roadmap row |

`yaml` is a development dependency of `@tavola/core`, so the admission rules of [engineering §4](../../docs/architecture/engineering.md#4-dependencies) do not apply. [Pins §7](../../docs/architecture/pins.md#7-tools) already holds it. `@tavola/schemas` is also a development dependency: core imports only its types, so `@tavola/core` keeps no runtime dependency (ENG-02).

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 to S-006 | 3 | `tools/factory/test/scenarios/tavola-yaml.test.ts`. A `before` hook builds `@tavola/core` with `tsc -b`. The test loads `dist/index.js` and checks each value, span and diagnostic. |
| Differential | 2 | `packages/core/test/unit/yaml-differential.test.ts`. For each hand-made text, the string view of the tree equals `yaml` 2.9.1 with its failsafe schema. |

The string view turns each scalar into its string: the value of a quoted or block scalar, and the folded text of a plain scalar. The failsafe schema of `yaml` gives the same strings, so the test compares the structure and each string with no typing step.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Folder `packages/core/src/yaml/` and its nine files | S-001 to S-006 | One file: about 900 lines, past the review limits of guardrails §2 |
| Option `start` | S-003 | Spans from 0, moved by SL-10: each caller would move every span and each diagnostic location |
| Option `json` | S-006 | Always read `{` as JSON: front matter may hold a YAML flow mapping, which is not JSON |
| Strict JSON mode in the flow parser | S-006 | `JSON.parse`: no duplicate name check, no position and no limit before memory use |
| `yaml` 2.9.1, development dependency | Differential | Hand-written expected values only: one reading of YAML, with no second check |
| Development dependency `@tavola/schemas` | S-004 | A local diagnostic type: a second home of the diagnostic fields |

## 5. Names

| New public name | Glossary term | Existing names searched |
|---|---|---|
| `parseTavolaYaml`, the option `start` | Tavola YAML, YAML text start (new row) | `yaml`: none in code |
| `YamlParseResult` | YAML parse result (new row) | `result`: none in product code |
| `YamlNode`, `YamlMapping`, `YamlSequence`, `YamlScalar`, `YamlEntry`, `YamlComment` | YAML node, YAML mapping, YAML sequence, YAML scalar, YAML entry, YAML comment (new rows) |
| `YamlSpan`, `YamlTextStart` | Byte span, YAML text start (new rows) | `span`: none in code | `node`: `AstNode` in `tools/factory` only |
| `ScalarStyle`, `source`, `keyString`, `JsonValue` | Scalar style, key string, JSON value (new rows), source | `scalar`, `mapping`, `sequence`: none |
| `toJsonValue` | JSON value, with the `to*` verb of names §3 | `json`: `parseJson` in `tools/factory` |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No schema typing, no writer, no streaming and no error recovery. One error stops the parse. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. One node model serves YAML and JSON. The JSON mode reuses the flow parser. |
| Appetite: estimate of changed lines | About 1,860 of 1,300 after review round 1, a warning (U36), under twice the appetite. Code and config take about 1,340, and the tests about 520. The lint limit of 12 on complexity split the readers into small functions, and the layer 3 test holds every hand-written case. The simplest cut considered: drop the single-pair mappings (`[a: 1]`) and the `start` option. It saves about 40 lines, breaks valid YAML and moves span work to SL-10, so the plan keeps both. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
