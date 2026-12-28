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

A file has three file regions, in this order: front matter (with the optional signature line on line 2), body and asset section. The front matter and the asset section are optional in this grammar. Tavola mode requires the front matter fields of [format §6](../architecture/format.md#6-front-matter). The file is UTF-8. A file that is not valid UTF-8 gives the error `syntax.encoding`.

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

Rules:

1. A parser MUST read the version from the raw line, never from the YAML value.
2. In Tavola mode, the front matter MUST hold a version line. An absent line gives the error `meta.field-required`. The front matter SHOULD hold at most one top-level line that starts with `tavola:`. A second line, or a line that does not match `version-line`, gives the warning `meta.version-line`, not `syntax.yaml-feature`.
3. A file with no closing line has no front matter.
4. `+++` TOML front matter becomes an opaque `frontmatter` node with `format: toml`. Tavola does not read it.
5. A line 2 that matches `signature-candidate` starts with `# -----BEGIN TAVOLA ` or `# -----BEGIN C2PA MANIFEST`. The `signature-line` rule of [signature line](signature-line.md) then decides whether it is a signature line, and the signature state. Any other line 2 is a normal YAML comment.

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

Rules:

1. A writer SHOULD put only the block name in the info string. A parser ignores other words and reports `fence.info-params` (warning).
2. A mapping body MUST NOT start with a `---` line. Thus a parser that does not know the body kind can still find the id.
3. A payload header starts when the first body line is exactly `---`. It ends at the next line that is exactly `---`.
4. The keys `id`, `title` and `description` mean the same in every rich block. Each is a string, so a plain scalar takes its source text (section 8).
5. A body or front matter that does not parse as YAML or JSON, or that is not one mapping or object, gives the error `schema.body-parse`. A YAML feature outside Tavola YAML gives only `syntax.yaml-feature` (section 8). The one exception is a second `tavola:` line, which gives only `meta.version-line` (section 3).

## 5. Ids

```abnf
id              = word                                ; 1 to 64 characters
                                                      ; not y, n, yes, no, on, off, true, false or null
heading-id      = *WSP "<!--" *WSP %s"id:" *WSP id *WSP "-->"   ; ends an ATX heading line; a writer puts no WSP first
legacy-id       = 1*WSP "{#" id "}"                   ; ends an ATX heading line; input only
```

## 6. Reserved containers

v1 parses this form and shows its content in place. A v1 writer MUST NOT write it.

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

A `.class` attribute parses but has no effect. Leaf (`::name`) and inline (`:name`) forms stay text.

## 7. Common rules

```abnf
text-line       = *text-char
text-char       = %x00-09 / %x0B-0C / %x0E-FF         ; every byte except CR and LF
EOL             = CRLF / LF / CR                     ; the one line-end rule (section 1)
                                                     ; a CR that LF follows is always one CRLF
```

A `text-char` is any byte except CR and LF. CommonMark handles the other C0 controls in the body: U+000B and U+000C are whitespace, and U+0000 becomes U+FFFD. [Security §8](../architecture/security.md#8-hidden-content-and-agent-input) gives the hidden characters that the validator reports.

## 8. Tavola YAML

Tavola YAML is the YAML that front matter, mapping bodies and payload headers use. It is a strict subset of [YAML](../architecture/pins.md#3-standards), at the version in pins. The block schema sets the type of each value.

| Entry | Rule |
|---|---|
| Documents | One YAML document |
| Not allowed | Directives (`%YAML`, `%TAG`), document markers in a body, anchors, aliases, tags, complex keys (`? `), the key `<<`, duplicate keys. Each gives the error `syntax.yaml-feature`. |
| Allowed on read | Block and flow collections; plain, single-quoted, double-quoted, literal (`\|`) and folded (`>`) scalars; comments |
| Writer form | Block style; each list of scalars has one value on each line. No flow sequences and no flow mappings (W12 and W21 in [format](../architecture/format.md#11-canonical-writer-rules)). |
| Plain scalar, no schema type | `null` or empty is null. `true` and `false` are booleans. A match of the JSON number grammar is a number. All other text is a string. |
| Quoted scalar | Always a string |
| Plain scalar, schema type | It keeps its value by the row "Plain scalar, no schema type" when its schema allows that JSON type. Otherwise it takes its source text when the schema allows a string: `tavola: 1.10` gives `"1.10"`. When the schema allows neither, it keeps its value, and the schema check reports it. |
| Dates | Strings: an RFC 3339 full-date, or a date-time with an offset. A parser MUST NOT make date objects. |
| Limits | Size, depth and node count: see [pins](../architecture/pins.md#10-resource-limits). Over a limit gives `limit.exceeded`. [Security](../architecture/security.md#7-resource-limits) gives what the viewer shows. |
| JSON instead | A mapping body or a header whose first non-space character is `{` is one RFC 8259 object, under the same limits. Its values keep their RFC 8259 types, and the schema type rows do not apply. |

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
