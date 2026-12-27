# Spec: rich blocks and front matter fields

> **Summary**
> - **What:** `parse` turns each fence that format §4 names into a `richBlock` node, and fills the front matter `fields`.
> - **Who:** the sessions that build SL-12, SL-21, SL-27, SL-39 and SL-59 on the tree, and the project lead, who reviews this spec.
> - **Decision:** values take their types from their JSON Schema, by grammar §8. The parser gives only the Parse rule `fence.info-params`.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [format §4](../../docs/architecture/format.md#4-rich-blocks), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: A later slice reads rich blocks and fields
  accDescr: A slice calls parse on a file. It reads the front matter fields, then each rich block with its parameters, its id and its status. It never parses YAML itself.
  title A later slice reads rich blocks and fields
  section Parse
    Call parse on the file bytes: 5: Agent
    Read the front matter fields: 5: Agent
  section Blocks
    Find each rich block in the tree: 5: Agent
    Read its params, id and status: 4: Agent
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/`. S-001 to S-005 run parser cases from `conformance/cases/syn/` through the Node adapter. S-006 calls `parse` on generated files.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Front matter in YAML with each field of format §6, an unknown key, `1.10` in `topics`, a quoted `"yes"`, a date and `deck.slide-level: 2`. Also TOML front matter, a YAML error and a sequence root. | `parse` reads each file | `fields` holds each value, with the types of FR-003: a `1.10` in `topics` is `"1.10"` and `slide-level` is `2`. Unknown keys stay. `fields` is absent for TOML, the error and the sequence. | 3, from the plan |
| S-002 | Tavola mode files with a `chart` block, a `dataset` block and a JSON `chart` body, each with backtick and tilde fences | `parse` reads each file | Each fence is a `richBlock` with `kind` `mapping`, its `name`, `fence`, `bodyPosition`, `value`, `params` and `id`. A body that matches its schema has `status` `ok`. | 3, from the plan |
| S-003 | `mermaid` blocks with a YAML header, a JSON header, no header and an unclosed header | `parse` reads each file | Each is a `richBlock` with `kind` `payload`. `params` holds the header and `payload` the bytes after it. The unclosed header gives `status` `invalid` and no `params`. | 3, from the plan |
| S-004 | Fences that stay code: `chart` in plain mode, a reserved name, a dotted name not in `extensions`, a language such as `ts`, and a fence with no info. Fences that do not: a dotted name in `extensions`, in a list, a block quote and an alert. | `parse` reads each file | The first group stay `code` nodes. Each listed extension is a `richBlock` with `kind` `unknown` and `status` `unsupported`. Blocks nested in containers are found. | 3, from the plan |
| S-005 | Rich blocks whose body breaks its schema, does not parse, has a YAML feature outside the subset, or is not a mapping. A fence line with extra info words. | `parse` reads each file | Each block has `status` `invalid`, with `params` only where the body parsed. The extra words give one `fence.info-params` warning at the words. No other diagnostic comes from a body. | 3, from the plan |
| S-006 | A file of 200 rich blocks with large mapping bodies, close to the 512 KiB body limit | `parse` reads it | The parse ends within the 2 s of [pins §9](../../docs/architecture/pins.md#9-time-budgets) and gives 200 `richBlock` nodes | 3, from the plan |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `parse` MUST set `FrontMatter.fields` for a YAML front matter whose value parses as Tavola YAML with a mapping root. Otherwise `fields` MUST be absent. |
| FR-002 | A fence in Tavola mode MUST become a `richBlock` when the first word of its info string is a v1 built-in name (`chart`, `dataset`, `mermaid`). It MUST also become one when the word is a dotted name that is a key of the `extensions` field. Every other fence MUST stay a `code` node. |
| FR-003 | A plain scalar MUST take its type by [grammar §8](../../docs/spec/tavola-grammar.md#8-tavola-yaml), from the block schema or the front matter schema. In a block with no schema, only `id`, `title` and `description` have a schema type, by [grammar §4 rule 4](../../docs/spec/tavola-grammar.md#4-rich-blocks). |
| FR-004 | `chart` and `dataset` MUST have `kind` `mapping`. `mermaid` MUST have `kind` `payload`. A listed extension MUST have `kind` `unknown`. |
| FR-005 | A mapping body MUST parse as one Tavola YAML mapping, or as one JSON object when its first non-space character is `{`. A payload body MUST follow rule 3 of [grammar §4](../../docs/spec/tavola-grammar.md#4-rich-blocks): the header, then `payload`. An `unknown` body MUST read a header when its first line is `---`, else the whole body as a mapping. |
| FR-006 | `params` MUST hold the parsed mapping, typed by FR-003. It MUST be absent when the body or header does not parse or is not a mapping. `id` MUST be the `id` value of `params` when that value is a string. |
| FR-007 | `status` MUST be `ok` when `params` exists and matches the block schema in `@tavola/schemas`, `invalid` when it does not, and `unsupported` for `kind` `unknown`. A `mermaid` block with no header, or with a header that parses, MUST be `ok`. |
| FR-008 | `value` MUST be the body text of the code node. `fence` MUST give the fence character and length. `bodyPosition` MUST span the body lines, in UTF-8 bytes. |
| FR-009 | Text after the block name in the info string MUST give one `fence.info-params` warning at that text. The parser MUST give no other diagnostic for a body or the front matter. |
| FR-010 | The pass MUST walk every container: list items, block quotes, alerts, footnote definitions and reserved containers. Its time MUST be linear in the body length. |

## 4. Non-goals

- No heading ids and no slugs: SL-59 owns them.
- No Structure or Schema diagnostics, such as `id.missing`, `schema.body-parse`, `syntax.yaml-feature` or `syntax.mode-undeclared`. SL-27 gives them.
- No rich block count limit of [pins §10](../../docs/architecture/pins.md#10-resource-limits). The viewer and the validator apply it.
- No undotted name of a newer minor version. Such a fence stays a `code` node until open item O49 closes.
- No Mermaid subset check and no extension catalogue.

## 5. Edge cases

- The name is the first word of the info string, after any spaces. A fence with an info string of `chart{` has no block name, so it stays code.
- An unclosed fence runs to the end of its container, as in CommonMark. It is still a rich block.
- A fence in a block quote has `value` without the `>` markers. `bodyPosition` still spans the source bytes.
- An empty mapping body gives a null root, so `params` is absent and `status` is `invalid`.
- `id: 12` gives the string `"12"`, by FR-003. An `id` that is not a scalar, such as a list, leaves `id` absent.
- A front matter key `__proto__` stays an own key of `fields`.
- `extensions` that is not a mapping lists no names.

## 6. Open questions

None. The brief settled the scope.

## 7. Read next

- [Plan](plan.md): the design, the schema type walk and the test strategy.
- [Tree types](../../docs/spec/tree-types.md#2-types): the `FrontMatter` and `RichBlock` fields.
