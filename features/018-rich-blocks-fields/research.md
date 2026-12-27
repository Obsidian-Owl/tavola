# Research: rich blocks and front matter fields

> **Summary**
> - **What:** the design choices of the SL-10 plan, each with its reason and the options that lost.
> - **Who:** the implementer and the reviewer of the plan.
> - **Decision:** type values from the schema documents, and give a status from the schema checks, in one pass after the tree builder.

**Status:** draft. **Read next:** [plan](plan.md#1-approach), [spec](spec.md#3-rules).

## 1. Decisions

| Topic | Decision | Reason | Options that lost |
|---|---|---|---|
| Typing rule | Keep the SL-54 value when the schema allows its type. Else take the source text when the schema allows a string. | Grammar §8 gives `"1.10"` for `tavola: 1.10`. A field such as `stack` allows `true` and `"percent"`, so `true` must stay a boolean. | Source text for every field that allows a string: `stack: true` would become `"true"` |
| Schema types | The union over `anyOf` branches, after `$ref`. `enum` and `const` give the types of their values. A schema with no `type`, `enum` or `const` allows every type. | The five schemas use only these keywords, and `anyOf` only ([chart schema](../../docs/spec/schemas/chart.schema.json)) | A full JSON Schema evaluator: far more code for the same five schemas |
| Schema source | A generated `SCHEMA_DOCUMENTS` in `@tavola/schemas` | The schema files stay the one home of each type. The build script already reads them. | Import the JSON files from `docs/spec/schemas/` in core: the core build would reach outside its package |
| Where the pass runs | On build nodes, after `findAlerts` and before the byte map | Build nodes hold code unit offsets, so the fence and body offsets come from the source text with no point math | A pass on the final tree: every position would need a second conversion |
| Body kind of an extension | `unknown`, with `params` from a header or the whole body | Core has no extension catalogue. Grammar §4 rule 2 lets a parser find the id with no body kind. | `mapping` for every extension: wrong for a payload extension |
| Diagnostics | Only `fence.info-params` | The rules table puts it in the Parse stage. Body rules are in the Structure and Schema stages, which SL-27 runs ([validator §1](../../docs/architecture/validator.md#1-stages)). | Pass on the YAML diagnostics: SL-27 would report them twice |
| Newer minor names | Stay `code` nodes (O49) | The exception of format §4 needs the names and aliases of four highlighters. No home holds that list yet. | Treat every undotted name as a rich block: `ts` and `python` fences would break |
| Header with no closing line | `status` `invalid`, and the whole body is `payload` | Grammar §4 needs both `---` lines. The viewer then shows the block as invalid, not as a diagram with lost lines. | Read the body as payload with `ok`: a typo would hide the header |
