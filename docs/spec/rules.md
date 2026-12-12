# Diagnostic rule registry

**Status:** current. **Purpose:** the one list of validator rule ids, with severity, stage, problem, fix and home. **Owner:** [validator](../architecture/validator.md).

This file is the only list of validator rule ids. `tavola rules` prints it, and the SARIF rules, the rule pages and the rule card of the Agent Skill come from it. The [validator](../architecture/validator.md) gives the severity meanings, the fix levels and the configuration rules. The [diagnostic object](diagnostic.md) gives the output form.

## Rule ids

A rule id has the form `category.name`. It matches `^[a-z][a-z0-9]*\.[a-z0-9]+(-[a-z0-9]+)*$` and has 48 characters or fewer. An id is never reused. A renamed rule keeps its old id as a permanent alias. A rule from an extension schema uses the category of the base rule, and its message adds the extension name.

| Category | Problems | In the conformance set |
|---|---|---|
| `syntax` | Encoding, Tavola YAML, raw HTML, Markdown forms | Yes |
| `asset` | The asset section and its links | Yes |
| `fence` | Fence boundaries and fence lines | Yes |
| `meta` | Front matter and the version line | Yes |
| `id` | Heading and block ids | Yes |
| `schema` | Block bodies and front matter values against their JSON Schema, and the Mermaid subset | Yes |
| `ref` | Names that point to datasets, columns, anchors, sources and extensions | Yes |
| `content` | Data shape, cell types, chart sense, fill markers | Yes |
| `safety` | Hidden content, Unicode controls, links, source network hosts, signature delimiters | Yes |
| `limit` | Resource limits | Yes |
| `a11y` | Text alternatives and descriptions | No |
| `deck` | Markers, layouts and deck fit | No |
| `theme` | Theme names and theme files | No |
| `export` | PDF export | No |

The conformance set is every `error` rule in a category marked Yes. The conformance suite tests each one, and configuration MUST NOT lower it.

**One problem, one id.** Each problem gets one rule id. Where two checks meet one input, the validator reports only the owner rule:

