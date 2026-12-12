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
| 2 | Then it MUST look for a heading slug. Tavola computes the slug over the trimmed heading text, with the suffix rule of [format](../architecture/format.md#7-ids). GitHub adds a suffix only for an earlier slug. So a slug works on GitHub only when it matches no explicit id. [EXP-02](../architecture/experiments.md#1-product-experiments) checks that GitHub gives the same slug for a heading with an id comment. |
| 3 | If neither exists, the viewer opens the top of the document and reports a broken link. |
| 4 | A `text` directive selects a quote inside the target, or inside the whole document when the fragment has no target. |
| 5 | A `tavola-row` directive selects data rows of a `dataset` target. Browsers ignore it. |
| 6 | Tools MUST ignore each other directive. |

v1 has no paragraph ids. A link to a passage inside a section uses the nearest id and a `text` directive.
