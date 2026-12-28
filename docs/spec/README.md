# Specification reference

**Status:** current. **Purpose:** the index of the normative reference files and schemas, with the topic file that maintains each one. **Owner:** specification editor.

This folder holds the normative reference: grammars, types, schemas and registries. Each file has one topic file that maintains it: the **Owner:** field of its header names it. The topic file gives the rules and their reasons. The spec file gives the exact form.

## Spec files

| File | Content | Topic file |
|---|---|---|
| [tavola-grammar.md](tavola-grammar.md) | Grammar of the Tavola layer and of Tavola YAML | [format](../architecture/format.md) |
| [tree-types.md](tree-types.md) | TypeScript types of the Tavola tree, with a JSON example | [format](../architecture/format.md) |
| [layout-blocks.md](layout-blocks.md) | Syntax, tree, fallback and requirements of the six layout blocks | [format](../architecture/format.md) |
| [assets-section.md](assets-section.md) | Layout of the asset section at the end of a file | [packaging](../architecture/packaging.md) |
| [dataset-csv.md](dataset-csv.md) | CSV dialect of the `csv` key, and the lexical form of each field type | [components](../architecture/components.md) |
| [mermaid-subset.md](mermaid-subset.md) | Tavola subset of Mermaid for the `mermaid` block | [components](../architecture/components.md) |
| [engine-config.md](engine-config.md) | Locked configuration of Mermaid and Vega-Lite | [components](../architecture/components.md) |
| [scene-format.md](scene-format.md) | Scene format, scene checks, catalogue entry and extension contract | [components](../architecture/components.md) |
| [deck-model.md](deck-model.md) | Deck model that the core makes from the tree | [views-and-deck](../architecture/views-and-deck.md) |
| [renderer-api.md](renderer-api.md) | Module interface of the renderer: `render()`, `RenderOptions` and `TavolaView` | [browser](../architecture/browser.md) |
| [signature-line.md](signature-line.md) | Grammar of the signature line and the v1 scheme | [security](../architecture/security.md) |
| [rules.md](rules.md) | Registry of every diagnostic rule id | [validator](../architecture/validator.md) |
| [diagnostic.md](diagnostic.md) | Fields of the diagnostic object | [validator](../architecture/validator.md) |
| [fragment.md](fragment.md) | Fragment grammar of the Tavola media type | [search-and-citations](../architecture/search-and-citations.md) |
| [citation.md](citation.md) | Citation object and the re-anchor procedure | [search-and-citations](../architecture/search-and-citations.md) |
| [search-records.md](search-records.md) | Search chunk record and MCP search result | [search-and-citations](../architecture/search-and-citations.md) |
| [conformance.md](conformance.md) | Form of a specification example, a conformance case and a browser case | [implementation](../architecture/implementation.md) |

## JSON Schemas

| Schema | Content | Topic file |
|---|---|---|
| [front-matter.schema.json](schemas/front-matter.schema.json) | Front matter in Tavola mode | [format](../architecture/format.md) |
| [extension-manifest.schema.json](schemas/extension-manifest.schema.json) | Extension manifest | [packaging](../architecture/packaging.md) |
| [chart.schema.json](schemas/chart.schema.json) | Body of a `chart` block | [components](../architecture/components.md) |
| [dataset.schema.json](schemas/dataset.schema.json) | Body of a `dataset` block | [components](../architecture/components.md) |
| [kpi.schema.json](schemas/kpi.schema.json) | Body of a `kpi` block | [components](../architecture/components.md) |
| [theme.schema.json](schemas/theme.schema.json) | Theme file, one DTCG resolver file | [themes-and-pdf](../architecture/themes-and-pdf.md) |
| [policy.schema.json](schemas/policy.schema.json) | Organisation policy, a viewer configuration | [data-policy](../architecture/data-policy.md) |
| [diagnostic.schema.json](schemas/diagnostic.schema.json) | One validator diagnostic | [validator](../architecture/validator.md) |