| Input | Owner rule | Not reported |
|---|---|---|
| An `id` that breaks the id pattern of a schema | `id.invalid` | `schema.value` |
| A `tavola` value that breaks the pattern of the front matter schema | `meta.version-line` | `schema.value` |
| A value over a limit of a schema that equals a pin limit | `limit.exceeded`; the fallback of [security](../architecture/security.md#7-resource-limits) applies | `schema.value` |
| An axis pair that is valid when swapped | `content.axis-swap` | `content.field-type` |
| One invisible code point alone | `safety.invisible-character` | `safety.default-ignorable` |
| A run of two or more default-ignorable code points | `safety.default-ignorable` | `safety.invisible-character` |
| A second `layout` marker block on one slide | `deck.layout-duplicate` | `deck.layout-position` |

The schemas keep their patterns and limits for editors. The JSON Schemas also require the keys below. These rules report an absent key, never `schema.required`:

| Absent key | Rule id |
|---|---|
| `id` of a rich block | `id.missing` |
| `title`, `description` or `date` of the front matter | `meta.field-required` |
| `tavola`, the version line | `meta.version-line` |

## Registry

Fix gives the [fix level](../architecture/validator.md#4-fixes) and what the fix does. — is no fix. Home is the file that owns the rule. Stage is one of the eight [validator stages](../architecture/validator.md#1-stages). `Any` and `Export` are the two exceptions that the validator names.

| Rule id | Severity | Stage | Problem | Fix | Home |
|---|---|---|---|---|---|
| `syntax.encoding` | error | Parse | The file is not valid UTF-8. | — | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `syntax.bom` | note | Parse | A byte order mark stands at byte 0. | — | [format](../architecture/format.md#6-front-matter) |
| `syntax.yaml-feature` | error | Schema | A body or the front matter has an anchor, alias, tag, merge key, directive, second document or duplicate key. | — | [format](../architecture/format.md#5-tavola-yaml) |
| `syntax.yaml-implicit-type` | warning | Schema | An unquoted value in a string field is a YAML 1.1 hazard, such as `NO` or `1.10`. | `machineApplicable` quote the source text | [format](../architecture/format.md#5-tavola-yaml) |
| `syntax.mode-undeclared` | warning | Structure | A plain-mode file uses the block name `chart` or `dataset`, so the block stays code. | `maybeIncorrect` add the version line | [format](../architecture/format.md#4-rich-blocks) |
| `syntax.extension-undeclared` | note | Structure | A dotted fence name is not in `extensions`, so the block stays code. | — | [format](../architecture/format.md#4-rich-blocks) |
| `syntax.raw-html` | warning | Structure | Raw HTML, other than an HTML comment or a mapped tag, is in the body, and viewers show it as text. Or a mapped tag has attributes or no pair. | `maybeIncorrect` convert to Markdown | [format](../architecture/format.md#8-raw-html-and-comments) |
| `syntax.container-reserved` | warning | Structure | A `:::` container line is in the body. It has no function in v1. | — | [format](../architecture/format.md#9-reserved-containers) |
| `syntax.setext-heading` | warning | Structure | A heading uses the setext form. | `maybeIncorrect` two fixes | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `syntax.indented-code` | note | Structure | A code block uses indentation, not a fence. | — | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `fence.document-wrapper` | error | Parse | One fence wraps the whole file. | `machineApplicable` with front matter inside and no text outside; else `maybeIncorrect` | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.unclosed` | error | Parse | A fence has no closing fence. | `machineApplicable` at the end of the file, where CommonMark already ends the block; else `maybeIncorrect` | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.length-collision` | error | Parse | A nested fence of the same character closes the outer block early. | `machineApplicable` lengthen the outer pair | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.premature-close` | error | Parse | A stray closing fence follows a Markdown example. | `maybeIncorrect` | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.info-params` | warning | Parse | Text follows the block name on a fence line. | `maybeIncorrect` move it into the body | [format](../architecture/format.md#4-rich-blocks) |
| `asset.invalid` | error | Parse | The asset section breaks its grammar, such as a stray line, bad base64, a bad or duplicate path or an unlisted media type. The whole section fails, and the viewer shows it as text. | — | [assets section](assets-section.md#5-diagnostics) |
| `asset.mismatch` | error | Parse | The size or the SHA-256 of one asset does not match its header, so the whole section fails. A magic-byte mismatch fails only that asset. | — | [assets section](assets-section.md#5-diagnostics) |
| `asset.missing` | error | References | The body links `assets/P`, and the section has no entry for `P`. | — | [packaging](../architecture/packaging.md#3-asset-section) |
| `asset.unused` | error | References | An asset has no link from the body, and is not the theme asset that the `theme` key names. | `maybeIncorrect` delete the asset | [packaging](../architecture/packaging.md#3-asset-section) |
| `meta.version-unsupported` | error | Parse | The major version is newer than the validator supports. | — | [packaging](../architecture/packaging.md#4-versions) |
| `meta.version-line` | warning | Structure | A Tavola file has no version line, a second version line, or a version line that breaks the grammar. | `maybeIncorrect` add `tavola: "1.0"` | [format](../architecture/format.md#3-tavola-mode) |
| `meta.front-matter-missing` | warning | Structure | A plain-mode file has no front matter, so search tools cannot filter it. | `hasPlaceholders` | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `meta.field-required` | error | Structure | A file in Tavola mode has no `title`, `description` or `date`. `meta.version-line` covers an absent version line. | `hasPlaceholders` | [format](../architecture/format.md#6-front-matter) |
| `meta.self-describing` | warning | Structure | The front matter has no `topics` or no `audience`. | `hasPlaceholders` | [format](../architecture/format.md#6-front-matter) |
| `meta.unknown-key` | warning | Structure | The front matter has a key that the specification does not define, at the top level or under `deck`. | `maybeIncorrect` nearest key | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `id.missing` | error | Structure | A rich block has no `id`. | `machineApplicable` derive it from the title, or add the `mermaid` header | [format](../architecture/format.md#7-ids) |
| `id.invalid` | error | Structure | An id breaks the id form, or is a YAML word such as `no`. | `maybeIncorrect` | [format](../architecture/format.md#7-ids) |
| `id.duplicate` | error | Structure | Two explicit ids are equal. | `maybeIncorrect` | [format](../architecture/format.md#7-ids) |
| `id.heading-legacy` | warning | Structure | A heading ends with ` {#id}`. | `machineApplicable` change to the comment form | [format](../architecture/format.md#7-ids) |
| `id.removed` | warning | Structure | An id in the base revision is gone. Runs only with `--base`. | — | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `id.paragraph` | note | Structure | An id comment stands at the end of a paragraph. Paragraphs have no ids in v1. | — | [format](../architecture/format.md#7-ids) |
| `schema.body-parse` | error | Schema | A block body is not valid Tavola YAML or JSON. | — | [components](../architecture/components.md#11-validator-checks) |
| `schema.required` | error | Schema | A required property is absent, such as `y`, or `accTitle` or `accDescr` in a `mermaid` diagram. | `hasPlaceholders` | [components](../architecture/components.md#11-validator-checks) |
| `schema.enum` | error | Schema | A value is not in the allowed list, such as `type: bars`. | `maybeIncorrect` nearest value | [components](../architecture/components.md#2-catalogue-entries-and-versions) |
| `schema.value` | error | Schema | A value breaks the type, pattern or range of its schema. The owner rules above take an `id` pattern, a `tavola` pattern and a pin limit. | — | [components](../architecture/components.md#11-validator-checks) |
| `schema.unknown-property` | error | Schema | A top-level body property is not in the schema, so the block shows its placeholder. Keys under `hints` are exempt. | `maybeIncorrect` nearest name | [components](../architecture/components.md#2-catalogue-entries-and-versions) |
| `schema.diagram-subset` | error | Schema | A `mermaid` block uses a form outside the Tavola subset, such as `click`, `style` or `classDef`. | `maybeIncorrect` remove `classDef` and `style` lines | [components](../architecture/components.md#11-validator-checks) |
| `ref.dataset-unknown` | error | References | `data` names no dataset in the file. | `maybeIncorrect` nearest id | [components](../architecture/components.md#11-validator-checks) |
| `ref.column-unknown` | error | References | A chart field names no column of its dataset. | `maybeIncorrect` nearest column | [components](../architecture/components.md#11-validator-checks) |
| `ref.dataset-unused` | error | References | No chart uses a `display: none` dataset, or one of its columns. | — | [components](../architecture/components.md#11-validator-checks) |
| `ref.anchor-unknown` | warning | References | An internal link names no id or slug. | `maybeIncorrect` nearest anchor | [format](../architecture/format.md#12-diagnostics-of-this-area) |
| `ref.extension-unpinned` | error | References | The `extensions` pin of an extension block has a version but no SHA-256 hash. | `machineApplicable` add the hash of the installed module | [packaging](../architecture/packaging.md#5-unknown-content-and-fallback) |
| `ref.requires-unlisted` | error | References | A name in `requires` is not a key of `extensions`. | — | [packaging](../architecture/packaging.md#62-pins) |
| `ref.extension-absent` | error | References | A block uses an extension in `requires`, and no installed module matches its pin. The block shows its placeholder. An extension that is not in `requires` gives no diagnostic. | — | [packaging](../architecture/packaging.md#62-pins) |
| `ref.source-block-unknown` | error | References | A `blocks` entry of a declared source names no block with `fields`. | `maybeIncorrect` nearest id | [data-policy](../architecture/data-policy.md#3-declare-a-source) |
| `ref.remote-image-undeclared` | warning | References | An image has a remote URL that no `image` source declares, so it never loads. | `hasPlaceholders` add a source | [data-policy](../architecture/data-policy.md#3-declare-a-source) |
| `content.csv-width` | error | Content | A CSV row has more or fewer cells than the header. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.csv-header` | error | Content | The `fields` keys differ from the CSV header names. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.value-type` | error | Content | A cell does not parse as its field type, such as `1,200` in a number field. | `maybeIncorrect` for thousands separators | [components](../architecture/components.md#11-validator-checks) |
| `content.field-type` | error | Content | A chart puts a field of the wrong type on an axis, such as a string `y`, and the swapped pair is not valid. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.chart-option` | error | Content | The chart type does not allow a key, such as `sort` on a `line`. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.duplicate-point` | error | Content | Two rows have the same `x` and `series`, and the chart has no `aggregate`. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.group-count` | error | Content | A chart other than a `pie` or `donut` needs more than 8 colour groups. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.pie-data` | error | Content | A `pie` or `donut` has fewer than 2 or more than 6 slices, a negative value or a zero sum. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.axis-swap` | warning | Content | `x` and `y` look swapped: the pair is wrong, and the swapped pair is valid. It replaces `content.field-type`. | `maybeIncorrect` swap them | [components](../architecture/components.md#11-validator-checks) |
| `content.pie-small-slice` | warning | Content | A `pie` or `donut` slice is less than 3% of the total. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.percent-scale` | warning | Content | A `percent` column holds a value above 1.5. | — | [components](../architecture/components.md#11-validator-checks) |
| `content.diagram-near-duplicate` | warning | Content | Two diagram node ids differ only in case or one character. | `maybeIncorrect` | [components](../architecture/components.md#11-validator-checks) |
| `content.pipe-table` | note | Content | A GFM pipe table is for display only, so a chart cannot use it as data. | `maybeIncorrect` convert it to a `dataset` block, with types that a person or agent confirms | [components](../architecture/components.md#3-the-dataset-block) |
| `content.fill-marker` | error | Content | A `{{fill: …}}` fill marker is still in the file. | — | [validator](../architecture/validator.md#4-fixes) |
| `safety.tag-character` | error | Safety | A Unicode tag character stands outside an RGI emoji tag sequence. | `machineApplicable` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.bidi-control` | error | Safety | A bidi override, U+202D or U+202E, is in the text. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.bidi-unbalanced` | warning; error in code, URLs and ids | Safety | A bidi embedding or isolate, U+202A to U+202C or U+2066 to U+2069, has no pair. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.bidi-mark` | warning | Safety | A bidi mark, U+200E, U+200F or U+061C, is in code or a URL. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.invisible-character` | warning; error in URLs, link text, ids, code and keys | Safety | One U+200B, U+200C, U+200D, U+2060 or U+FEFF after byte 0 stands alone outside a script that needs it. A run is `safety.default-ignorable`. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.default-ignorable` | error | Safety | Another default-ignorable code point, or a run of two or more default-ignorable code points of any kind, is in the text. A run replaces `safety.invisible-character`. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.variation-selector` | error | Safety | A variation selector has no valid base. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.hidden-comment` | note; warning above 100 characters | Safety | An HTML comment is not a heading id comment, a paragraph id comment (`id.paragraph`) or the asset section. | `maybeIncorrect` delete it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.long-comment` | warning | Safety | A YAML or Mermaid comment is longer than 100 characters. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.long-alt-text` | warning | Safety | Alt text or a link title is longer than 250 characters. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.link-scheme` | error | Safety | A link target uses a scheme other than `https`, `http` or `mailto`, such as `javascript:`, `data:` or `file:`. Or a URL has a user name or a password, or the target does not parse. | — | [security](../architecture/security.md#3-links) |
| `safety.link-text-mismatch` | warning | Safety | Link text names a domain other than the destination. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.mixed-script` | warning | Safety | A word mixes Latin letters with Cyrillic or Greek confusables. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.link-definition` | warning | Safety | A link reference definition has no use, or has a title. | `maybeIncorrect` delete it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.footnote-unused` | warning | Safety | A footnote definition has no reference. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.hints` | note | Safety | A block has `hints` values, which readers see only in "View source". | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.signature-delimiter` | error | Safety | A signature delimiter string stands on a line other than line 2. | — | [security](../architecture/security.md#9-signature) |
| `safety.source-host` | error | Safety | A declared source URL has an IP literal, `localhost`, a user name, a port or a special-use name. | — | [data-policy](../architecture/data-policy.md#3-declare-a-source) |
| `limit.exceeded` | error | Any | A file, body, block, row, asset, source, YAML depth or diagram count is over its limit in [pins](../architecture/pins.md#10-resource-limits). [Security](../architecture/security.md#7-resource-limits) gives what the viewer shows. | — | [security](../architecture/security.md#7-resource-limits) |
| `a11y.image-alt` | warning | Accessibility | An image has no alt text, or has its file name as the text. | `hasPlaceholders` | [security](../architecture/security.md#4-images) |
| `a11y.description-weak` | warning | Accessibility | A description has fewer than five words, or equals the title. | — | [components](../architecture/components.md#11-validator-checks) |
| `deck.marker-unknown` | warning | Structure | A `[!name]` token is not a marker or a GitHub alert, so the block stays a block quote. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-empty` | warning | Structure | An empty marker block, other than `layout`, stands where it has no effect: not directly after its heading, or an empty `notes-only`. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-duplicate` | error | Structure | A marker block holds two view markers, or two `layout` markers. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-nested` | error | Structure | A marker block is inside a marker block. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-heading` | error | Structure | A marker block holds a heading. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-lazy` | note | Structure | A marker block has a lazy continuation line. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.layout-unknown` | error | Structure | `[!layout NAME]` names none of the eight layouts. | `maybeIncorrect` nearest name | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.layout-duplicate` | error | Structure | One slide has a second `layout` marker block. It replaces `deck.layout-position` for that block. | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.layout-position` | warning | Structure | The one `layout` marker block of a slide does not stand directly after the slide heading. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.layout-mismatch` | warning | Deck fit | The chosen layout cannot hold the cells, so the slide keeps its automatic layout. | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.untitled` | warning | Deck fit | Items stand before the first slide heading. | — | [views-and-deck](../architecture/views-and-deck.md#2-slide-boundaries) |
| `deck.title-long` | warning; error above 20 words | Deck fit | A slide title is over the slide title limit in [pins](../architecture/pins.md#14-deck-budgets). | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.title-duplicate` | warning | Deck fit | Two slides have the same title. | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.over-budget` | warning | Deck fit | An item that cannot split is over the budget of its slide region. A table over the slide table limit gives `deck.table-truncated` instead. | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.split` | note | Deck fit | A part splits into more parts. | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.long-section` | note | Deck fit | One heading gives more than 3 parts. | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.table-truncated` | warning | Deck fit | A table on a slide is over the slide table limit in [pins](../architecture/pins.md#14-deck-budgets). | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.notes-long` | note | Deck fit | The speaker notes of a slide are over the speaker notes limit in [pins](../architecture/pins.md#14-deck-budgets). | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.diagram-size` | warning | Deck fit | A diagram has more than 30 nodes or 40 messages. | — | [components](../architecture/components.md#5-the-mermaid-block) |
| `deck.statement-slide` | warning | Deck fit | A slide shows only its title, because all its prose went to the notes. | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `deck.break-empty` | warning | Deck fit | A thematic break starts a part with no slide items. | — | [views-and-deck](../architecture/views-and-deck.md#7-deck-diagnostics) |
| `theme.unknown` | note | References | The `theme` name is not available, so the default theme applies. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#3-theme-names-and-resolution) |
| `theme.required-token` | error | Schema | A theme file has no value for a required token. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#4-theme-compiler) |
| `theme.value` | error | Schema | A token value in a theme file breaks a type or range rule. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#4-theme-compiler) |
| `theme.contrast` | error | Accessibility | A colour pair in a theme file is below its contrast minimum, so the viewer uses `tavola`. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#4-theme-compiler) |
| `export.alt-absent` | error | Export | An image, chart or diagram has no text alternative, so the export stops. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#5-pdf-export) |

## Other names

The names below are not rule ids. Each maps to its registry id. The R-PKG ids name requirements of the asset section.

| Other name | Registry id |
|---|---|
| `syn.fence-unclosed` | `fence.unclosed` |
| `syn.file-wrapper` | `fence.document-wrapper` |
| `syn.fence-nested` | `fence.length-collision` |
| `syn.info-extra` | `fence.info-params` |
| `syn.body-parse` | `schema.body-parse` |
| `syn.yaml-subset` | `syntax.yaml-feature` |
| `syn.yaml-hazard` | `syntax.yaml-implicit-type` |
| `syn.bom`, `syn.mode-undeclared`, `syn.container-reserved`, `syn.extension-undeclared` | The same name with the `syntax` category |
| `syn.html-block`, `syn.html-inline`, `syn.html-unpaired` | `syntax.raw-html` |
| `syn.html-comment` | `safety.hidden-comment` |
| `syn.paragraph-id` | `id.paragraph` |
| `syn.setext-heading`, `deck.setext-heading` | `syntax.setext-heading` |
| `syn.indented-code` | `syntax.indented-code` |
| `syn.frontmatter-required` | `meta.field-required` |
| `syn.id-missing`, `syn.id-invalid`, `syn.id-duplicate` | `id.missing`, `id.invalid`, `id.duplicate` |
| `syn.heading-id-legacy` | `id.heading-legacy` |
| `deck.text-budget`, `deck.blocks-per-slide` | `deck.over-budget` |
| R-PKG-006 (a duplicate path, a stray line, or a break of R-PKG-003 or R-PKG-004) | `asset.invalid` |
| R-PKG-009 | `asset.unused` |
| R-PKG-006 (a size or SHA-256 mismatch), R-PKG-007 (magic bytes) | `asset.mismatch` |
| `a11y.contrast` | `theme.contrast` |
