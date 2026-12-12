# Diagnostic rule registry

**Status:** current. **Owner:** [validator](../architecture/validator.md).

This file is the only list of validator rule ids. `tavola rules` prints it, and the SARIF rules, the rule pages and the Agent Skill rule card come from it. The [validator](../architecture/validator.md) gives the severity meanings, the fix levels and the configuration rules. The [diagnostic object](diagnostic.md) gives the output form.

## Rule ids

A rule id has the form `category.name`. It matches `^[a-z][a-z0-9]*\.[a-z0-9]+(-[a-z0-9]+)*$` and has 48 characters or fewer. An id is never reused. A renamed rule keeps its old id as a permanent alias. A rule from an extension schema uses the category of the base rule, and its message adds the extension name.

| Category | Problems | In the core set |
|---|---|---|
| `syntax` | Encoding, Tavola YAML, raw HTML, Markdown forms, asset section lines | Yes |
| `fence` | Fence boundaries and fence lines | Yes |
| `meta` | Front matter and the version line | Yes |
| `id` | Heading and block ids | Yes |
| `schema` | Block bodies against their JSON Schema, and the Mermaid subset | Yes |
| `ref` | Names that point to datasets, columns, anchors, assets, sources and extensions | Yes |
| `content` | Data shape, cell types, chart sense, assets, placeholders | Yes |
| `safety` | Hidden content, Unicode controls, links, source hosts | Yes |
| `limit` | Resource limits | Yes |
| `a11y` | Text alternatives and descriptions | No |
| `deck` | Markers, layouts and deck fit | No |
| `theme` | Theme names and theme files | No |
| `export` | PDF export | No |

The core set is every `error` rule in a core category. The conformance suite tests each one, and configuration MUST NOT lower it.

## Registry

Fix: ✅ is `machineApplicable`, `maybe` is `maybeIncorrect`, `fill` is `hasPlaceholders`, and — is no fix. Home is the topic file that owns the rule.

