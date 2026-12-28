# Fragment grammar

**Status:** current. **Purpose:** the fragment syntax of a Tavola link and its resolution steps. **Owner:** [search and citations](../architecture/search-and-citations.md).

This grammar is the fragment syntax of the Tavola media type, which [packaging](../architecture/packaging.md) states. RFC 7763 leaves fragments to each Markdown variant. The keywords MUST, SHOULD and MAY are normative.

## Grammar

The grammar uses ABNF (RFC 5234), with `%s` for a case-sensitive string (RFC 7405). `ALPHA`, `DIGIT`, `unreserved` and `pct-encoded` come from RFC 5234 and RFC 3986. The text directive follows the WICG URL Fragment Text Directives draft. A text value holds each WICG `TextDirectiveExplicitChar` as written, and percent-encodes every other character. So a text value MUST percent-encode `-`, `&` and `,`.

```abnf
tavola-fragment    = target [ ":~:" directive *( "&" directive ) ]
                   / ":~:" directive *( "&" directive )
target             = 1*( unreserved / pct-encoded )   ; an explicit id or a heading slug
directive          = text-directive / row-directive / other-directive
text-directive     = %s"text=" [ text-value "-," ] text-value [ "," text-value ] [ ",-" text-value ]
text-value         = 1*( directive-char / pct-encoded )
directive-char     = ALPHA / DIGIT / "!" / "$" / "'" / "(" / ")" / "*" / "+" / "."
                   / "/" / ":" / ";" / "=" / "?" / "@" / "_" / "~"   ; WICG TextDirectiveExplicitChar
row-directive      = %s"tavola-row=" row [ "-" row ]    ; data rows, from 1; the header has no number
row                = %x31-39 *DIGIT
other-directive    = 1*( unreserved / pct-encoded / "=" / "," )   ; Tavola tools ignore it
```

## Examples

The examples use [the example file](../architecture/examples/quarterly-review.tavola.md).

| Link | Target |
|---|---|
| `quarterly-review.tavola.md#revenue` | A section, by its explicit id |
| `quarterly-review.tavola.md#revenue-grew-12-in-q4` | The same section, by its heading slug |
| `quarterly-review.tavola.md#revenue-by-region` | A chart, by its id |
| `quarterly-review.tavola.md#revenue:~:text=rose%20in%20each%20quarter` | A quote inside the section |
| `quarterly-review.tavola.md#:~:text=rose%20in%20each%20quarter` | A quote anywhere in the document |
| `quarterly-review.tavola.md#sales-2026:~:tavola-row=10-12` | Rows 10 to 12 of a dataset |

## Fragment resolution

| Step | Rule |
|---|---|
| 1 | A resolver MUST look for an explicit id first: the id of a heading, a rich block or a reserved container ([format](../architecture/format.md#7-ids)). |
| 2 | Then it MUST look for a heading slug ([heading slugs](#heading-slugs)). |
| 3 | If neither exists, the viewer opens the top of the document and reports a broken link. |
| 4 | A `text` directive selects a quote inside the target, or inside the whole document when the fragment has no target. |
| 5 | A `tavola-row` directive selects data rows of a `dataset` target. Browsers ignore it. |
| 6 | Tools MUST ignore each other directive. |

v1 has no paragraph ids. A link to a passage inside a section uses the nearest id and a `text` directive.

## Heading slugs

Each heading has a slug. Format §7 gives the [namespace and suffix rule](../architecture/format.md#7-ids), and [U72](../architecture/decision-register.md#owner-decisions-u) the reason. A parser MUST compute the slug in three steps:

1. Build the slug text. Each node of the heading adds its text, in order, as the table below gives. A legacy ` {#id}` ending stays in the slug text.
2. Lowercase it with the full Unicode mapping, with no final sigma rule: `Σ` always gives `σ`. Remove each character that is not a word character of UTS #18, a U+0020 space or `-`. Word characters are `Alphabetic`, `Mark`, `Decimal_Number`, `Connector_Punctuation` and `Join_Control`.
3. Change each U+0020 space to `-`.

| Node | Text |
|---|---|
| `text`, `inlineCode` | Its value, with entities and escapes decoded |
| `emphasis`, `strong`, `delete`, `link`, `linkReference`, `subscript`, `superscript`, `keyboard` | The text of its children |
| `image`, `imageReference`, `break`, `comment` | Nothing |
| Inline `html` | Nothing, unless it is a tag whose name, in any case, is one of the nine of the GFM tag filter. Then its value. |
| `footnoteReference` | Its number: the order of the first reference to its label |

The steps match the GitHub ids of the [SL-59 probes](../../features/024-heading-ids/research.md#1-github-probes). A heading whose steps leave no character has the slug `""`, which no fragment resolves. The suffix rule still counts it, so a second one takes `-1`.
