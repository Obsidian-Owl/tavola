# Plan: rich blocks and front matter fields

> **Summary**
> - **What:** one pass in `packages/core/src/blocks/`, run on the built tree, that fills `fields` and turns fences into `richBlock` nodes.
> - **Who:** the implementer, and the reviewer of this plan.
> - **Decision:** a small walk over the JSON Schema types each value. `@tavola/schemas` becomes a runtime dependency of core, for its checks and its schema documents ([U55](../../docs/architecture/decision-register.md#owner-decisions-u)).

**Status:** draft. **Read next:** [spec](spec.md#2-scenarios), [research](research.md#1-decisions), [quickstart](quickstart.md#1-run-the-checks).

## 1. Approach

`parse` builds the tree as SL-09 does. Then, before the byte map turns code units into points, it calls `buildRichBlocks`. That pass reads the front matter first, because the `extensions` field decides which dotted names are rich blocks.

| File | Part |
|---|---|
| `blocks/type-by-schema.ts` | `toTypedValue(node, schema)`: the JSON value of a YAML node, typed by FR-003. It resolves `$ref` (local and to another schema file), `anyOf`, `properties`, `additionalProperties`, `items`, `type`, `enum` and `const`. |
| `blocks/build-front-matter.ts` | Parses the YAML front matter value with `parseTavolaYaml`, and sets `fields` when the root is a mapping |
| `blocks/build-rich-block.ts` | Reads one fence: the name, the fence character and length, the body position, the body kind, the header and the payload, `params`, `id` and `status` |
| `blocks/build-rich-blocks.ts` | The entry: reads the front matter, then walks every `children` list with an explicit stack and replaces each fence that FR-002 names |
| `parse/report.ts` | Adds the rule `fence.info-params` (warning) |
| `parse/parse.ts` | Calls `buildRichBlocks` after `findAlerts` |

The walk uses a stack, not recursion, so its depth never meets the call stack. Each node is visited once, and each body is parsed once, so the time is linear (FR-010). SL-55's containers are `children` lists too, so the walk finds them with no extra code.

`@tavola/schemas` gains one generated export, `SCHEMA_DOCUMENTS`: the type keywords of the chart, dataset and front matter schemas. The build fails on a keyword that could change a type but that core does not read, such as `oneOf`. `toTypedValue` reads it to find the types of a value. `findSchemaMismatches` gives `status`.

## 2. Architecture

```mermaid
flowchart LR
  accTitle: Parts that this change touches
  accDescr: parse calls the new blocks pass. The pass reads the front matter and each fence, uses the Tavola YAML parser, and types each value from the schema documents. The schema checks give the status. The layer 3 tests run parser cases through the Node adapter.
  P["parse/parse.ts"] --> B["blocks/build-rich-blocks.ts"]
  B --> F["blocks/build-front-matter.ts"]
  B --> R["blocks/build-rich-block.ts"]
  F --> Y["yaml: parseTavolaYaml"]
  R --> Y
  F --> T["blocks/type-by-schema.ts"]
  R --> T
  T --> D["@tavola/schemas: SCHEMA_DOCUMENTS"]
  R --> C["@tavola/schemas: findSchemaMismatches"]
  P --> L["Layer 3 tests and parser cases"]
```

| Item | Value |
|---|---|
| CALM change | The core node lists U55. The `core-uses-schemas` link exists, and ENG-02 already names precompiled ajv validators. |
| Decision records | [U55](../../docs/architecture/decision-register.md#owner-decisions-u): the split of heading ids into SL-59, the typing rule of FR-003, and the Parse-only diagnostics. Open item O49 holds the newer-minor name rule. |
| Impact | `packages/core/`, `packages/schemas/scripts/build-schemas.ts`, `packages/schemas/src/index.ts`, `conformance/cases/syn/`, `tools/factory/test/scenarios/`, U55, U64, O49, the roadmap rows of SL-10 and SL-59, grammar §4 and §8, tree types §2, pins §6, engineering §3, the CALM core node |

The schema checks and documents add about 31 KiB gzip to a bundle that holds core: 41 KiB before and 72 KiB after. SL-21 owns the `view.js` budget of [pins](../../docs/architecture/pins.md#8-bundle-chunk-budgets), and the verify report gives the measured size.

## 3. Test strategy

| Scenario | Layer | Test file |
|---|---|---|
| S-001 to S-005 | 3 | `tools/factory/test/scenarios/core-rich-blocks.test.ts`. It runs the cases `syn-fields-*` and `syn-rich-*` through the Node adapter. It also loads `packages/core/dist/index.js` for what a subset case cannot say: an absent `fields`, `params` or `id`, and the one diagnostic. |
| S-006 | 3 | The same file. It builds the 200-block file in the test and times `parse`. |

About 16 cases hold the inputs and the expected trees. One copies the [tree types example](../../docs/spec/tree-types.md#3-json-example), without the heading id fields of SL-59.

## 4. Complexity ledger

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| Folder `packages/core/src/blocks/` and its four files | S-001 to S-006 | Code in `parse/`: that folder is SL-09's and SL-55's, and one more file there makes merges harder |
| `SCHEMA_DOCUMENTS` export of `@tavola/schemas` | S-001, S-002 | A hand-made table of string fields in core: a second home of the schema types |
| `@tavola/schemas` as a runtime dependency of core | S-002, S-005 | A local status rule with no schema: `status` `ok` would be wrong for a body that breaks its schema |
| Rule `fence.info-params` in the Parse rules | S-005 | Leave it to SL-27: the rules table puts it in the Parse stage |

## 5. Names

`@tavola/core` exports no new name. The tree fields come from [tree types](../../docs/spec/tree-types.md#2-types).

| New name | Glossary term | Existing names searched |
|---|---|---|
| `SCHEMA_DOCUMENTS` in `@tavola/schemas` | Schema, from the glossary | `schema`: `SchemaName`, `findSchemaMismatches` |
| `buildRichBlocks`, `buildFrontMatter`, `buildRichBlock` (internal) | Rich block, front matter, with the `build*` verb of names §3 | `build`: `buildFile`, `buildBodyNodes` and `buildFrontMatterNode` in core |
| `toTypedValue` (internal) | JSON value, with the `to*` verb | `toJsonValue` in core |

## 6. Gates

| Gate | Result |
|---|---|
| Simplicity: no structure for a future need | Pass. No catalogue, no extension manifest and no diagnostics past `fence.info-params`. |
| Anti-abstraction: the framework directly, one model for each concept | Pass. The pass calls `parseTavolaYaml` and `findSchemaMismatches` directly. One walk serves front matter and bodies. |
| Appetite | 550 code and config, as the brief forecast. The [size log](../../docs/architecture/size-log.md#1-rows) gives the built size. |

## 7. Read next

- [Research](research.md#1-decisions) and [quickstart](quickstart.md#1-run-the-checks).
- [Tasks](tasks.md): the ordered tasks and the test map.
