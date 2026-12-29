# Diagnostic rule registry

**Status:** current. **Purpose:** the one list of validator rule ids, with the severity, stage, trigger, fix and home of each. **Owner:** [validator](../architecture/validator.md).

This file is the only list of validator rule ids. `tavola rules` prints it, and the SARIF rules, the rule pages and the `references/rules.md` file of the Agent Skill come from it. Each row holds the full trigger of its rule. Topic files name the rule id and link here. The [validator](../architecture/validator.md) gives the severity meanings and the configuration rules. The [diagnostic object](diagnostic.md) gives the output form and the fix rules.

## Rule ids

A rule id has the form `category.name`. It matches `^[a-z][a-z0-9]*\.[a-z0-9]+(-[a-z0-9]+)*$` and has 48 characters or fewer. Tavola never reuses an id. A renamed rule keeps its old id as a permanent alias. A rule from an extension schema uses the category of the base rule, and its message adds the extension name.

| Category | Problems | In the conformance set |
|---|---|---|
| [`syntax`](#syntax-rules) | Encoding, Tavola YAML, raw HTML, Markdown forms, block names | Yes |
| [`asset`](#asset-rules) | The asset section and its links | Yes |
| [`fence`](#fence-rules) | Fence boundaries and fence lines | Yes |
| [`meta`](#meta-rules) | Front matter and the version line | Yes |
| [`id`](#id-rules) | Heading and block ids | Yes |
| [`schema`](#schema-rules) | Block bodies and front matter values against their JSON Schema, and the Mermaid subset | Yes |
| [`ref`](#ref-rules) | Names that point to datasets, columns, anchors, data sources and extensions | Yes |
| [`content`](#content-rules) | Data shape, table cell types, chart sense, fill markers | Yes |
| [`safety`](#safety-rules) | Hidden content, Unicode controls, links, the network hosts of data sources, signature delimiters | Yes |
| [`limit`](#limit-rules) | Resource limits | Yes |
| [`a11y`](#a11y-rules) | Text alternatives and descriptions | No |
| [`deck`](#deck-rules) | Markers, layouts and deck fit | No |
| [`theme`](#theme-rules) | Theme names and theme files | No |
| [`policy`](#policy-rules) | Organisation policy files | No |
| [`export`](#export-rules) | PDF export | No |

The conformance set is every `error` rule in a category marked Yes. The error form of a rule with a split severity, such as `safety.bidi-unbalanced` in code, is also in the set. The conformance suite tests each one, and configuration MUST NOT lower it.

**One problem, one id.** Each problem gets one rule id. Where two checks meet one input, the validator reports only the rule of the middle column:

| Input | Rule reported | Not reported |
|---|---|---|
| An `id` that breaks the id pattern of a schema | `id.invalid` | `schema.value` |
| Any problem with the `tavola` value, such as `tavola: 01` or a value that breaks the pattern of the front matter schema | `meta.version-line` | `syntax.yaml-implicit-type`, `schema.value` |
| An unquoted value of another key with a form of the hazard table in [tavola-grammar](tavola-grammar.md#8-tavola-yaml), such as `id: no` | `syntax.yaml-implicit-type` | The pattern rule of that key, such as `id.invalid` or `schema.value` |
| A value over a schema limit that equals a resource limit in [pins](../architecture/pins.md#10-resource-limits), other than a field length | `limit.exceeded`; the fallback of [security](../architecture/security.md#7-resource-limits) applies | `schema.value` |
| A YAML feature outside Tavola YAML, in a block body or the front matter | `syntax.yaml-feature` | `schema.body-parse` |
| A second top-level `tavola:` line, which is also a duplicate YAML key | `meta.version-line` | `syntax.yaml-feature` |
| A front matter or a block body that does not parse, or that is not one mapping or object, such as `title: "unclosed` | `schema.body-parse`. Stage 2 skips the key and id checks of that front matter or body. | The stage 2 rules of its keys and its id, such as `meta.field-required`, `meta.self-describing`, `meta.unknown-key` and `id.missing` |
| A fence that gives `syntax.block-unknown-newer`, such as a `timeline` block with no `id` | `syntax.block-unknown-newer` | The `id`, `schema`, `ref` and `content` rules of that block, such as `id.missing` |
| An axis pair that is valid when swapped | `content.axis-swap` | `content.field-type` |
| A chart over the series ceiling in [pins](../architecture/pins.md#10-resource-limits). Such a chart is always over the colour group limit too. | `content.group-count`; the fallback of [security](../architecture/security.md#7-resource-limits) applies | `limit.exceeded` |
| A `grid` over the card limit, or a `toc` over the file's `toc` limit, in [pins](../architecture/pins.md#10-resource-limits). The block shows by its fallback. | `syntax.layout-invalid` | `limit.exceeded` |
| One invisible code point alone | `safety.invisible-character` | `safety.default-ignorable` |
| A run of two or more code points of `safety.invisible-character` or `safety.default-ignorable` | `safety.default-ignorable` | `safety.invisible-character` |
| A tag character, bidi control, bidi mark or variation selector | The rule of its own row | `safety.default-ignorable` |
| A second `layout` marker block on one slide | `deck.layout-duplicate` | `deck.layout-position` |
| A dataset `fields` key that fails `propertyNames`, such as an empty key or one over the header name length in [pins](../architecture/pins.md#10-resource-limits) | `content.csv-header`. This schema failure skips no stage. | `schema.value` |
| A YAML string value that holds a fill marker and fails its schema, such as `date: "{{fill: date}}"` | `content.fill-marker`. This schema failure skips no stage. | The schema rule of that value, such as `schema.value` |

The schemas keep their patterns and limits for editors. The JSON Schemas also require the keys below. These rules report an absent key, never `schema.required`:

| Absent key | Rule id |
|---|---|
| `id` of a rich block | `id.missing` |
| `tavola`, `title`, `description` or `date` of the front matter in Tavola mode | `meta.field-required` |

Writer rules, such as W01 to W21 of [format](../architecture/format.md#11-canonical-writer-rules) and R-PKG-005 of the [asset section](assets-section.md#3-asset-section-rules), bind a program that writes a file. The validator reports a writer rule only where a registry row names the problem. So no rule reports the entry order, the empty lines or the `EOL` form of the asset section, because a parser accepts each one.

## Files of a newer minor version

A file declares a newer minor version when its version line has the major version that the validator supports and a higher minor version. In such a file, `meta.unknown-key`, `schema.unknown-property`, `schema.enum` and `ref.extension-unpinned` report `note` in place of their registry severity. `syntax.block-unknown-newer` applies only to such a file. Every other rule keeps its severity. [Packaging](../architecture/packaging.md#5-unknown-content-and-fallback) gives what the viewer shows.

The declared version is part of the file, not configuration. So this rule does not lower the conformance set. The conformance suite tests each of these rules in both kinds of file.

## Validator requirements

A validator of the Validator class ([implementation §4.1](../architecture/implementation.md#41-classes)) meets these requirements. The conformance cases of the `val` area cite them.

| Id | Requirement |
|---|---|
| R-VAL-001 | A validator MUST run the stages in the order of [validator §1](../architecture/validator.md#1-stages), and MUST apply its skip rules. |
| R-VAL-002 | A validator MUST report one problem with the one rule id that the [one problem, one id](#rule-ids) table gives. |
| R-VAL-003 | A validator MUST report a rule when its registry trigger holds, with the severity of its row, and MUST NOT report it otherwise. |
| R-VAL-004 | In a file of a newer minor version, a validator MUST use the severities of [that section](#files-of-a-newer-minor-version). |
| R-VAL-005 | A diagnostic MUST start at the first byte of the text that its trigger names. That text is a key, a value, a fence line, a node or a tag. A diagnostic about the whole file or the whole front matter starts at line 1, column 1. |

## Registry

Severity is `error`, `warning` or `note`; the [validator](../architecture/validator.md#3-diagnostics) gives their meanings. Stage is one of the eight [validator stages](../architecture/validator.md#1-stages). `Any` and `Export` are the two exceptions that the validator names. Fix gives the [fix level](../architecture/validator.md#4-fixes) and what the fix does. — is no fix. Home is the section that states the rule that the check applies. A link to [pins](../architecture/pins.md#10-resource-limits) gives each threshold.

### Syntax rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `syntax.encoding` | error | Parse | The file is not valid UTF-8. | — | [tavola-grammar](tavola-grammar.md#2-file-regions) |
| `syntax.bom` | note | Parse | A UTF-8 byte order mark stands at byte 0. | — | [format](../architecture/format.md#6-front-matter) |
| `syntax.yaml-feature` | error | Schema | A body or the front matter has a YAML feature outside Tavola YAML. These are a directive, a document marker in a body, a second document and an anchor. Others are an alias, a tag, a complex key (`? `), the merge key `<<` and a duplicate key. | — | [tavola-grammar](tavola-grammar.md#8-tavola-yaml) |
| `syntax.yaml-implicit-type` | warning | Schema | An unquoted value in a string field has a form of the hazard table in [tavola-grammar](tavola-grammar.md#8-tavola-yaml), such as `NO` or `1.10`. The [one problem, one id](#rule-ids) table gives the `tavola` key to `meta.version-line`. | `machineApplicable` quote the source text | [format](../architecture/format.md#5-tavola-yaml) |
| `syntax.mode-undeclared` | warning | Structure | A `chart` or `dataset` fence is in a plain-mode file, so the block stays code. | `maybeIncorrect` add the version line | [format](../architecture/format.md#4-rich-blocks) |
| `syntax.extension-undeclared` | note | Structure | In Tavola mode, a dotted fence name is not a key of `extensions`, so the block stays code. | — | [format](../architecture/format.md#4-rich-blocks) |
| `syntax.block-unknown-newer` | note | Structure | In a file that declares a newer minor version, an undotted fence name is not a built-in name of the version that the validator supports. It is also not a name or alias in Linguist, Shiki, Prism or highlight.js, so `python` stays a code block. The block shows its placeholder. | — | [packaging](../architecture/packaging.md#5-unknown-content-and-fallback) |
| `syntax.raw-html` | warning | Structure | Raw HTML is in the body, other than an HTML comment and the four mapped tags of [format](../architecture/format.md#8-raw-html-and-comments). A `<script>` line is raw HTML too. Or a mapped tag has attributes, is not lowercase, or has no pair in its paragraph, heading or table cell. Or two pairs overlap, such as `<sub><sup></sub></sup>`. Viewers show raw HTML as text. | `maybeIncorrect` convert each tag that has a CommonMark or GFM form to Markdown | [format](../architecture/format.md#8-raw-html-and-comments) |
| `syntax.container-reserved` | warning | Structure | A `:::` container line is in the body. It has no function in v1. A layout container in Tavola mode and a `card` container give other rules. | — | [format](../architecture/format.md#9-reserved-containers) |
| `syntax.layout-invalid` | warning | Structure | A `grid`, `details` or `toc` container has `status` `invalid`, so the viewer shows its content in place. | — | [layout blocks](layout-blocks.md#1-layout-containers) |
| `syntax.card-container` | warning | Structure | A `card` container is in the body. In v1 a heading inside a `grid` makes a card. | `maybeIncorrect` make the label a heading, and remove the fence lines | [layout blocks](layout-blocks.md#2-grid-and-cards) |
| `syntax.setext-heading` | warning | Structure | A heading uses the setext form, against writer rule W04. | `maybeIncorrect` two fixes: add a blank line before the underline, or write an ATX heading | [format](../architecture/format.md#11-canonical-writer-rules) |
| `syntax.indented-code` | note | Structure | A code block uses indentation, not a fence, against writer rule W10. | — | [format](../architecture/format.md#11-canonical-writer-rules) |

### Asset rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `asset.invalid` | error | Parse | The asset section breaks its grammar or R-PKG-006. Examples are a stray line, text after the section, bad base64 (R-PKG-003), a bad path (R-PKG-004), a duplicate path and an unlisted media type. A space or tab at the end of a header or base64 line also breaks the grammar (R-PKG-005). A stray line is a line in the section that the grammar does not allow. The whole section fails, and the viewer shows it as text. | — | [assets section](assets-section.md#3-asset-section-rules) |
| `asset.mismatch` | error | Parse | The decoded length or the SHA-256 of one asset does not match its header line (R-PKG-006, R-PKG-010), so the whole section fails. A magic-byte mismatch (R-PKG-007) fails only that asset. | — | [assets section](assets-section.md#3-asset-section-rules) |
| `asset.missing` | error | References | The body links `assets/P`, and the section has no entry for `P`. | — | [packaging](../architecture/packaging.md#3-asset-section) |
| `asset.unused` | error | References | An asset has no link from the body, and is not the theme asset that the `theme` key names (R-PKG-009). | `maybeIncorrect` delete the asset | [packaging](../architecture/packaging.md#3-asset-section) |

### Fence rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `fence.document-wrapper` | error | Parse | One fence wraps the whole file: the wrapper test of [fence repair](../architecture/validator.md#6-fence-repair) is true. | `machineApplicable` with front matter inside and no text outside; else `maybeIncorrect` | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.unclosed` | error | Parse | A fence has no closing fence. Either a rich block with a YAML body holds a fence line, or a fence is open at the end of the file. | `machineApplicable` at the end of the file, where CommonMark already ends the block; else `maybeIncorrect` | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.length-collision` | error | Parse | A fence pair holds a fence line of the same character, as long as the pair's fences or longer. So the outer block closes early. | `machineApplicable` lengthen the outer pair | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.premature-close` | error | Parse | A stray closing fence follows a Markdown example. The only open fence is a bare fence on the last line, and a Markdown example closed earlier at depth 0. | `maybeIncorrect` | [validator](../architecture/validator.md#6-fence-repair) |
| `fence.info-params` | warning | Parse | Text follows the block name in the info string of a fence line. | `maybeIncorrect` move it into the body | [format](../architecture/format.md#4-rich-blocks) |

### Meta rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `meta.version-unsupported` | error | Parse | The major version on the version line is newer than the validator supports. The viewer uses fallback level 1. | — | [packaging](../architecture/packaging.md#4-versions) |
| `meta.version-line` | warning | Structure | The front matter has a second top-level line that starts with `tavola:`. Or its version line does not match `version-line` of [tavola-grammar](tavola-grammar.md#3-front-matter-and-the-version-line). It reports every problem with the `tavola` value. `meta.field-required` reports an absent version line. | `maybeIncorrect`. A second line: delete it. A line that breaks the grammar: no fix. | [format](../architecture/format.md#3-tavola-mode) |
| `meta.front-matter-missing` | warning | Structure | A plain-mode file has no front matter, so search tools cannot filter it. | `hasPlaceholders` | [format](../architecture/format.md#6-front-matter) |
| `meta.field-required` | error | Structure | A file in Tavola mode has no version line (`tavola`), no `title`, no `description` or no `date`. | `hasPlaceholders` for `title`, `description` and `date`. `maybeIncorrect` for `tavola`: add `tavola: "1.0"`. | [format](../architecture/format.md#6-front-matter) |
| `meta.self-describing` | warning | Structure | The front matter has no `topics` or no `audience`. | `hasPlaceholders` | [format](../architecture/format.md#6-front-matter) |
| `meta.unknown-key` | warning; note in a file of a newer minor version | Structure | The front matter has a key that the specification does not define, at the top level or under `deck`. A key that starts with `x-` is exempt. | `maybeIncorrect` nearest key | [format](../architecture/format.md#6-front-matter) |

### Id rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `id.missing` | error | Structure | A rich block has no `id`: no `id` key in its body, or none in the `mermaid` header. | `machineApplicable` derive it from the slug of `title`, else `NAME-N`, or add the `mermaid` header | [format](../architecture/format.md#7-ids) |
| `id.invalid` | error | Structure | An id breaks the id grammar of [format](../architecture/format.md#7-ids), or is a quoted YAML word such as `"no"`. An unquoted YAML word gives `syntax.yaml-implicit-type`. | `maybeIncorrect` | [format](../architecture/format.md#7-ids) |
| `id.duplicate` | error | Structure | Two explicit ids in one document are equal. The first one wins. | `maybeIncorrect` | [format](../architecture/format.md#7-ids) |
| `id.heading-legacy` | warning | Structure | A heading ends with ` {#id}`. | `machineApplicable` change to the comment form | [format](../architecture/format.md#7-ids) |
| `id.removed` | warning | Structure | An id of the base revision is gone. It runs only with `--base`. | — | [format](../architecture/format.md#7-ids) |
| `id.paragraph` | note | Structure | An id comment stands at the end of a paragraph. Paragraphs have no ids in v1. | — | [format](../architecture/format.md#7-ids) |

### Schema rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `schema.body-parse` | error | Schema | A block body or the YAML [front matter](../architecture/format.md#6-front-matter) does not parse as YAML or JSON, or is not one mapping or object. | — | [tavola-grammar](tavola-grammar.md#4-rich-blocks) |
| `schema.required` | error | Schema | A required property is absent, such as `y` of a chart, `accTitle` or `accDescr` of a `mermaid` diagram, or `currency` in a `number-format` with `style: currency`. The absent-key table of [rule ids](#rule-ids) names the keys that other rules report. | `hasPlaceholders` | [components](../architecture/components.md#2-catalogue-entries-and-versions) |
| `schema.enum` | error; note in a file of a newer minor version | Schema | A value is not in the allowed list, such as `type: bars`. The block shows its placeholder. | `maybeIncorrect` nearest value | [components](../architecture/components.md#2-catalogue-entries-and-versions) |
| `schema.value` | error | Schema | A value breaks the type, pattern or range of its schema, such as `slide-level: 5`. The [one problem, one id](#rule-ids) table gives an `id` pattern, the `tavola` value and a pin limit to other rules. | — | [components](../architecture/components.md#2-catalogue-entries-and-versions) |
| `schema.unknown-property` | error; note in a file of a newer minor version | Schema | A top-level body property is not in the schema, so the block shows its placeholder. Keys under `hints` are exempt. | `maybeIncorrect` nearest name | [components](../architecture/components.md#2-catalogue-entries-and-versions) |
| `schema.diagram-subset` | error | Schema | A `mermaid` block uses a construct outside the Tavola subset, such as `click`, `style`, `classDef` or a header in a form other than `id: <id>`. The block shows its placeholder. | `maybeIncorrect` remove `classDef` and `style` lines | [Mermaid subset](mermaid-subset.md#2-rejected-constructs) |

### Ref rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `ref.dataset-unknown` | error | References | The `data` key of a chart names no dataset in the file. | `maybeIncorrect` nearest id | [components](../architecture/components.md#4-the-chart-block) |
| `ref.column-unknown` | error | References | A chart key names no column of its dataset. | `maybeIncorrect` nearest column | [components](../architecture/components.md#4-the-chart-block) |
| `ref.dataset-unused` | error | References | No chart uses a `display: none` dataset, or no chart uses one of its columns. | — | [components](../architecture/components.md#3-the-dataset-block) |
| `ref.anchor-unknown` | warning | References | An internal link names no id or slug in the file. | `maybeIncorrect` nearest anchor | [format](../architecture/format.md#7-ids) |
| `ref.extension-unpinned` | error; note in a file of a newer minor version | References | The `extensions` pin of an extension block has a version but no SHA-256 hash. | `machineApplicable` add the hash of the installed module | [packaging](../architecture/packaging.md#62-pins) |
| `ref.requires-unlisted` | error | References | A name in `requires` is not a key of `extensions`. | — | [packaging](../architecture/packaging.md#62-pins) |
| `ref.extension-absent` | error | References | A block uses an extension in `requires`, and no installed module matches its pin. The block shows its placeholder, and the validator checks only its `id`, `title` and `description`. An extension that is not in `requires` gives no diagnostic. | — | [packaging](../architecture/packaging.md#62-pins) |
| `ref.source-block-unknown` | error | References | A `blocks` entry of a declared data source names no block with `fields`. | `maybeIncorrect` nearest id | [data-policy](../architecture/data-policy.md#3-declare-a-data-source) |
| `ref.remote-image-undeclared` | warning | References | An image has a remote URL that no `image` data source declares, so it never loads. | `hasPlaceholders` add a data source | [data-policy](../architecture/data-policy.md#3-declare-a-data-source) |

### Content rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `content.csv-width` | error | Content | A CSV record has more or fewer fields than the header. An empty line also breaks the width. | — | [dataset CSV](dataset-csv.md#1-dialect) |
| `content.csv-header` | error | Content | The `fields` keys differ from the CSV header names. Or a header name is empty, a duplicate, holds a control character, or is over the length in [pins](../architecture/pins.md#10-resource-limits). | — | [dataset CSV](dataset-csv.md#1-dialect) |
| `content.value-type` | error | Content | A cell does not match the one lexical form of its field type in [dataset CSV](dataset-csv.md#2-field-types), such as `1,200` in a `number` field. Or a cell is not in the `categories` list of its field. The validator never guesses. | `maybeIncorrect` for thousands separators | [dataset CSV](dataset-csv.md#2-field-types) |
| `content.field-type` | error | Content | A chart puts a field on an axis that does not allow its type in that chart type, such as a `string` `y`. The swapped pair is not valid either. | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.chart-option` | error | Content | A key stands where its context does not allow it. The chart type does not allow it, such as `sort` on a `line` or `stack: false` on an `area`. Or `series` stands with a `y` list. Or a `number-format` stands on a field that is not `number` or `integer`. | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.duplicate-point` | error | Content | In a `bar`, `line`, `area`, `pie` or `donut` chart with no `aggregate`, two rows have the same `x` and `series`. | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.group-count` | error | Content | A chart other than a `pie` or `donut` needs more than 8 colour groups. | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.pie-data` | error | Content | A `pie` or `donut` has fewer than 2 or more than 6 slices, a negative value or a zero sum. | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.axis-swap` | warning | Content | `x` and `y` look swapped: the pair is wrong, and the swapped pair is valid. It replaces `content.field-type`. | `maybeIncorrect` swap `x` and `y`, and set `horizontal: true` | [components](../architecture/components.md#4-the-chart-block) |
| `content.pie-small-slice` | warning | Content | A `pie` or `donut` slice is below the small-slice share of the total in [pins](../architecture/pins.md#10-resource-limits). | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.percent-scale` | warning | Content | A `percent` column holds a value above the percent-scale threshold in [pins](../architecture/pins.md#10-resource-limits). | — | [components](../architecture/components.md#4-the-chart-block) |
| `content.diagram-near-duplicate` | warning | Content | Two node ids of one diagram differ only in letter case or in one character. | `maybeIncorrect` | [components](../architecture/components.md#5-the-mermaid-block) |
| `content.pipe-table` | note | Content | A GFM pipe table holds data: in one of its columns, every body table cell matches the `number` form of [dataset-csv](dataset-csv.md#2-field-types). A pipe table is for display only, so a chart cannot use it as data. | `maybeIncorrect` convert it to a `dataset` block, with types that a person or agent confirms | [components](../architecture/components.md#3-the-dataset-block) |
| `content.fill-marker` | error | Content | A `{{fill: …}}` fill marker is still in the file: in Markdown text, or in a YAML string value after the YAML parses. | — | [validator](../architecture/validator.md#4-fixes) |

### Safety rules

Each `safety` row that names Unicode code points exempts each code point of an RGI emoji sequence (UTS #51). Such a sequence is a ZWJ, tag, keycap or presentation sequence.

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `safety.tag-character` | error | Safety | A Unicode tag character, U+E0000 to U+E007F, stands outside an RGI emoji tag sequence. | `machineApplicable` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.bidi-control` | error | Safety | A bidi override, U+202D or U+202E, is in the text. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.bidi-unbalanced` | warning; error in code, URLs and ids | Safety | A bidi embedding or isolate, U+202A to U+202C or U+2066 to U+2069, has no pair. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.bidi-mark` | warning | Safety | A bidi mark, U+200E, U+200F or U+061C, is in code or a URL. Prose MAY hold it. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.invisible-character` | warning; error in URLs, link text, ids, code and keys | Safety | One U+200B, U+200C, U+200D, U+2060 or U+FEFF after byte 0 stands alone. It is outside a script that needs it, and outside an RGI emoji sequence. A run of two or more is `safety.default-ignorable`. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.default-ignorable` | error | Safety | A Default_Ignorable_Code_Point that no other `safety` row names is in the text. Or two or more code points of this row or of `safety.invisible-character` stand in a run, outside an RGI emoji sequence. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.variation-selector` | error | Safety | A variation selector has no valid base. | `maybeIncorrect` remove it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.hidden-comment` | note; warning above the HTML comment limit in [pins](../architecture/pins.md#10-resource-limits) | Safety | An HTML comment is in the file, other than a heading id comment, a paragraph id comment (`id.paragraph`) or the asset section. | `maybeIncorrect` delete it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.long-comment` | warning | Safety | A YAML or Mermaid comment, or a line 2 that is not a signature line, is longer than the comment limit in [pins](../architecture/pins.md#10-resource-limits). | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.long-alt-text` | warning | Safety | Alt text or a link title is longer than the alt text limit in [pins](../architecture/pins.md#10-resource-limits). | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.link-scheme` | error | Safety | A link target uses a scheme other than `https`, `http` or `mailto`, such as `javascript:`, `data:` or `file:`. Or a URL has a user name or a password, or the target does not parse. The viewer shows it as text. | — | [security](../architecture/security.md#3-links) |
| `safety.link-text-mismatch` | warning | Safety | Link text names a domain whose registrable domain differs from that of the destination. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.mixed-script` | warning | Safety | A word mixes Latin letters with Cyrillic or Greek confusables. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.link-definition` | warning | Safety | A link reference definition has no use, or has a title. | `maybeIncorrect` delete it | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.footnote-unused` | warning | Safety | A footnote definition has no reference. | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.hints` | note | Safety | A block has `hints` values, which readers see only in ["View source"](../glossary.md#23-browser-trust-and-data). | — | [security](../architecture/security.md#8-hidden-content-and-agent-input) |
| `safety.signature-delimiter` | error | Safety | A signature delimiter string stands on a line other than line 2. | — | [security](../architecture/security.md#9-signature) |
| `safety.source-host` | error | Safety | The network host check fails for a declared data source URL. It fails when the URL has an IP literal, `localhost`, a port or a user name. It also fails for a special-use name, or a private name that ends in `.local`, `.internal`, `.lan` or `.home.arpa`. This is the one list of the network host check. The schema checks only the `https:` form. | — | [data-policy](../architecture/data-policy.md#3-declare-a-data-source) |

### Limit rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `limit.exceeded` | error | Any | A file, body, block, row, asset, data source, YAML depth or diagram count is over its limit in [pins](../architecture/pins.md#10-resource-limits). The stage that meets the limit reports it, and no schema rule reports it too. [Security](../architecture/security.md#7-resource-limits) gives what the viewer shows. | — | [security](../architecture/security.md#7-resource-limits) |

### A11y rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `a11y.image-alt` | warning | Accessibility | An image has no alt text, or has its file name as the text. | `hasPlaceholders` | [security](../architecture/security.md#4-images) |
| `a11y.description-weak` | warning | Accessibility | A description has fewer words than the description minimum in [pins](../architecture/pins.md#10-resource-limits), or equals the title. | — | [components](../architecture/components.md#8-accessibility) |

### Deck rules

Stage 8, Deck fit, runs only with `--profile deck` or in the deck view ([validator](../architecture/validator.md#1-stages)). The [deck budgets in pins](../architecture/pins.md#14-deck-budgets) give each limit that these triggers name.

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `deck.marker-unknown` | warning | Structure | A `[!name]` token is not a view marker, a `layout` marker or a GitHub alert, so the block stays a block quote. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-empty` | warning | Structure | An empty marker block, other than `layout`, has no effect: it does not directly follow its heading, or it is an empty `notes-only`. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-duplicate` | error | Structure | One marker block holds two view markers, or two `layout` markers. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-nested` | error | Structure | A marker block is inside a marker block. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-heading` | error | Structure | A marker block holds a heading. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.marker-lazy` | note | Structure | A marker block has a lazy continuation line. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.layout-unknown` | error | Structure | `[!layout NAME]` names none of the eight layouts. | `maybeIncorrect` nearest name | [views-and-deck](../architecture/views-and-deck.md#5-cells-and-layouts) |
| `deck.layout-duplicate` | error | Structure | One slide has a second `layout` marker block. It replaces `deck.layout-position` for that block. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.layout-position` | warning | Structure | The one `layout` marker block of a slide does not stand directly after the slide heading. | — | [views-and-deck](../architecture/views-and-deck.md#4-view-markers) |
| `deck.layout-mismatch` | warning | Deck fit | The layout of a `layout` marker cannot hold the slide cells, so the slide keeps its automatic layout. | — | [views-and-deck](../architecture/views-and-deck.md#5-cells-and-layouts) |
| `deck.untitled` | warning | Deck fit | Slide items stand before the first heading at the slide level or above. They make a continuation slide part of the title group, with the document title. A level 1 heading that joins the title slide is such a heading, so the slide items after it give no diagnostic. | — | [views-and-deck](../architecture/views-and-deck.md#2-slide-boundaries) |
| `deck.break-empty` | warning | Deck fit | A thematic break starts a slide part with no slide items, so the slide part gives no slide. | — | [views-and-deck](../architecture/views-and-deck.md#2-slide-boundaries) |
| `deck.title-long` | warning; error above the title error limit in [pins](../architecture/pins.md#14-deck-budgets) | Deck fit | A slide title is over the slide title limit in [pins](../architecture/pins.md#14-deck-budgets). | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.title-duplicate` | warning | Deck fit | Two slides have the same title. | — | [views-and-deck](../architecture/views-and-deck.md#2-slide-boundaries) |
| `deck.over-budget` | warning | Deck fit | A slide item that cannot split is over the count budget of its slide region. So is one top-level list item or table row that the [split algorithm](deck-model.md#2-split-algorithm-normative) puts alone in a slide part. The title slide `description` over the budget of the subtitle region, or meta text over the slide title limit, also gives this rule. A table over the slide table limit gives `deck.table-truncated` instead. | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.split` | note | Deck fit | A part splits into more parts. | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.long-section` | note | Deck fit | One heading gives more parts than the section part limit in [pins](../architecture/pins.md#14-deck-budgets). | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.table-truncated` | warning | Deck fit | A table on a slide is over the slide table limit in [pins](../architecture/pins.md#14-deck-budgets). The deck view shows the full table, with scroll. Only the deck PDF truncates the rows. | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.notes-long` | note | Deck fit | The speaker notes of a slide are over the speaker notes limit in [pins](../architecture/pins.md#14-deck-budgets). | — | [views-and-deck](../architecture/views-and-deck.md#6-canvas-and-overflow) |
| `deck.diagram-size` | warning | Deck fit | A diagram is over the slide diagram limit of nodes or messages in [pins](../architecture/pins.md#14-deck-budgets), so it does not fit one slide. | — | [components](../architecture/components.md#5-the-mermaid-block) |
| `deck.statement-slide` | warning | Deck fit | A slide shows only its title, because all its prose went to the notes. | — | [views-and-deck](../architecture/views-and-deck.md#5-cells-and-layouts) |

### Theme rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `theme.unknown` | note | References | No step of the theme resolution finds the `theme` name, so the built-in `tavola` theme applies. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#3-theme-names-and-resolution) |
| `theme.required-token` | error | Schema | After the `light` context resolves, a theme file has no value for a required token. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#2-theme-file) |
| `theme.value` | error | Schema | A theme file breaks its schema, or rules 1 to 3 or 5 to 9 of the theme file. These rules cover shape, type, range, colour and font name. An absent required token gives `theme.required-token` instead. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#2-theme-file) |
| `theme.contrast` | error | Schema | The `hex` values of a contrast pair in a theme file are below its minimum, in a `mode` context, so the viewer uses `tavola`. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#2-theme-file) |

### Policy rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `policy.unknown-key` | warning | Schema | A policy file has a key that its schema does not define, at any level. The diagnostic gives the JSON Pointer of the key. The policy gate ignores the key and applies the rest of the file. | — | [data-policy](../architecture/data-policy.md#61-rules-and-actions) |

### Export rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| `export.alt-absent` | error | Export | The document title is absent, or an image, chart or diagram has no text alternative, so the PDF export stops. The PDF exporter reports it, not `tavola check`. | — | [themes-and-pdf](../architecture/themes-and-pdf.md#5-pdf-export) |

## Rule id aliases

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
