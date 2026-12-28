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

ABNF (RFC 5234), with RFC 7405 `%s` for case-sensitive strings. `DIGIT`, `ALPHA`, `SP` and `HTAB` are the base rules of RFC 5234 Appendix B. `EOL` is the one line-end rule of [tavola-grammar](tavola-grammar.md#7-common-rules), and `empty-line` is the rule of its [section 2](tavola-grammar.md#2-file-regions). This grammar does not define them again.

```abnf
asset-section  = start-line entry *( *empty-line entry ) end-line   ; R-PKG-005 gives the writer form
start-line     = %s"<!-- tavola-assets" *( SP / HTAB ) EOL
end-line       = "-->" *( SP / HTAB ) [ EOL ]                ; no EOL only at the end of the file
entry          = header-line *full-b64-line [ short-b64-line ]
header-line    = %s"asset" SP path SP media-type SP size SP %s"sha256:" 64hexlow EOL
full-b64-line  = 64b64char EOL
short-b64-line = 1*63b64char EOL
path           = %s"assets/" segment *( "/" segment )
segment        = 1*( %x61-7A / DIGIT / "_" / "." / "-" )   ; lowercase ASCII only
size           = "0" / ( %x31-39 *DIGIT )                  ; decoded octets
hexlow         = DIGIT / %x61-66
b64char        = ALPHA / DIGIT / "+" / "/" / "="
media-type     = %s"image/png" / %s"image/jpeg" / %s"image/webp" / %s"image/avif" / %s"image/gif"
               / %s"text/csv" / %s"application/json" / %s"text/plain"
```

## 3. Asset section rules

| Id | Rule |
|---|---|
| R-PKG-001 | The section starts at the last line of the file that matches `start-line`. It ends at the next line that matches `end-line`. A final CR, space or tab on a marker line does not change the match. Only empty lines MAY follow the section. |
| R-PKG-002 | A parser MUST NOT pass the section to the Markdown parser. |
| R-PKG-003 | Base64 MUST be canonical RFC 4648, with `=` padding. |
| R-PKG-004 | A segment MUST NOT be `.`, `..` or `.git`. It MUST NOT end with `.` or contain `--`. The text of a segment before its first `.` MUST NOT be `con`, `prn`, `aux`, `nul`, `com1`–`com9` or `lpt1`–`lpt9`. A path MUST be 255 octets or fewer. |
| R-PKG-005 | A Producer-class tool MUST sort entries by path and write LF. It MUST write one empty line before the start line and one between entries, and no space, tab or CR at a line end. A parser MUST accept each `EOL` form, any entry order and any count of empty lines before the start line or between entries. A space or tab at the end of a header line or a base64 line breaks the grammar (`asset.invalid`). No rule reports the entry order, the empty lines or the line-end form. |
| R-PKG-006 | A duplicate path, a stray line or a size or SHA-256 mismatch makes the whole section invalid. A stray line is a line in the section that the grammar does not allow. A break of R-PKG-003 or R-PKG-004 also makes the section invalid. A viewer then shows the section as text, and no asset from the section shows. A size or SHA-256 mismatch gives `asset.mismatch`. Each other failure gives `asset.invalid`. |
| R-PKG-007 | Before it shows an asset, a viewer MUST check that the decoded length equals `size`, and check the SHA-256 and the magic bytes. A viewer MUST show a failed asset as a placeholder with its alt text, and show the rest of the document. A magic-byte failure fails only that asset, and gives `asset.mismatch`. |
| R-PKG-008 | A link `assets/P` resolves only to the embedded asset with path `P`. Open item O10 decides the folder form. |
| R-PKG-009 | Each asset MUST have at least one link from the body. The front matter `theme` key counts as the link of a theme asset. An asset with no link gives `asset.unused`. |
| R-PKG-010 | The SHA-256 is the hash of the decoded bytes, in lowercase hexadecimal. |
| R-PKG-011 | Assets count in file order against the asset limits of [pins](../architecture/pins.md#10-resource-limits), by their declared `size`. The first asset over a limit, and each later one, get status `limit` and show the fallback of [security §7](../architecture/security.md#7-resource-limits). In a valid section, the first gives one `limit.exceeded`. A parser MUST NOT decode them (U65). |

## 4. Media types

| Media type | Magic bytes that the viewer checks |
|---|---|
| `image/png` | `89 50 4E 47 0D 0A 1A 0A` at byte 0 |
| `image/jpeg` | `FF D8 FF` at byte 0 |
| `image/gif` | `GIF87a` or `GIF89a` at byte 0 |
| `image/webp` | `RIFF` at byte 0 and `WEBP` at byte 8 |
| `image/avif` | `ftyp` at byte 4, with the major brand `avif` or `avis` at byte 8 |
| `text/csv`, `application/json`, `text/plain` | None: the viewer checks the size and the hash |

SVG is not an asset type in v1. A Producer-class tool MUST NOT write any other media type.

## 5. Diagnostics

The [asset rules](rules.md#asset-rules) of the rule registry give the trigger and the severity of `asset.invalid`, `asset.mismatch`, `asset.unused` and `asset.missing`.

## 6. Git diffs

`tavola git-textconv` shows each asset as its header line only. Set it up with these two files:

```gitattributes
*.tavola.md diff=tavola
```

```ini
[diff "tavola"]
	textconv = tavola git-textconv
```
