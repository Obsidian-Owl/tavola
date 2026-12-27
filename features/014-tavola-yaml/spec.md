# Spec: Tavola YAML

> **Summary**
> - **What:** `@tavola/core` reads Tavola YAML text into a node tree, a JSON value and diagnostics.
> - **Who:** the session that builds SL-10 on this parser, and the project lead, who reviews this spec.
> - **Decision:** each scalar keeps its style and its source text, so a schema can type it later. Any error leaves no tree.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [grammar §8](../../docs/spec/tavola-grammar.md#8-tavola-yaml), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: A slice reads Tavola YAML
  accDescr: SL-10 passes the text of a region and its start. The parser returns a node tree and diagnostics. SL-10 turns the tree into a JSON value, or reports the diagnostics.
  title A slice reads Tavola YAML
  section Parse
    Pass the region text and its start: 5: Agent
    Get the node tree and the diagnostics: 4: Agent
  section Use
    Turn the tree into a JSON value: 5: Agent
    Type a plain scalar from its source text: 4: Agent
```

## 2. Scenarios

Each scenario has a layer 3 test ([U38](../../docs/architecture/decision-register.md#owner-decisions-u)) under `tools/factory/test/scenarios/`. Each test calls the real parser on hand-written texts.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Plain scalars: empty, `null`, `true`, `false`, JSON numbers such as `1.10`, `~`, `yes`, `0x1F`, `.inf` and `2026-12-11` | The parser reads them as mapping values | Empty and `null` give null, `true` and `false` booleans, and a JSON number a number. The others give strings. Each scalar keeps its source text, so `1.10` keeps `"1.10"`. | 3, from the plan |
| S-002 | Single-quoted, double-quoted, literal and folded scalars, with escapes, chomping and indentation indicators | The parser reads them | Each gives a string, so `"true"` stays a string. Each value equals the value of the [YAML](../../docs/architecture/pins.md#3-standards) rules. | 3, from the plan |
| S-003 | Block and flow mappings and sequences, nested, with comments, and a mapping with lone CR line ends | The parser reads them | The JSON value has the same shape. Each node has its UTF-8 byte span, moved by the option `start`. Each comment keeps its text and span. A key such as `__proto__` stays an own key of the JSON value. | 3, from the plan |
| S-004 | One text for each feature outside the subset: a directive, a document marker, a second document, an anchor, an alias, a tag, a complex key, the key `<<` and a duplicate key. Texts that are not valid YAML, such as a tab in indentation. | The parser reads each text | Each feature gives one `syntax.yaml-feature` error at the feature, and no tree. Each invalid text gives one `schema.body-parse` error and no tree. | 3, from the plan |
| S-005 | Texts at and one past the depth limit and the node limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits), in block and flow form. A text of lone CR line ends at the body byte limit. | The parser reads each text | At the limit, the tree is there and no diagnostic. One past it gives one `limit.exceeded` error and no tree. The parse stops at that node. The CR text parses in less than the 2 s of [pins §9](../../docs/architecture/pins.md#9-time-budgets). | 3, from the plan |
| S-006 | Texts whose first non-space character is `{`, read with the JSON option | The parser reads each text | Valid JSON gives its object. Invalid JSON, such as a trailing comma, gives `schema.body-parse`. A duplicate name gives `syntax.yaml-feature`. The limits of S-005 hold. | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `packages/core/src/yaml/` MUST hold the parser. `@tavola/core` MUST export `parseTavolaYaml` and `toJsonValue`, and the result and node types. |
| FR-002 | `parseTavolaYaml(text, options)` MUST return the root node, the comments and the diagnostics. It MUST NOT throw for any text. |
| FR-003 | A node MUST be a mapping, a sequence or a scalar, with its byte span. A scalar MUST hold its style, its source text and its value without a schema. |
| FR-004 | A plain scalar with no schema type MUST follow the typing row of grammar §8. Every other scalar style MUST give a string. The parser MUST NOT make date objects. |
| FR-005 | A mapping key MUST be a scalar. A key MUST be on one line. Its key string MUST be the source text of a plain key, or the value of a quoted key. Two keys with the same key string MUST give `syntax.yaml-feature`. |
| FR-006 | Each feature in the "Not allowed" row of grammar §8 MUST give `syntax.yaml-feature`. Other text that is not valid YAML MUST give `schema.body-parse`. |
| FR-007 | A collection past the YAML depth limit, or a node past the YAML node limit, of [pins §10](../../docs/architecture/pins.md#10-resource-limits) MUST give `limit.exceeded`. Each mapping, sequence and scalar counts as a node, keys included. The parse MUST stop at that point. |
| FR-008 | An error MUST leave the root node absent. The parser MUST report the first error only. |
| FR-009 | With the option `json`, a text whose first non-space character is `{` MUST parse as one RFC 8259 object. The same limits and the duplicate key rule apply. |
| FR-010 | The option `start` gives the [YAML text start](../../docs/glossary.md#21-format-and-packaging): the byte offset and the line of the text in its file. Each span and each diagnostic location MUST add it. |
| FR-011 | Each diagnostic MUST match `diagnostic.schema.json`, with a JSON Pointer to its node where it has one. |
| FR-012 | `toJsonValue` MUST turn a node into a JSON value: mappings to objects with their key strings, sequences to arrays and scalars to their values. |
| FR-013 | The parser MUST use no runtime dependency (ENG-02), no recursion past the depth limit and no time worse than linear in the text length. |

## 4. Non-goals

- No schema step, no `syntax.yaml-implicit-type` and no `safety.long-comment`. The tree keeps the source text and the comments for them.
- No `schema.body-parse` for a root that is not a mapping. SL-10 checks the root.
- No size limit. SL-09 checks the region sizes before the text reaches this parser.
- No wiring into front matter or block bodies, no writer and no fuzz target F3.

## 5. Edge cases

- A region always starts at column 1 of a line. So the option `start` moves lines and bytes, and columns stay right.
- A key such as `1.10` keeps the key string `"1.10"`, not `"1.1"`.
- A number past the range of a double, such as `1e400`, gives `Infinity`, as `yaml` does. The source text keeps the digits.
- An empty key, such as `: value`, gives `schema.body-parse`.
- A tab in indentation gives `schema.body-parse`, as YAML requires.
- A character outside the printable set of YAML 1.2, such as U+0000, U+007F or a lone surrogate, gives `schema.body-parse`. So does an escape that gives a lone surrogate. Tab, LF and CR are printable.
- In a flow sequence, the `:` of a single pair is on the line of its key. In a flow mapping it may be on a later line, as YAML allows.
- A `---` or `...` line inside a block scalar or a quoted scalar is still a document marker. It gives `syntax.yaml-feature`.
- A line ends at LF, CR or CRLF ([grammar §7](../../docs/spec/tavola-grammar.md#7-common-rules)). Columns, line numbers and document markers count each as one line end.
- Each new line of a flow collection in a block node is indented more than its parent node, unless it closes the collection. Less indentation gives `schema.body-parse`.
- Text past the end of the root value, after a flow collection or a JSON object, gives `schema.body-parse`.
- A text that holds only comments or spaces gives a null scalar root and no diagnostic.
- A byte span counts UTF-8 bytes, so a multibyte character moves each later offset by its byte length.

## 6. Open questions

None. The brief settled the scope.

## 7. Read next

- [Plan](plan.md): the design, the node types and the test strategy.
- [Format §5](../../docs/architecture/format.md#5-tavola-yaml): the rules that each scenario proves.
