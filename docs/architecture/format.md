# Format and syntax

> **Summary**
> - **What:** the syntax of a Tavola file, from base Markdown to the writer rules.
> - **Who:** people who build a parser, validator or writer, and authors of agent tools.
> - **Decision:** A Tavola file is CommonMark plus the Tavola layer: typed front matter, ids, view markers and rich blocks. A rich block has only its name on the fence line, and a typed YAML body with the id.

**Status:** current. **Read next:** [packaging](packaging.md), [components](components.md), [grammar](../spec/tavola-grammar.md).

## 1. The parse pipeline

`@tavola/core` reads a file in one pass. [Overview §4.2](README.md#42-format-layers) gives the format layers.

```mermaid
flowchart LR
  accTitle: The parse pipeline
  accDescr: File bytes split into three file regions, then the version line and the CommonMark parser decide the parse mode. Rich blocks and ids follow, then the HTML mapper gives the Tavola tree.
  B["File bytes (UTF-8)"] --> S["Split file regions: front matter with the signature line, body, asset section"]
  S --> V["Version line (raw line grammar)"]
  S --> P["CommonMark parser with the GFM extensions"]
  V --> M{"Tavola mode?"}
  P --> M
  M -->|"yes"| R["Rich block recogniser and Tavola YAML"]
  M -->|"no"| C["Fences stay code; checked mermaid draws"]
  R --> I["Id resolver: explicit ids, then slugs"]
  C --> I
  I --> H["HTML mapper: text, 4 tags, hidden comments"]
  H --> T["Tavola tree (JSON, byte positions)"]
```

[Tavola grammar](../spec/tavola-grammar.md), [tree types](../spec/tree-types.md) and [packaging §1](packaging.md#1-file-layout) give the exact grammar, the tree and the file regions. The grammar also holds the `R-SYN` requirement id of each parser rule. A rule here that a requirement row states links its home, which is that row.

## 2. Base syntax

A parser reads any Markdown file as a [Tavola document](../glossary.md#3-words-with-one-meaning), in Tavola mode or in plain mode (section 3). The base syntax is CommonMark, at the version in [pins](pins.md#3-standards), with four GFM extensions, GitHub footnotes and the five GitHub alerts (SYN-01).

| Feature | In v1 | Defined by |
|---|---|---|
| CommonMark | Yes | The examples of the CommonMark specification |
| GFM tables, task list items, strikethrough, extended autolinks | Yes | The examples of the GFM extensions |
| GitHub footnotes (`[^label]`) | Yes | Tavola tests |
| GitHub alerts: `NOTE`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION` | Yes, as v1 callouts | Tavola tests |
| GFM tag filter | No | The raw HTML rules (section 8) |
| Math (`$`, `$$`) | No | Tavola reserves the block name `math` |
| Heading attributes `{#id}` | Input only | Section 7 |
| Wikilinks, emoji shortcodes, definition lists | No | They stay text |

An alert whose first content line, after the `[!KIND]` marker, is all bold is a titled callout, one of the [layout blocks](../spec/layout-blocks.md#6-titled-callouts) of U68. No specification defines footnotes or alerts, so the Tavola test suite defines them. A footnote has a reference and a definition, which W19 (section 11) puts at the end of the body. An alert is a block quote whose first line is the alert name:

```markdown
Revenue rose 12% in Q4.[^q4]

> [!NOTE]
> The Q4 figures include one late contract.

[^q4]: Unaudited figures, as at 5 January 2027.
```

## 3. Tavola mode

A file is in Tavola mode when one of these conditions is true, in this order (PKG-06):

1. The front matter has a top-level version line, such as `tavola: "1.0"` ([packaging §4](packaging.md#4-versions), [R-SYN-311](../spec/tavola-grammar.md#3-front-matter-and-the-version-line)).
2. The suffix is `.tavola.md`, the media type has `variant=tavola`, or the user chooses Tavola mode ([R-SYN-312](../spec/tavola-grammar.md#3-front-matter-and-the-version-line)). The validator then reports the absent version line as the error `meta.field-required`.

| Entry | Tavola mode | Plain mode |
|---|---|---|
| Required front matter fields | `tavola`, `title`, `description`, `date` | None |
| Fence with a built-in or declared name | Rich block | Code block |
| `mermaid` fence | Rich block | Diagram if it passes the subset check, as on GitHub; else code |
| Safety rules | All | All |

A failure never removes content. A block falls back to a code block or a placeholder. [Packaging §5](packaging.md#5-unknown-content-and-fallback) gives the fallback levels.

## 4. Rich blocks

A rich block is a CommonMark fenced code block (SYN-02, SYN-03, SYN-04).

`````markdown
```chart
id: revenue-by-quarter
type: bar
title: Revenue by quarter, 2026
description: Revenue rose in each quarter of 2026.
data: sales-2026
x: quarter
y: revenue
```
`````

| Entry | Rule |
|---|---|
| Fence | 3 or more backticks or tildes, with 0 to 3 spaces of indent ([R-SYN-404](../spec/tavola-grammar.md#4-rich-blocks)) |
| Info string | A writer SHOULD put only the block name in the info string. [R-SYN-405](../spec/tavola-grammar.md#4-rich-blocks) gives the parser rule, and `fence.info-params` is a warning. |
| Built-in name | An undotted `name-word`, within the length in [pins](pins.md#10-resource-limits). [Components §1](components.md#1-how-a-block-becomes-a-view) lists the v1 built-in names. |
| Extension name | `prefix.name`, listed in the front matter key `extensions` ([packaging §6.1](packaging.md#61-names)) |
| Mapping body | One Tavola YAML mapping. If the first non-space character is `{`, one JSON object (RFC 8259). It MUST NOT start with a `---` line. |
| Payload body | An optional header between two `---` lines, then the payload, byte for byte. The header holds one Tavola YAML mapping or JSON object. The `mermaid` header has one narrower form ([Mermaid subset §1](../spec/mermaid-subset.md#1-accepted-constructs)). |
| Id | The body or header MUST hold `id` (section 7). |
| Shared keys | `id`, `title` and `description` mean the same in every block. The block schema defines all other keys. |
| Place | A rich block can stand in any block container ([R-SYN-414](../spec/tavola-grammar.md#4-rich-blocks)). The canonical writer puts it outside any container. |

In Tavola mode, a fence is a rich block in two cases. Its name is a built-in name of the declared version, or its name is a dotted name in `extensions`. Every other fence is a code block ([R-SYN-401 to R-SYN-403](../spec/tavola-grammar.md#4-rich-blocks)). The one exception is an undotted name in a file of a newer minor version. [Packaging §5](packaging.md#5-unknown-content-and-fallback) gives its rule and what the block shows.

A dotted name that `extensions` does not list gives the note `syntax.extension-undeclared`. A `chart` or `dataset` fence in a plain-mode file gives the warning `syntax.mode-undeclared`, with a fix that adds the version line.

**Reserved names.** Tavola reserves these names for built-in blocks: `math`, `map`, `kpi`, `card`, `grid`, `tabs`, `callout`, `figure`, `embed` and `toc`. `kpi` is a v1 built-in name. The other v1 [layout blocks](../spec/layout-blocks.md) use other forms (U74), so `card`, `grid`, `callout` and `toc` stay reserved as fence names. A new built-in name MUST NOT be a name or alias in Linguist, Shiki, Prism or highlight.js, unless the body is that language.

## 5. Tavola YAML

Front matter, mapping bodies and payload headers use Tavola YAML (SYN-05). It is [YAML](pins.md#3-standards), at the version in pins, with these limits:

- One YAML document. No directives, document markers in a body, anchors, aliases, tags, complex keys, merge keys (`<<`) or duplicate keys. Each gives the error `syntax.yaml-feature`.
- The block schema sets the type of each value. Thus `NO`, `on` and `2026-12-11` stay strings unless the schema asks for another type.
- A quoted scalar is always a string. A parser MUST NOT make date objects.
- A plain scalar in a string field with a form from the hazard table in [tavola-grammar](../spec/tavola-grammar.md#8-tavola-yaml) gives the warning `syntax.yaml-implicit-type`. The fix quotes it.
- Size, depth and node limits are in [pins](pins.md#10-resource-limits).

The full rules are in [tavola-grammar](../spec/tavola-grammar.md#8-tavola-yaml).

## 6. Front matter

The front matter starts at byte 0 with a line `---` (SYN-07). It ends at the next line at column 1 that is `---` or `...`. [R-SYN-301 and R-SYN-302](../spec/tavola-grammar.md#3-front-matter-and-the-version-line) are its parser rules. Its content is one Tavola YAML mapping. Content that does not parse as YAML, or that is not a mapping, gives `schema.body-parse`. A parser accepts a byte order mark (BOM) before the front matter ([R-SYN-203](../spec/tavola-grammar.md#2-file-regions)).

The schema is [front-matter.schema.json](../spec/schemas/front-matter.schema.json). [Pins](pins.md#10-resource-limits) gives the length limits of `title` and `description`.

| Field | Type | Required | Rule |
|---|---|---|---|
| `tavola` | Version | Yes | The version line ([packaging §4](packaging.md#4-versions)) |
| `id` | Tavola id or absolute URI | No | Stable document identity, such as `urn:uuid:…` |
| `title` | String | Yes | Equals the H1 text (W05) |
| `description` | String | Yes | One to three sentences |
| `topics` | Array of strings | No | Subjects, not workflow tags |
| `audience` | Array of strings | No | Human readers |
| `authors` | Array of strings or mappings | No | A mapping has `name`, and optional `kind` and `url`. `kind` is `person`, `organisation` or `agent`. |
| `date` | Full date or date-time | Yes | Publication date |
| `updated` | Full date or date-time | No | Last content change |
| `lang` | BCP 47 tag | No | For example `en-AU` |
| `theme` | A theme name ([themes and PDF](themes-and-pdf.md#3-theme-names-and-resolution)) | No | Never a URL |
| `deck` | Object | No | `slide-level`: 1, 2 or 3; default 2 ([views and deck §2](views-and-deck.md#2-slide-boundaries)) |
| `sources` | Map of declarations | No | External data ([data policy §3](data-policy.md#3-declare-a-data-source)) |
| `extensions` | Map of name to `VERSION sha256:HEX` | No | Exact pins ([packaging §6.2](packaging.md#62-pins)) |
| `requires` | Array of extension names | No | Extensions that the document needs ([packaging §6.2](packaging.md#62-pins)) |

Rules:

1. In Tavola mode, an absent version line, `title`, `description` or `date` gives the error `meta.field-required`. In plain mode, a file with no front matter gives the warning `meta.front-matter-missing`.
2. The rule `meta.self-describing` warns when `topics` or `audience` is absent.
3. The specification reserves keys that start with `tavola`. Keys that start with `x-` are private. A dotted key, such as `acme.review-state`, belongs to the prefix holder.
4. Producer-class tools keep unknown keys, in the root mapping and under `deck`. The validator reports an unknown key as `meta.unknown-key`. [Packaging](packaging.md#5-unknown-content-and-fallback) gives the diagnostics for unknown content.
5. `+++` TOML front matter is an opaque node ([R-SYN-306](../spec/tavola-grammar.md#3-front-matter-and-the-version-line)).
6. The doc view shows `description` under the H1, and the title slide shows it too. A "Document info" panel shows every other field, unknown keys included.

## 7. Ids

Ids let tools, links and citations find a heading or a block (SYN-06).

| Target | Form | Rule |
|---|---|---|
| Heading | `## Revenue<!-- id: revenue -->` | The comment is the last element of an ATX heading line. A writer puts no space before it (U72). A reader also takes it after spaces or tabs (grammar §5). Setext headings get no explicit id. |
| Heading, legacy input | `## Revenue {#revenue}` | An explicit id. The validator reports `id.heading-legacy`, with a fix to the comment form. |
| Rich block | `id:` key in the body, or in the `mermaid` header | Required. An absent id gives `id.missing`; the fix takes the slug of `title`, or `NAME-N`. |
| Heading slug | GitHub's slug of the heading text, by the steps of [heading slugs](../spec/fragment.md#heading-slugs). A space before the id comment stays, so it adds a `-` (U72). | Every heading has one. It is an alias when an explicit id exists. |
| Paragraph, list item, table row, footnote | None in v1 | Cite with the nearest id and a quote ([search and citations §4](search-and-citations.md#4-citations)) |

**Grammar.** An id is a lowercase ASCII letter, then letters, digits and single hyphens, within the length in [pins](pins.md#10-resource-limits). The words `y`, `n`, `yes`, `no`, `on`, `off`, `true`, `false` and `null` are not ids. An id that breaks this grammar gives `id.invalid`. An unquoted YAML word, such as `id: no`, gives `syntax.yaml-implicit-type` in its place.

**Namespace.** Explicit ids of headings, rich blocks and reserved containers share one namespace in each document. A duplicate gives `id.duplicate`, and the first one wins. Slugs come next, in document order. A slug that equals the explicit id of another node, or an earlier slug, takes the next free `-N` suffix. Thus `## Revenue<!-- id: revenue -->` keeps the slug `revenue`, as on GitHub. GitHub knows no explicit ids, so a slug that moves to a suffix works only in Tavola.

**Fragments.** The fragment `#x` resolves to the node whose id or slug is `x`. An internal link that names no id or slug gives the warning `ref.anchor-unknown`.

**Paragraph comment.** An id comment at the end of a paragraph stays a comment in v1. It gives only the note `id.paragraph`, not `safety.hidden-comment`.

**Stability.**

1. A tool MUST NOT change or remove an explicit id unless a person asks. With `--base`, the validator reports a removed id as `id.removed`.
2. An explicit id MUST stay when the heading text, the block content or the position changes.
3. When a section splits in two, the first of the two sections keeps the id.
4. A tool SHOULD NOT reuse a deleted id for other content in the same document.
5. A tool with write access that cites a heading with no explicit id SHOULD add one. It uses the slug when the slug matches the id grammar.

## 8. Raw HTML and comments

No raw HTML is ever live (SYN-08). A viewer MUST NOT output raw HTML as markup.

| Source | Result |
|---|---|
| HTML block | Preformatted literal text |
| Inline HTML | Literal text |
| `<br>`, `<br/>`, `<br />` | A `break` node ([R-SYN-706](../spec/tavola-grammar.md#7-common-rules)) |
| A `<sub>`, `<sup>` or `<kbd>` pair | A `subscript`, `superscript` or `keyboard` node ([R-SYN-707](../spec/tavola-grammar.md#7-common-rules)) |
| Heading id comment | The heading id (section 7) |
| Asset section | Structure ([packaging](packaging.md#3-asset-section)). An invalid section shows as text. |
| Any other HTML comment | A closed "Hidden comment" marker |
| Processing instruction, declaration, CDATA | Literal text |

Raw HTML, other than HTML comments and the four mapped tags, gives the warning `syntax.raw-html`. A `<script>` line gets the same warning: the viewer shows it as text, so it cannot run (SEC-04). The fix converts each tag that has a CommonMark or GFM form, such as `<b>` and `<a href>`, to Markdown. A hidden comment gives `safety.hidden-comment`. [Security §8](security.md#8-hidden-content-and-agent-input) gives the full hidden-content table. A later minor version can add a tag to the four, but never remove one.

## 9. Reserved containers

Tavola reserves the form `:::name[label]{attrs}` for reserved containers (SYN-09). The grammar is in [tavola-grammar §6](../spec/tavola-grammar.md#6-reserved-containers).

- A v1 parser MUST build a `container` node.
- A v1 viewer MUST show the label as a paragraph, then the children in place, with no fence lines.
- A v1 validator reports `syntax.container-reserved` as a warning.
- A v1 writer MUST NOT write reserved containers (W20).

These rules hold for every name except `grid`, `details` and `toc` in Tavola mode. Those three are [layout blocks](../spec/layout-blocks.md#1-layout-containers) (U68, U74).

## 10. The Tavola tree

`@tavola/core` gives one Tavola tree for each file (SYN-10). It uses the mdast node types, with UTF-8 byte positions and one JSON form. Every program that reads a file uses this tree: the renderer, the validator, the PDF export and the indexer. The types and an example are in [tree-types](../spec/tree-types.md).

## 11. Canonical writer rules

Parsers accept all of CommonMark. Writers follow W01 to W21 (SYN-11), so that agents and tools avoid each hazard in the table. The canonical output of `@tavola/core` follows them.

| Rule | Write | Hazard removed |
|---|---|---|
| W01 | UTF-8, LF line ends, one final newline. No spaces at a line end. No tabs outside code and payloads. | Tab stops; hidden hard breaks |
| W02 | Front matter first, with keys in the order of the section 6 table. Quote `tavola` and each hazard string. | Type changes |
| W03 | One blank line between blocks, and around each fence, heading, list, table and marker block | A line that joins the paragraph or list above it |
| W04 | ATX headings only (`## Title`), with one space after `#` and no closing `#` | A `---` or `===` line that makes the text above it a heading |
| W05 | One H1, first in the body, equal to `title`. No skipped heading levels. | Wrong slide titles |
| W06 | A thematic break as `***`, never `---` | The four meanings of `---` |
| W07 | Each paragraph on one line, except after a W16 hard break | A wrapped line that starts with `1.`, `-`, `#` or `>` |
| W08 | Escape a paragraph that starts with a block marker: `1986\.`, `\#`, `\-`, `\>` | Accidental lists and headings |
| W09 | `-` bullets. Ordered list items `1.`, `2.`, `3.`. Indent child blocks to the content column of the list item. | List indent rules |
| W10 | Fenced code only, never indented code | Indented code |
| W11 | Backtick fences of length 3. An outer fence is one character longer than the longest inner fence run. | Nested fence collisions |
| W12 | Rich blocks: the name only on the fence line; `id` first, then schema order; block-style YAML. Each list of scalars has one value on each line ([C59](conflict-log.md)). | Parameters outside the body; a new key order or list form in each diff |
| W13 | `*em*`, `**strong**`, `~~del~~` and `` `code` `` | `_` and `__` forms that parse in different ways inside words |
| W14 | Inline links `[text](url)` and `<url>` autolinks. No reference links. | References far from their use |
| W15 | GFM tables with outer pipes and a delimiter row. `\|` for a pipe in a table cell. `<br>` for a line break in a table cell. | Broken rows |
| W16 | A hard line break as a backslash at the line end | Hidden two-space breaks |
| W17 | No raw HTML except the four mapped tags. No HTML comments except the heading id comment and the asset section. | Hidden or dropped content |
| W18 | Explicit heading ids as `<!-- id: x -->` at the end of the heading line, with no space before it (U72) | Visible id markup |
| W19 | Footnote labels with lowercase letters, digits and hyphens. Definitions at the end of the body, in reference order. | Lost definitions |
| W20 | No `:::` containers in v1, except `grid`, `details` and `toc`. A blank line after the opening fence line and before the closing one. A callout title alone on the alert's second line. | Reserved syntax; content that other tools join to a fence line |
| W21 | No flow mappings, and no flow sequences of mappings, in block bodies and headers. Write block style. | Agent errors in flow syntax |

A setext heading gives the warning `syntax.setext-heading`, and indented code gives the note `syntax.indented-code`.

[Packaging](packaging.md#7-writer-rules-for-the-package) gives the writer rules for the version line, the pins and the asset section. [Validator §6](validator.md#6-fence-repair) gives fence repair.

## 12. Format diagnostics

The [rule registry](../spec/rules.md#registry) gives the trigger, the severity and the fix of each rule.

| Category | Rule ids |
|---|---|
| [Syntax](../spec/rules.md#syntax-rules) | `syntax.encoding`, `syntax.bom`, `syntax.mode-undeclared`, `syntax.extension-undeclared`, `syntax.yaml-feature`, `syntax.yaml-implicit-type`, `syntax.raw-html`, `syntax.container-reserved`, `syntax.setext-heading`, `syntax.indented-code` |
| [Fence](../spec/rules.md#fence-rules) | `fence.info-params` |
| [Meta](../spec/rules.md#meta-rules) | `meta.version-line`, `meta.field-required`, `meta.self-describing`, `meta.front-matter-missing`, `meta.unknown-key` |
| [Schema](../spec/rules.md#schema-rules) | `schema.body-parse`, `schema.value`, `schema.enum` |
| [Id](../spec/rules.md#id-rules) | `id.missing`, `id.invalid`, `id.duplicate`, `id.heading-legacy`, `id.paragraph`, `id.removed` |
| [Ref](../spec/rules.md#ref-rules) | `ref.anchor-unknown` |

## Decisions

The [decision register](decision-register.md#01-syntax-and-document-model-syn) holds the record of each decision.

| Id | Title |
|---|---|
| [SYN-01](decision-register.md#01-syntax-and-document-model-syn) | CommonMark with GitHub extensions and alerts |
| [SYN-02](decision-register.md#01-syntax-and-document-model-syn) | Only the block name on the fence line |
| [SYN-03](decision-register.md#01-syntax-and-document-model-syn) | Built-in names and dotted extension names |
| [SYN-04](decision-register.md#01-syntax-and-document-model-syn) | Two body kinds: mapping and payload |
| [SYN-05](decision-register.md#01-syntax-and-document-model-syn) | Tavola YAML, a strict YAML subset |
| [SYN-06](decision-register.md#01-syntax-and-document-model-syn) | Heading id comments; GitHub slugs as aliases |
| [SYN-07](decision-register.md#01-syntax-and-document-model-syn) | YAML front matter with four required fields |
| [SYN-08](decision-register.md#01-syntax-and-document-model-syn) | Raw HTML shows as text |
| [SYN-09](decision-register.md#01-syntax-and-document-model-syn) | Reserved `:::` containers |
| [SYN-10](decision-register.md#01-syntax-and-document-model-syn) | The Tavola tree |
| [SYN-11](decision-register.md#01-syntax-and-document-model-syn) | Writer rules W01 to W21 |
| [PKG-06](decision-register.md#06-packaging-governance-and-implementation-pkg) | A version line read from the raw line |

## Why this design

- **A name-only fence line.** CommonMark leaves the info string to each tool, and at least three parsers keep only its first word (SYN-02). Each parameter thus has one typed place, the body. GitHub shows a `chart` block as readable YAML and draws a `mermaid` block.
- **Comment ids.** In the 7 parser set-ups of SYN-06, `{#id}` shows as text in all 7, and the comment form shows as text in only 2. Slugs stay as aliases. With no space before the comment, a slug matches GitHub's link.
- **Types from the schema.** Four YAML parsers disagree on `NO`, `yes`, `01234` and `12:30` (SYN-05). When the schema sets each type, every runtime gets the same values.
- **Writer rules.** Parsers must accept all of CommonMark, but a writer can avoid each hazard. One canonical form also keeps each diff to the lines that changed.

## Read next

- [Packaging](packaging.md): the file, versions, assets, fallback and extensions.
- [Components](components.md): the `chart`, `dataset`, `kpi` and `mermaid` bodies.
- [Validator](validator.md): stages, diagnostics and fence repair.
- [Tavola grammar](../spec/tavola-grammar.md), [front matter schema](../spec/schemas/front-matter.schema.json), [tree types](../spec/tree-types.md).
