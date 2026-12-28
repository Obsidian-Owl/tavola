# Tavola grammar

**Status:** current. **Purpose:** the exact grammar of the Tavola syntax and of Tavola YAML. **Owner:** [format](../architecture/format.md).

The rules and their reasons are in [format](../architecture/format.md). The asset section has its own grammar in the [asset section spec](assets-section.md).

## 1. Notation

The grammar uses ABNF (RFC 5234), with RFC 7405 `%s` for case-sensitive strings. It uses the RFC 5234 core rules `CR`, `CRLF`, `DIGIT`, `DQUOTE`, `LF`, `SP`, `VCHAR` and `WSP`. CommonMark, at the version in [pins](../architecture/pins.md#3-standards), and the GFM extensions in [format](../architecture/format.md#2-base-syntax) parse the body. This grammar adds the Tavola syntax.

- `tavola-file` gives only the file regions.
- The other rules are line rules. They apply to CommonMark blocks and lines, after CommonMark removes the block container prefixes of block quotes and list items. `tavola-file` does not reach them.
- `EOL` (section 7) is the one line-end rule of every Tavola grammar, the [asset section](assets-section.md) and the [signature line](signature-line.md) included.

## 2. File regions

```abnf
tavola-file     = [ BOM ] [ front-matter ] body [ asset-section ] *empty-line
BOM             = %xEF.BB.BF                          ; accepted; reported as syntax.bom
body            = *( text-line EOL ) [ text-line ]    ; CommonMark with the Tavola syntax;
                                                      ; the last line MAY have no EOL
asset-section   = <see assets-section.md>             ; always the last file region
empty-line      = EOL
```

A file has three file regions, in this order: front matter (with the optional signature line on line 2), body and asset section. The front matter and the asset section are optional in this grammar. Tavola mode requires the front matter fields of [format §6](../architecture/format.md#6-front-matter). The file is UTF-8.

| Id | Requirement |
|---|---|
| R-SYN-201 | A file that is not valid UTF-8 MUST give the error `syntax.encoding`. |
| R-SYN-202 | Until [O33](../architecture/open-items.md) closes, a parser MUST read each invalid UTF-8 sequence as U+FFFD, and MUST still give the full tree (U50). |
| R-SYN-203 | A parser MUST accept a byte order mark at byte 0, and MUST report it as `syntax.bom`. |
| R-SYN-204 | A parser MUST accept a last body line with no `EOL`. |

## 3. Front matter and the version line

```abnf
front-matter    = fm-open [ signature-candidate EOL ] yaml-text fm-close
fm-open         = "---" *WSP EOL                      ; at byte 0, after an optional BOM
fm-close        = ( "---" / "..." ) *WSP [ EOL ]      ; the first such line at column 1;
                                                      ; no EOL only at the end of the file
yaml-text       = *( text-line EOL )                  ; one Tavola YAML mapping (section 8)
signature-candidate = %s"# -----BEGIN " ( %s"TAVOLA " / %s"C2PA MANIFEST" ) *text-char
                                                      ; line 2 only; signature-line.md decides
                                                      ; whether it is a valid signature line

version-line    = %s"tavola:" 1*SP version-value *SP EOL   ; one top-level line of yaml-text
version-value   = version / DQUOTE version DQUOTE / "'" version "'"
version         = number [ "." number ]               ; "1" means "1.0"
number          = "0" / ( %x31-39 *DIGIT )
```

The same version line as a regular expression:

```text
^tavola:[ ]+(?:"(?<q>(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?)"|'(?<s>(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?)'|(?<u>(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?))[ ]*$
```

| Id | Requirement |
|---|---|
| R-SYN-301 | Front matter MUST start with `fm-open` at byte 0, after an optional byte order mark. |
| R-SYN-302 | Front matter MUST end at the first later line that matches `fm-close`. |
| R-SYN-303 | A file with no closing line MUST have no front matter. Its first line is then body. |
| R-SYN-304 | YAML front matter MUST become a `frontmatter` node with `format: yaml`. Its `value` is the raw text between the delimiters, without a signature line. |
| R-SYN-305 | A parser MUST read the front matter as one Tavola YAML mapping into `fields` (section 8). Content that does not parse, or that is not one mapping, has no `fields`. |
| R-SYN-306 | `+++` TOML front matter MUST become an opaque `frontmatter` node with `format: toml` and no `fields`. Tavola does not read it. |
| R-SYN-307 | A line 2 that matches `signature-candidate` MUST NOT be part of the front matter `value`. The `signature-line` rule of [signature line](signature-line.md) then decides whether it is a signature line. Any other line 2 is a normal YAML comment. |
| R-SYN-308 | A parser MUST read the version from the raw line, never from the YAML value. The root `version` holds it, so `tavola: 1.10` gives `"1.10"`. |
| R-SYN-309 | A parser MUST accept each form of `version-value`. `1` means `1.0`. |
| R-SYN-310 | When the front matter holds more than one top-level version line, the first one MUST set the version. |
| R-SYN-311 | A file whose front matter holds a top-level version line MUST be in Tavola mode ([format §3](../architecture/format.md#3-tavola-mode)), except under R-SYN-903. |
| R-SYN-312 | With no version line, a file MUST be in Tavola mode in three cases. Its name ends in `.tavola.md`, its media type has `variant=tavola`, or the caller asks for Tavola mode. Every other file MUST be in plain mode. R-SYN-903 overrides this rule. |
| R-SYN-313 | A major version that is newer than the parser supports MUST give the error `meta.version-unsupported`. |

In Tavola mode, the front matter MUST hold a version line. An absent line gives the error `meta.field-required`. The front matter SHOULD hold at most one top-level line that starts with `tavola:`. A second line, or a line that does not match `version-line`, gives the warning `meta.version-line`, not `syntax.yaml-feature`. These are validator rules.

## 4. Rich blocks

```abnf
rich-block      = rich-open rich-body rich-close
rich-open       = indent ( bt-fence *WSP block-name [ 1*WSP *bt-info-char ]
                         / tl-fence *WSP block-name [ 1*WSP *text-char ] ) EOL
                                                      ; extra words: fence.info-params
rich-close      = indent fence *WSP [ EOL ]           ; same character, length >= opener;
                                                      ; no EOL only at the end of the file
fence           = bt-fence / tl-fence
bt-fence        = 3*"`"
tl-fence        = 3*"~"
bt-info-char    = %x00-09 / %x0B-0C / %x0E-5F / %x61-FF ; text-char except "`" (CommonMark)
indent          = 0*3SP
block-name      = builtin-name / ext-name
builtin-name    = name-word                           ; a built-in name of the declared version
ext-name        = prefix "." word                     ; a key of front matter "extensions";
                                                      ; 64 characters or fewer in total
prefix          = LC 1*15( LC / DIGIT ) / %x78       ; %x78 is "x", reserved for private
                                                      ; extensions (PKG-10)
name-word       = word                                ; 1 to 32 characters; built-in names
word            = LC *( LC / DIGIT ) *( "-" 1*( LC / DIGIT ) )
LC              = %x61-7A                             ; a-z

rich-body       = mapping-body / payload-body         ; the block type sets the body kind
mapping-body    = yaml-text / json-body               ; json-body when the first non-space is "{"
payload-body    = [ header ] payload-text
header          = "---" EOL ( yaml-text / json-body ) "---" EOL
payload-text    = *( text-line EOL )                  ; kept byte for byte
json-body       = json-text EOL
json-text       = <RFC 8259 JSON-text (section 2) whose value is an object>
```

A writer SHOULD put only the block name in the info string. A mapping body MUST NOT start with a `---` line, so a parser that does not know the body kind can still find the id.

| Id | Requirement |
|---|---|
| R-SYN-401 | In Tavola mode, a fence whose name is a built-in name of the declared version MUST become a `richBlock` node. |
| R-SYN-402 | In Tavola mode, a fence whose name is a dotted name in the front matter key `extensions` MUST become a `richBlock` node. |
| R-SYN-403 | Every other fence MUST become a `code` node, in either mode. [Packaging §5](../architecture/packaging.md#5-unknown-content-and-fallback) gives the one exception, for a file of a newer minor version. |
| R-SYN-404 | A `richBlock` node MUST record the fence character and length in `fence`. A closing fence uses the same character, and is at least as long. |
| R-SYN-405 | A parser MUST ignore the words after the block name, and MUST report them as `fence.info-params`. |
| R-SYN-406 | A mapping body MUST be read as one Tavola YAML mapping into `params`, with `kind: mapping`. |
| R-SYN-407 | A mapping body or a header whose first non-space character is `{` MUST be read as one RFC 8259 object. Its values keep their RFC 8259 types. |
| R-SYN-408 | A payload header MUST start when the first body line is exactly `---`. It ends at the next line that is exactly `---`. |
| R-SYN-409 | A payload body MUST keep the text after its header byte for byte in `payload`, with `kind: payload`. |
| R-SYN-410 | The keys `id`, `title` and `description` MUST mean the same in every rich block. Each is a string, so a plain scalar takes its source text. |
| R-SYN-411 | A body that does not parse as YAML or JSON, or that is not one mapping or object, MUST give `status: invalid`. The validator reports it as `schema.body-parse`. A YAML feature outside Tavola YAML gives `status: invalid` too. |
| R-SYN-412 | A body that parses, but that breaks the schema of its block type, MUST give `status: invalid`. |
| R-SYN-413 | A rich block with no catalogue entry or extension module MUST give `status: unsupported`. |
| R-SYN-414 | A parser MUST read a rich block in any block container, such as a list item, a block quote or an alert. |
| R-SYN-415 | A rich block fence with no closing fence MUST end where CommonMark ends it: at the end of its container or of the body. |

## 5. Ids

```abnf
id              = word                                ; 1 to 64 characters
                                                      ; not y, n, yes, no, on, off, true, false or null
heading-id      = *WSP "<!--" *WSP %s"id:" *WSP id *WSP "-->"   ; ends an ATX heading line; a writer puts no WSP first
legacy-id       = 1*WSP "{#" id "}"                   ; ends an ATX heading line; input only
```

| Id | Requirement |
|---|---|
| R-SYN-501 | An ATX heading whose line ends with `heading-id` or `legacy-id` MUST take that id as its explicit id. A setext heading, or an id comment that is not last on its line, gives no id. |
| R-SYN-502 | Every heading MUST get a slug of its text, by the steps of [heading slugs](fragment.md#heading-slugs). A space before the id comment stays in the text (U72). |
| R-SYN-503 | The explicit ids of headings, rich blocks and reserved containers MUST share one namespace, and the first of two equal ids wins. Then each slug that another node already holds MUST take the next free `-N` suffix, in document order. |

## 6. Reserved containers

v1 parses this form and shows its content in place. A v1 writer MUST NOT write it, except the `grid`, `details` and `toc` [layout containers](layout-blocks.md#1-layout-containers).

```abnf
container-open  = indent 3*":" *WSP name-word [ label ] [ attributes ] *WSP EOL
container-close = indent 3*":" *WSP EOL               ; colons >= opener
label           = "[" *( label-char / "\" VCHAR ) "]"
label-char      = %x20-5A / %x5E-7E / %x80-FF         ; not "[", "\" or "]"
attributes      = "{" *WSP [ attribute *( 1*WSP attribute ) *WSP ] "}"
attribute       = "#" id / "." name-word / name-word "=" attr-value
attr-value      = 1*( LC / DIGIT / "-" / "_" / "." ) / DQUOTE *( attr-char / "\" DQUOTE ) DQUOTE
attr-char       = %x20-21 / %x23-5B / %x5D-7E / %x80-FF
```

| Id | Requirement |
|---|---|
| R-SYN-601 | A line that matches `container-open` MUST open a `container` node with its `name`. The next line that matches `container-close`, with at least as many colons, closes it. |
| R-SYN-602 | The content between the fence lines MUST become the children of the `container` node, parsed as Markdown. |
| R-SYN-603 | The label MUST become `label`, with each backslash escape replaced by its character. |
| R-SYN-604 | An `#id` attribute MUST set `id`. A `name=value` attribute MUST go in `attributes`. A `.class` attribute parses but has no effect. |
| R-SYN-605 | A line that does not match `container-open`, a leaf form (`::name`) and an inline form (`:name`) MUST stay text. |
| R-SYN-606 | A container MUST be read inside a list item, a block quote or another container. An inner container closes before its outer container. |

## 7. Common rules

```abnf
text-line       = *text-char
text-char       = %x00-09 / %x0B-0C / %x0E-FF         ; every byte except CR and LF
EOL             = CRLF / LF / CR                     ; the one line-end rule (section 1)
                                                     ; a CR that LF follows is always one CRLF
```

A `text-char` is any byte except CR and LF. CommonMark handles the other C0 controls in the body: U+000B and U+000C are whitespace, and U+0000 becomes U+FFFD. [Security §8](../architecture/security.md#8-hidden-content-and-agent-input) gives the hidden characters that the validator reports.

The rows from R-SYN-705 give the raw HTML rules of [format §8](../architecture/format.md#8-raw-html-and-comments) for the Tavola tree. No raw HTML is ever live.

| Id | Requirement |
|---|---|
| R-SYN-701 | CRLF, LF and CR MUST each end a line. A CR that LF follows is one CRLF. |
| R-SYN-702 | Each node MUST have a `position`. `offset` and `column` count UTF-8 bytes. `line` and `column` start at 1, and the `end` point is exclusive ([tree types §1](tree-types.md#1-tree-rules)). |
| R-SYN-703 | U+0000 in the body MUST become U+FFFD. |
| R-SYN-704 | Each node MUST use the type name of [tree types](tree-types.md#2-types). Tavola values never use the unist `data` field. |
| R-SYN-705 | An HTML block MUST become an `html` node, and inline HTML MUST become an `html` node. |
| R-SYN-706 | `<br>`, `<br/>` and `<br />` MUST become a `break` node. |
| R-SYN-707 | A `<sub>`, `<sup>` or `<kbd>` pair MUST become a `subscript`, `superscript` or `keyboard` node. The tags are lowercase with no attributes, and the pair opens and closes in one paragraph, heading or table cell. |
| R-SYN-708 | A tag that is not in such a pair, or pairs that overlap, MUST stay `html` nodes. |
| R-SYN-709 | An HTML comment MUST become a `comment` node whose `value` is the text between `<!--` and `-->`, as written. The asset section and the signature line are not comments. |
| R-SYN-710 | A processing instruction, a declaration and a CDATA section MUST stay `html` nodes. |

## 8. Tavola YAML

Tavola YAML is the YAML that front matter, mapping bodies and payload headers use. It is a strict subset of [YAML](../architecture/pins.md#3-standards), at the version in pins. The block schema sets the type of each value.

| Id | Requirement |
|---|---|
| R-SYN-801 | A YAML text MUST hold one document. A second document or a document marker in a body gives the error `syntax.yaml-feature`. |
| R-SYN-802 | A directive (`%YAML`, `%TAG`) MUST give the error `syntax.yaml-feature`. |
| R-SYN-803 | An anchor or an alias MUST give the error `syntax.yaml-feature`. |
| R-SYN-804 | A tag MUST give the error `syntax.yaml-feature`. |
| R-SYN-805 | A complex key (`? `) MUST give the error `syntax.yaml-feature`. |
| R-SYN-806 | The merge key `<<` MUST give the error `syntax.yaml-feature`. |
| R-SYN-807 | A duplicate key MUST give the error `syntax.yaml-feature`. |
| R-SYN-808 | A parser MUST accept block and flow collections, comments, and plain, single-quoted, double-quoted, literal (`\|`) and folded (`>`) scalars. |
| R-SYN-809 | With no schema type, a plain scalar that is `null` or empty MUST be null. `true` and `false` are booleans. A match of the JSON number grammar is a number. All other text is a string. |
| R-SYN-810 | A quoted scalar MUST always be a string. |
| R-SYN-811 | With a schema type, a plain scalar MUST keep its value by R-SYN-809 when its schema allows that JSON type. Otherwise it takes its source text when the schema allows a string: `tavola: 1.10` gives `"1.10"`. Otherwise it keeps its value, and the schema check reports it. |
| R-SYN-812 | A date MUST stay a string: an RFC 3339 full-date, or a date-time with an offset. A parser MUST NOT make date objects. |
| R-SYN-813 | A JSON body MUST keep its RFC 8259 types, and R-SYN-811 does not apply to it. |

The writer form is block style, and each list of scalars has one value on each line. A writer uses no flow sequences and no flow mappings (W12 and W21 in [format](../architecture/format.md#11-canonical-writer-rules)). [Pins](../architecture/pins.md#10-resource-limits) gives the size, depth and node limits, and section 10 gives their requirements.

**Hazard warning.** The validator gives the warning `syntax.yaml-implicit-type` when a plain scalar in a string field has one of these forms. The fix quotes the source text.

| Form | Example |
|---|---|
| A YAML 1.1 boolean | `yes`, `No`, `ON`, `off`, `y`, `n` |
| A zero before other digits | `01234` |
| Base 60 | `12:30` |
| Hexadecimal, octal or binary | `0x1F`, `0o17`, `0b101` |
| Infinity or not-a-number | `.inf`, `.nan` |
| A YAML null | `null`, `Null`, `NULL`, `~` |
| A `+` sign first | `+61` |
| A decimal with a final zero | `1.10` |

`@tavola/core` has one Tavola YAML parser. The Go and Python packages call it through the `tavola` binary, so every runtime gives the same values.

## 9. Base syntax

CommonMark and the GFM extensions of [format §2](../architecture/format.md#2-base-syntax) parse the body. No specification defines footnotes or alerts, so these rows and their cases define them. SL-62 adds the layout block rules of U68.

| Id | Requirement |
|---|---|
| R-SYN-101 | A parser MUST read the body as CommonMark, at the version in [pins](../architecture/pins.md#3-standards), and give the mdast node of each construct. |
| R-SYN-102 | A GFM table MUST become a `table` node, with the alignment of each column in `align`. |
| R-SYN-103 | A GFM task list item MUST become a `listItem` node with `checked`. |
| R-SYN-104 | GFM strikethrough MUST become a `delete` node. |
| R-SYN-105 | A GFM extended autolink MUST become a `link` node. |
| R-SYN-106 | A footnote reference (`[^label]`) MUST become a `footnoteReference` node, and its definition a `footnoteDefinition` node. |
| R-SYN-107 | A block quote whose first line is only `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]` MUST become an `alert` node. The name matches with no regard to case, and gives `kind` in lowercase. |
| R-SYN-108 | Any other block quote MUST stay a `blockquote` node. Examples are a marker with text after it on the same line, and an unknown name. |
| R-SYN-109 | The GFM tag filter MUST NOT apply. Section 7 gives the raw HTML rules. |
| R-SYN-110 | Math (`$`, `$$`), wikilinks, emoji shortcodes and definition lists MUST stay text. |

## 10. Limits

[Pins §10](../architecture/pins.md#10-resource-limits) gives each value, and [security §7](../architecture/security.md#7-resource-limits) gives what a viewer shows. A value at a limit passes. Only a value over it fails.

| Id | Requirement |
|---|---|
| R-SYN-901 | A file over the file limit MUST give the error `limit.exceeded`. |
| R-SYN-902 | A body over the body byte limit MUST give the error `limit.exceeded`. |
| R-SYN-903 | Front matter over its limit MUST give the error `limit.exceeded`. The file MUST then be in plain mode with no fields, whatever its version line or name. |
| R-SYN-904 | Block containers that nest deeper than the block nesting limit MUST give the error `limit.exceeded`. The deeper content is text. |
| R-SYN-905 | Inline elements that nest deeper than the inline nesting limit MUST give the error `limit.exceeded`. The deeper elements are flat text. |
| R-SYN-906 | YAML or JSON in a block that nests deeper than its depth limit MUST give the error `limit.exceeded`. |
| R-SYN-907 | YAML or JSON in a block with more nodes than its node limit MUST give the error `limit.exceeded`. |
| R-SYN-908 | Rich blocks over the limit for each file MUST give the error `limit.exceeded` for each extra block. |
| R-SYN-909 | Charts, diagrams or extension blocks over their own limits for each file MUST give the error `limit.exceeded` for each extra block. |
