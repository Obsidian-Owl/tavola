# Asset section

**Status:** current. **Purpose:** the exact layout, checks and failure results of the asset section. **Owner:** [packaging](../architecture/packaging.md).

The asset section is the HTML comment at the end of a file that holds embedded assets. The reasons and the link rules are in [packaging](../architecture/packaging.md). The size and count limits are in [pins](../architecture/pins.md#10-resource-limits).

## 1. Example

This is the asset section of the [example file](../architecture/examples/quarterly-review.tavola.md). It holds one PNG of 96 bytes.

```text
<!-- tavola-assets
asset assets/logo.png image/png 96 sha256:f2461ebe740b01e2584968defb66fad4dca7c28ed9a06049db6a91f5536d0d3e
iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJ0lEQVR42mOQt8og
CTHQV8N/HIDaGkh2EkV+oI0G+vqB2vEwOBIfAEd6NUB0xZbwAAAAAElFTkSuQmCC
-->
```

The body links the asset by its path: `![Example Pty Ltd logo: a white letter E on a dark blue square](assets/logo.png)`.

## 2. Grammar

ABNF (RFC 5234). `DIGIT`, `ALPHA`, `SP` and `HTAB` are the RFC 5234 core rules. `EOL` is the one line-end rule of [tavola-grammar](tavola-grammar.md#7-common-rules).

```abnf
asset-section  = empty-line start-line entry *( empty-line entry ) end-line
start-line     = %s"<!-- tavola-assets" *( SP / HTAB ) EOL
end-line       = "-->" *( SP / HTAB ) EOL
entry          = header-line *full-b64-line [ short-b64-line ]
header-line    = %s"asset" SP path SP media-type SP size SP %s"sha256:" 64hexlow EOL
full-b64-line  = 64b64char EOL
short-b64-line = 1*63b64char EOL
empty-line     = EOL
EOL            = <EOL of tavola-grammar.md: LF / CRLF / CR>
path           = %s"assets/" segment *( "/" segment )
segment        = 1*( %x61-7A / DIGIT / "_" / "." / "-" )   ; lowercase ASCII only
size           = "0" / ( %x31-39 *DIGIT )                  ; decoded octets
hexlow         = DIGIT / %x61-66
b64char        = ALPHA / DIGIT / "+" / "/" / "="
media-type     = %s"image/png" / %s"image/jpeg" / %s"image/webp" / %s"image/avif" / %s"image/gif"
               / %s"text/csv" / %s"application/json" / %s"text/plain"
```

## 3. Rules

| Id | Rule |
|---|---|
| R-PKG-001 | The section starts at the last line of the file that matches `start-line`, and ends at the next line that matches `end-line`. A final CR, space or tab on a marker line does not change the match. Only empty lines MAY follow the section. |
| R-PKG-002 | A parser MUST NOT pass the section to the Markdown parser. |
| R-PKG-003 | Base64 MUST be canonical RFC 4648, with `=` padding. |
| R-PKG-004 | A segment MUST NOT be `.`, `..` or `.git`. It MUST NOT end with `.`, contain `--`, or start with a Windows device name. A path MUST be 255 octets or fewer. |
| R-PKG-005 | A producer MUST sort entries by path, write LF, and write no space, tab or CR at a line end. A parser MUST accept each `EOL` form. |
| R-PKG-006 | A grammar failure makes the whole section invalid. Grammar failures are a duplicate path, a line that is not a header line or base64, and a break of R-PKG-003 or R-PKG-004. A viewer then treats the section as an ordinary HTML comment: it shows a closed "Hidden comment" marker, and no asset from the section shows. |
| R-PKG-007 | Before it shows an asset, a viewer MUST check that the decoded length equals `size`, and check the SHA-256 and the magic bytes. A failed check fails only that asset. Each image or block that uses it shows its placeholder with its alt text. The rest of the document and the other assets still show. |
| R-PKG-008 | A link `assets/P` resolves only to the embedded asset with path `P`. Open item O10 decides the folder form. |
| R-PKG-009 | Each asset MUST have at least one link from the body. The front matter `theme` key counts as the link of a theme asset. An asset with no link is an error. |
| R-PKG-010 | The SHA-256 is the hash of the decoded bytes, in lowercase hexadecimal. |

## 4. Media types

| Media type | Magic bytes that the viewer checks |
|---|---|
| `image/png` | `89 50 4E 47 0D 0A 1A 0A` at byte 0 |
| `image/jpeg` | `FF D8 FF` at byte 0 |
| `image/gif` | `GIF87a` or `GIF89a` at byte 0 |
| `image/webp` | `RIFF` at byte 0 and `WEBP` at byte 8 |
| `image/avif` | `ftyp` at byte 4, with the brand `avif` or `avis` |
| `text/csv`, `application/json`, `text/plain` | None: the viewer checks the size and the hash |

SVG is not an asset type in v1. A producer MUST NOT write any other media type.

## 5. Diagnostics

The [rule registry](rules.md) holds these rule ids and gives the level of each. All four are errors.

| Rule id | Trigger |
|---|---|
| `asset.invalid` | The section breaks the grammar (R-PKG-006). Examples: a stray line, bad base64, a bad or duplicate path, an unlisted media type, text after the section. The whole section fails. |
| `asset.mismatch` | The decoded length, the SHA-256 or the magic bytes of one asset do not match its header (R-PKG-007, R-PKG-010). Only that asset fails. |
| `asset.unused` | An asset has no link from the body or the `theme` key (R-PKG-009) |
| `asset.missing` | The body links `assets/P`, and the section has no entry for `P` |

## 6. Git diffs

`tavola git-textconv` shows each asset as its header line only. Set it up with these two files:

```gitattributes
*.tavola.md diff=tavola
```

```ini
[diff "tavola"]
	textconv = tavola git-textconv
```