| Rule id | Severity | Stage | Problem | Fix | Home |
|---|---|---|---|---|---|
| `syntax.encoding` | error | Parse | The file is not valid UTF-8. | — | [format](../architecture/format.md) |
| `syntax.bom` | note | Parse | A byte order mark stands at byte 0. | — | [format](../architecture/format.md) |
| `syntax.yaml-feature` | error | Parse | A body or the front matter has an anchor, alias, tag, merge key, directive, second document or duplicate key. | — | [format](../architecture/format.md) |
| `syntax.yaml-implicit-type` | warning | Parse | An unquoted value in a string field is a YAML 1.1 hazard, such as `NO` or `1.10`. | ✅ quote the source text | [format](../architecture/format.md) |
| `syntax.asset-line` | error | Parse | A line in the asset section is not a header line or base64. | — | [packaging](../architecture/packaging.md) |
| `syntax.asset-trailing` | error | Parse | A line that is not empty follows the asset section. | — | [packaging](../architecture/packaging.md) |
| `syntax.mode-undeclared` | warning | Structure | A plain-mode file uses a core block name, so the block stays code. | `maybe` add the version line | [format](../architecture/format.md) |
| `syntax.raw-html` | warning | Structure | Raw HTML, which viewers show as text, is in the body. | `maybe` convert to Markdown | [format](../architecture/format.md) |
| `syntax.html-unpaired` | warning | Structure | One of the four mapped tags has no pair, or has attributes. | `maybe` | [format](../architecture/format.md) |
| `syntax.container-reserved` | warning | Structure | A `:::` container line is in the body. It has no function in v1. | — | [format](../architecture/format.md) |
| `syntax.setext-heading` | warning | Structure | A heading uses the setext form. | `maybe` two fixes | [format](../architecture/format.md) |
| `syntax.indented-code` | note | Structure | A code block uses indentation, not a fence. | — | [format](../architecture/format.md) |
| `fence.document-wrapper` | error | Parse | One fence wraps the whole file. | ✅ with front matter inside and no text outside; else `maybe` | [validator](../architecture/validator.md) |
| `fence.unclosed` | error | Parse | A fence has no closing fence. | ✅ at the end of the file; else `maybe` | [validator](../architecture/validator.md) |
| `fence.length-collision` | error | Parse | A nested fence of the same character closes the outer block early. | ✅ lengthen the outer pair | [validator](../architecture/validator.md) |
| `fence.premature-close` | error | Parse | A stray closing fence follows a Markdown example. | `maybe` | [validator](../architecture/validator.md) |
| `fence.info-params` | error | Parse | Text follows the block name on a fence line. | `maybe` move it into the body | [format](../architecture/format.md) |
| `meta.version-unsupported` | error | Parse | The major version is newer than the validator supports. | — | [packaging](../architecture/packaging.md) |
| `meta.version-missing` | warning | Structure | The suffix, the media type or the user sets Tavola mode, but the front matter has no version line. | `maybe` add `tavola: "1.0"` | [format](../architecture/format.md) |
| `meta.front-matter-missing` | warning | Structure | A plain-mode file has no front matter, so search tools cannot filter it. | `fill` | [format](../architecture/format.md) |
| `meta.field-required` | error | Structure | A file in Tavola mode has no `tavola`, `title`, `description` or `date`. | `fill` | [format](../architecture/format.md) |
| `meta.self-describing` | warning | Structure | The front matter has no `topics` or no `audience`. | `fill` | [format](../architecture/format.md) |
| `meta.unknown-key` | warning | Structure | The front matter has a key that the specification does not define. | `maybe` nearest key | [format](../architecture/format.md) |
| `meta.extension-undeclared` | note | Structure | A dotted fence name is not in `extensions`, so the block stays code. | — | [packaging](../architecture/packaging.md) |
| `id.missing` | error | Structure | A rich block has no `id`. | ✅ derive it from the title, or add the `mermaid` header | [format](../architecture/format.md) |
| `id.invalid` | error | Structure | An id breaks the id form, or is a YAML word such as `no`. | `maybe` | [format](../architecture/format.md) |
| `id.duplicate` | error; warning when an id equals the slug of another heading | Structure | Two targets have the same id. | `maybe` | [format](../architecture/format.md) |
| `id.heading-legacy` | warning | Structure | A heading ends with ` {#id}`. | ✅ change to the comment form | [format](../architecture/format.md) |
| `id.removed` | warning | Structure | An id in the base revision is gone. Runs only with `--base`. | — | [format](../architecture/format.md) |
| `schema.body-parse` | error | Schema | A block body is not valid Tavola YAML or JSON. | — | [components](../architecture/components.md) |
| `schema.required` | error | Schema | A required property, such as `y`, is absent. | `fill` | [components](../architecture/components.md) |
| `schema.enum` | error | Schema | A value is not in the allowed list, such as `type: bars`. | `maybe` nearest value | [components](../architecture/components.md) |
| `schema.value` | error | Schema | A value breaks the type, pattern or range of its schema. | — | [components](../architecture/components.md) |
| `schema.unknown-property` | error | Schema | A top-level body property is not in the schema, so the block shows its placeholder. Keys under `hints` are exempt. | `maybe` nearest name | [components](../architecture/components.md) |
| `schema.diagram-subset` | error | Schema | A `mermaid` block uses a form outside the Tavola subset, such as `click`, `style` or `classDef`. | `maybe` remove `classDef` and `style` lines | [components](../architecture/components.md) |
| `schema.diagram-accessibility` | error | Schema | A `mermaid` diagram has no `accTitle` or no `accDescr`. | `fill` | [components](../architecture/components.md) |
| `ref.dataset-unknown` | error | References | `data` names no dataset in the file. | `maybe` nearest id | [components](../architecture/components.md) |
| `ref.column-unknown` | error | References | A chart field names no column of its dataset. | `maybe` nearest column | [components](../architecture/components.md) |
| `ref.dataset-unused` | error | References | A dataset has `display: none`, and no chart uses it. | — | [components](../architecture/components.md) |
| `ref.anchor-unknown` | warning | References | An internal link names no id or slug. | `maybe` nearest anchor | [format](../architecture/format.md) |
| `ref.asset-unknown` | error | References | A body link to `assets/P` names no embedded asset. | — | [packaging](../architecture/packaging.md) |
| `ref.extension-unpinned` | error | References | An extension block has no pin with a version and a SHA-256 hash. | — | [packaging](../architecture/packaging.md) |
| `ref.source-block-unknown` | error | References | A `blocks` entry of a declared source names no block with `fields`. | `maybe` nearest id | [data-policy](../architecture/data-policy.md) |
| `ref.remote-image-undeclared` | warning | References | An image has a remote URL that no `image` source declares, so it never loads. | `fill` add a source | [data-policy](../architecture/data-policy.md) |
| `content.csv-width` | error | Content | A CSV row has more or fewer cells than the header. | — | [components](../architecture/components.md) |
| `content.value-type` | error | Content | A cell does not parse as its field type, such as `1,200` in a number field. | `maybe` for thousands separators | [components](../architecture/components.md) |
| `content.constraint` | error | Content | A value breaks a Frictionless constraint: `required`, `unique`, `minimum`, `maximum` or `enum`. | — | [components](../architecture/components.md) |
| `content.field-type` | error | Content | A chart puts a field of the wrong type on an axis, such as a string `y`. | — | [components](../architecture/components.md) |
| `content.chart-shape` | error | Content | Chart data breaks a type rule, such as a `pie` with more than 6 slices or a negative value. | — | [components](../architecture/components.md) |
| `content.colour-groups` | error | Content | A chart needs more than 8 colour groups. | — | [components](../architecture/components.md) |
| `content.diagram-near-duplicate` | warning | Content | Two diagram node ids differ only in case or one character. | `maybe` | [components](../architecture/components.md) |
| `content.asset-check` | error | Content | An asset fails its size, SHA-256, magic-byte or media type check. SVG is not an asset type. | — | [packaging](../architecture/packaging.md) |
| `content.fill-marker` | error | Content | A `{{fill: …}}` placeholder is still in the file. | — | [validator](../architecture/validator.md) |
| `safety.tag-character` | error | Safety | A Unicode tag character stands outside an RGI emoji tag sequence. | ✅ remove it | [security](../architecture/security.md) |
| `safety.bidi-control` | error | Safety | A bidi override, U+202D or U+202E, is in the text. | `maybe` remove it | [security](../architecture/security.md) |
| `safety.bidi-unbalanced` | warning; error in code, URLs and ids | Safety | A bidi embedding or isolate, U+202A to U+202C or U+2066 to U+2069, has no pair. | — | [security](../architecture/security.md) |
| `safety.bidi-mark` | warning | Safety | A bidi mark, U+200E, U+200F or U+061C, is in code or a URL. | `maybe` remove it | [security](../architecture/security.md) |
| `safety.invisible-character` | warning; error in URLs, link text, ids, code and keys | Safety | U+200B, U+200C, U+200D, U+2060 or U+FEFF after byte 0 stands outside a script that needs it. | `maybe` remove it | [security](../architecture/security.md) |
| `safety.default-ignorable` | error | Safety | Another default-ignorable code point, or a run of two or more, is in the text. | `maybe` remove it | [security](../architecture/security.md) |
| `safety.variation-selector` | error | Safety | A variation selector has no valid base. | `maybe` remove it | [security](../architecture/security.md) |
| `safety.hidden-comment` | note; warning above 100 characters | Safety | An HTML comment is not one of the three structural forms. | `maybe` delete it | [security](../architecture/security.md) |
| `safety.long-comment` | warning | Safety | A YAML or Mermaid comment is longer than 100 characters. | — | [security](../architecture/security.md) |
| `safety.long-alt-text` | warning | Safety | Alt text or a link title is longer than 250 characters. | — | [security](../architecture/security.md) |
| `safety.link-scheme` | error | Safety | A link uses a scheme other than `https`, `http` or `mailto`, or has a user name. | — | [security](../architecture/security.md) |
| `safety.link-text-mismatch` | warning | Safety | Link text names a domain other than the destination. | — | [security](../architecture/security.md) |
| `safety.mixed-script` | warning | Safety | A word mixes Latin letters with Cyrillic or Greek confusables. | — | [security](../architecture/security.md) |
| `safety.link-definition` | warning | Safety | A link reference definition has no use, or has a title. | `maybe` delete it | [security](../architecture/security.md) |
| `safety.footnote-unused` | warning | Safety | A footnote definition has no reference. | — | [security](../architecture/security.md) |
| `safety.asset-unused` | error | Safety | An asset has no link from the body. | `maybe` delete the asset | [packaging](../architecture/packaging.md) |
| `safety.hints` | note | Safety | A block has `hints` values, which readers see only in "View source". | — | [security](../architecture/security.md) |
| `safety.source-host` | error | Safety | A declared source URL has an IP literal, `localhost`, a port or a special-use name. | — | [data-policy](../architecture/data-policy.md) |
| `limit.exceeded` | error | Any | A file, body, block, row, asset, source, YAML depth or diagram count is over its limit in [pins](../architecture/pins.md). The block shows its source as code. | — | [security](../architecture/security.md) |
| `a11y.image-alt` | warning | Accessibility | An image has no alt text, or has its file name as the text. | `fill` | [components](../architecture/components.md) |
| `a11y.description-weak` | warning | Accessibility | A description has fewer than five words, or equals the title. | — | [components](../architecture/components.md) |
| `deck.marker-unknown` | warning | Structure | A `[!name]` token is not a marker or a GitHub alert, so the block stays a block quote. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.marker-empty` | warning | Structure | A marker block with no content does not stand directly after its heading. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.marker-nested` | error | Structure | A marker block is inside a marker block. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.marker-heading` | error | Structure | A marker block holds a heading. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.marker-lazy` | note | Structure | A marker block has a lazy continuation line. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.layout-unknown` | error | Structure | `[!layout NAME]` names none of the eight layouts. | `maybe` nearest name | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.layout-duplicate` | error | Structure | One slide has a second layout override. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.layout-position` | warning | Structure | A layout override does not stand directly after the slide heading. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.layout-mismatch` | warning | Deck fit | The chosen layout cannot hold the cells, so the slide keeps its automatic layout. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.untitled` | warning | Deck fit | Items stand before the first slide heading. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.title-long` | warning; error above 20 words | Deck fit | A slide title has more than 12 words. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.title-duplicate` | warning | Deck fit | Two slides have the same title. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.over-budget` | warning | Deck fit | An item that cannot split is over the budget of its region. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.split` | note | Deck fit | A part splits into more slides. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.long-section` | note | Deck fit | One heading gives more than 3 slides. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.table-truncated` | warning | Deck fit | A table on a slide has more than 24 body rows. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.statement-slide` | warning | Deck fit | A slide has a title and no content, because all its prose went to the notes. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `deck.continuation-empty` | warning | Deck fit | A continuation slide has no slide content. | — | [views-and-deck](../architecture/views-and-deck.md) |
| `theme.unknown` | note | References | The `theme` name is not available, so the default theme applies. | — | [themes-and-pdf](../architecture/themes-and-pdf.md) |
| `theme.required-token` | error | Schema | A theme file has no value for a required token. | — | [themes-and-pdf](../architecture/themes-and-pdf.md) |
| `theme.value` | error | Schema | A token value in a theme file breaks a type or range rule. | — | [themes-and-pdf](../architecture/themes-and-pdf.md) |
| `theme.contrast` | error | Content | A colour pair in a theme file is below its contrast minimum, so the viewer uses `tavola`. | — | [themes-and-pdf](../architecture/themes-and-pdf.md) |
| `export.alt-absent` | error | PDF export | An image, chart or diagram has no text alternative, so the export stops. | — | [themes-and-pdf](../architecture/themes-and-pdf.md) |

