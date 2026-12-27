# Brief: rich blocks and front matter fields

> **Summary**
> - **What:** the Tavola tree has no rich blocks and no front matter values, so no later stage can read a chart, a dataset or the title.
> - **Who:** each session that builds SL-12, SL-21, SL-27 or SL-39 on the tree, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 550 lines of code and config. Heading ids and slugs move to a new slice, SL-59.

**Status:** approved by the project lead on 27 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [format §4](../../docs/architecture/format.md#4-rich-blocks), [format §6](../../docs/architecture/format.md#6-front-matter).

## 1. Problem

SL-09 makes every fence a `code` node, and it keeps the front matter as raw text only. SL-54 gives a Tavola YAML parser, but nothing calls it. So the tree has no `richBlock` node, no `params` and no `fields`. The renderer, the validator, the writer and the indexer all need them ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)).

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-10 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about ten scenarios. `@tavola/core` already uses `@tavola/schemas` in the CALM model, so the model does not change. The plan records owner decision U55. |
| Appetite | 550 changed lines of code and config: schema types about 150, front matter fields about 60, rich blocks about 300 and the wiring about 40 |
| Forecast | 550 code and config, 195 tests, 1,260 test data and 600 review fixes: 2,605 in total. The closest slice is SL-54 ([size log](../../docs/architecture/size-log.md#1-rows)), with tests at 0.35 of code. The test data is about 18 parser cases at the 70 lines of each SL-09 case. |
| Risk class | high: `packages/core/src/` |

The slice has three parts:

- **Schema types.** A plain scalar in a field of type string keeps its source text, so `tavola: 1.10` gives `"1.10"` ([tavola-grammar §8](../../docs/spec/tavola-grammar.md#8-tavola-yaml)). One function reads the type of each field from its JSON Schema. A field with no schema keeps the default typing of SL-54.
- **Front matter fields.** The YAML front matter value goes through `parseTavolaYaml`, then the schema types, into `FrontMatter.fields`. `fields` is absent for TOML, for a parse error and for a value that is not a mapping.
- **Rich blocks.** A pass after the tree builder turns each fence that format §4 names into a `richBlock` node. It reads the mode, the version and the `extensions` keys. It fills `name`, `kind`, `fence`, `bodyPosition`, `value`, `params`, `payload` and `id`. `status` is `ok` when the body parses and matches its schema. A body that does not is `invalid`, and a listed extension block is `unsupported`. An undotted name of a newer minor version stays code until O49 closes. A fence with extra info words gives `fence.info-params`.

Shared paths: `packages/core/src/parse/parse.ts`, `packages/core/package.json`, `conformance/cases/syn/` and the roadmap rows of SL-10 and SL-59. SL-55 edits the tree builder, which this slice leaves alone.

## 3. Non-goals

- No heading ids and no slugs. They move to SL-59, which needs SL-55 for the comment nodes and O35 for the slug rule.
- No Structure or Schema diagnostics, such as `id.missing`, `schema.body-parse` or `syntax.yaml-feature`. They belong to the validator of SL-27. This slice gives only the Parse rule `fence.info-params`.
- No Mermaid subset check. The `mermaid` status reads only its header. SL-24 owns the subset.
- No extension catalogue. An extension block keeps its raw body, with `kind` `unknown`.
- No writer and no viewer output.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The schema type walk misses a `$ref`, `oneOf` or `items` form | A value gets the wrong type | Cases for each form that the five schemas use. A form outside them keeps the default typing. |
| Many large bodies take superlinear time | A parse that hangs a caller | SL-54's limits apply to each body. A case with many blocks, with a time bound. |
| `@tavola/schemas` moves from a dev to a runtime dependency of core | A larger core bundle | The plan measures it. The CALM link already exists. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Next step

The project lead approves the lane, the appetite and the split of heading ids into SL-59. Then run `/speckit-specify`.