## Names in the analyses

The analyses proposed other names for some rules. Those names are not rule ids. This table maps each to its registry id.

| Name in the analyses | Registry id |
|---|---|
| `syn.fence-unclosed` | `fence.unclosed` |
| `syn.file-wrapper` | `fence.document-wrapper` |
| `syn.fence-nested` | `fence.length-collision` |
| `syn.info-extra` | `fence.info-params` |
| `syn.body-parse` | `schema.body-parse` |
| `syn.yaml-subset` | `syntax.yaml-feature` |
| `syn.yaml-hazard` | `syntax.yaml-implicit-type` |
| `syn.bom`, `syn.mode-undeclared`, `syn.container-reserved`, `syn.html-unpaired` | The same name with the `syntax` category |
| `syn.html-block`, `syn.html-inline` | `syntax.raw-html` |
| `syn.html-comment` | `safety.hidden-comment` |
| `syn.paragraph-id` | `safety.hidden-comment`; paragraphs have no ids in v1 |
| `syn.setext-heading`, `deck.setext-heading` | `syntax.setext-heading` |
| `syn.indented-code` | `syntax.indented-code` |
| `syn.frontmatter-required` | `meta.field-required` |
| `syn.extension-undeclared` | `meta.extension-undeclared` |
| `syn.id-missing`, `syn.id-invalid`, `syn.id-duplicate` | `id.missing`, `id.invalid`, `id.duplicate` |
| `syn.heading-id-legacy` | `id.heading-legacy` |
| `deck.text-budget`, `deck.blocks-per-slide` | `deck.over-budget` |
| `a11y.contrast` | `theme.contrast` |
