# Packaging, versions and extensions

> **Summary**
> - **What:** the file as a package: suffix, regions, assets, versions, fallback and extensions.
> - **Who:** people who build a parser, producer, viewer or extension, and people who publish Tavola files.
> - **Decision:** One UTF-8 file, `NAME.tavola.md`, holds the text and its assets. A `MAJOR.MINOR` version line marks it. A document pins each extension by version and SHA-256.

**Status:** current. **Read next:** [format](format.md), [components](components.md), [assets section](../spec/assets-section.md).

## 1. The file

A file has its regions in this order. Only the body is mandatory.

```text
---                                   line 1: front matter opens
# -----BEGIN TAVOLA SIGNATURE----- …   line 2: optional signature comment
tavola: "1.0"                         version line, read from the raw line
title: …                              other front matter fields
---
# Title                               Markdown body with rich blocks
…
<!-- tavola-assets                    optional asset section, always last
asset assets/x.png image/png 1234 sha256:…
…
-->
```

| Region | Owner | Without a Tavola viewer |
|---|---|---|
| Front matter | [format](format.md) | A front matter table on GitHub |
| Signature line | [security](security.md), [signature line](../spec/signature-line.md) | Hidden in the front matter table |
| Body | [format](format.md) | Normal Markdown display |
| Asset section | This file and [assets-section](../spec/assets-section.md) | Hidden where HTML passes; base64 text where a tool escapes HTML |

## 2. Suffix, media type and system types

| Item | Rule |
|---|---|
| Suffix | Producers MUST save new documents as `NAME.tavola.md` (PKG-04). A `.md` file with a version line is also a Tavola document. |
| Media type | `text/markdown; charset=UTF-8; variant=tavola` (PKG-05). This is the one home of the media type. |
| Fragments | The fragment grammar of [search and citations](search-and-citations.md) |
| IANA | The project starts the registration of the variant `tavola`. v1 does not wait for it. |
| Apple | The exported type conforms to `net.daringfireball.markdown`. Its identifier waits for the project domain (U10). |
| Windows | `Tavola.Document.1` under `.md\OpenWithProgids` |
| Linux | `text/x-tavola`, a subclass of `text/markdown`, with the glob `*.tavola.md` |
| VS Code | The language id stays `markdown`. The Tavola extension starts on the suffix or the version line. |
| Linguist | No entry in v1, because a new language stops the Markdown display |

A double-click opens the default Markdown application. The Tavola viewer appears in "Open With".

## 3. Asset section

The asset section is the last region of a file (PKG-01). It is one HTML comment that holds each embedded asset as a header line and base64 lines.

```text
<!-- tavola-assets
asset assets/logo.png image/png 96 sha256:f2461ebe…5536d0d3e
iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJ0lEQVR42mOQt8og
CTHQV8N/HIDaGkh2EkV+oI0G+vqB2vEwOBIfAEd6NUB0xZbwAAAAAElFTkSuQmCC
-->
```

| Rule | Detail |
|---|---|
| Place | The section starts at the last line `<!-- tavola-assets` and ends at the next line `-->`. Only empty lines MAY follow it. A final CR, space or tab on a marker line does not change the match. The writer writes none. |
| Entry | A header line `asset PATH MEDIA-TYPE SIZE sha256:HEX`, then canonical base64 in lines of 64 characters. Any other line, a duplicate path or an unlisted media type gives `asset.invalid` (error). |
| Path | Starts with `assets/` and uses lowercase ASCII. Producers sort entries by path. |
| Parser | The parser never passes the section to the Markdown parser. |
| Link | The body links an asset by its path, such as `![Example Pty Ltd logo](assets/logo.png)`. The front matter `theme` key counts as the link of a theme asset ([themes and PDF](themes-and-pdf.md)). An asset with no link gives `asset.unused` (error). A link to a path with no entry gives `asset.missing` (error). |
| Check | A viewer MUST check the size, the SHA-256 and the magic bytes before it shows an asset. A failed asset shows as a placeholder with its alt text. The validator reports a failed check with `asset.mismatch` (error). |
| Media types | PNG, JPEG, WebP, AVIF, GIF, CSV, JSON and plain text. SVG is not an asset type in v1. |
| Limits | Count and size limits are in [pins](pins.md). |

[Assets-section](../spec/assets-section.md) gives the exact grammar, the path rules, the magic bytes and the diagnostics. The file holds no body hash, byte offsets or line numbers, so any editor can change the body and the file stays valid.

**Git.** `tavola git-textconv` shows each asset as its header line in Git diffs.

**Folder form.** The register keeps a folder form: a `.tavola.md` file with an `assets/` folder beside it (PKG-03). Until open item O10 closes, a link `assets/P` resolves only to the embedded asset. `tavola pack` embeds linked files into the asset section. `tavola unpack` writes only into a new, empty folder and follows no links. v1 has no ZIP form.

**Zipdown.** Tavola keeps the Zipdown asset model, but not the Zipdown container (PKG-02). `tavola convert --to zipdown` and `--from zipdown` keep the body bytes and the asset hashes. A converted file declares `zd-markdown-flavor: tavola`.

## 4. Versions

The version line marks the file (PKG-06). The front matter holds exactly one top-level line `tavola: MAJOR.MINOR`. Parsers read it from the raw line, never from the YAML value, because YAML reads `1.10` as 1.1. Quoted forms and `tavola: 1` are valid. The canonical writer quotes the value: `tavola: "1.0"`. The grammar and the regular expression are in [tavola-grammar](../spec/tavola-grammar.md).

| Rule | Detail |
|---|---|
| Minor version | Only adds. It MUST NOT remove a feature or change the sense of current syntax. Each new property has a default that keeps the old sense (PKG-07). |
| Major version | Only a major version removes a feature. Viewers MUST show the previous major version for five years. A major version newer than the validator supports gives `meta.version-unsupported` (error). |
| Drafts | Drafts use `0.N`, and each draft may break the previous one. |
| No `minVersion` | A file states one version only. |
| Newer minor version | A viewer shows the file with a short notice. |
| Software versions | The packages use SemVer, separate from the format version ([engineering](engineering.md)). |

## 5. Unknown content and fallback

A reader ignores unknown content, a producer keeps it, and the validator warns by declared version (PKG-08).

| Unknown item | Viewer | Validator, file not newer | Validator, file newer | Producer |
|---|---|---|---|---|
| Front matter key | Ignore; show in "Document info" | Warning `meta.unknown-key`, with "did you mean" | Note | Keep |
| Key that starts with `x-` | Ignore | None | None | Keep |
| Rich block type | Level 2 | Error `ref.extension-unpinned` if no pin | Note | Keep bytes |
| Top-level block property, outside `hints` | Level 2 | Error `schema.unknown-property` | Note | Keep |
| Key under `hints` | Level 3 | Note | Note | Keep |
| Enum value | Level 2 | Error `schema.enum` | Note | Keep |
| Media type outside the asset list | No display | Error | Error | Keep |

An ignored data field, such as a future `filter`, could change what a chart means. Thus only `hints` keys and front matter keys are ignorable ([components](components.md)). Producers SHOULD edit source ranges, so that key order and comments stay.

A viewer chooses a fallback level for each file and each block (PKG-09):

```mermaid
flowchart TD
  O["Viewer opens a file"] --> M{"Major version supported?"}
  M -->|"no"| L1["Level 1: plain Markdown under Tavola safety rules, with a banner"]
  M -->|"yes"| R{"Required extensions installed?"}
  R -->|"no"| BN["Document banner; export needs confirmation"]
  R -->|"yes"| K{"Block type known and valid?"}
  BN --> K
  K -->|"no"| L2["Level 2: placeholder with fallback content and source"]
  K -->|"yes"| P{"Unknown top-level field?"}
  P -->|"only under hints"| L3["Level 3: ignore it, keep it on save"]
  P -->|"other"| L2
  P -->|"none"| D["Draw the block"]
  L3 --> D
```

| Level | Scope | Cause | Result |
|---|---|---|---|
| 1 | Document | Unsupported major version | Plain Markdown under Tavola safety rules, with a banner |
| 2 | Block | Unknown type, absent extension, pin mismatch, schema failure | The placeholder of [components](components.md) |
| 3 | Property | An unknown key under `hints` | Ignore it, keep it on save |
| Banner | Document | A name in `requires` with no installed module | Level 2 for its blocks, a banner, and a confirmation before export |

## 6. Extensions

### 6.1 Names

An extension name is `prefix.name` (PKG-10). Themes use the same naming rule ([themes and PDF](themes-and-pdf.md)).

| Item | Rule |
|---|---|
| Prefix | `[a-z][a-z0-9]{1,15}` |
| Name | `[a-z][a-z0-9]*(-[a-z0-9]+)*`; the full name has 64 characters or fewer |
| Registry | First come, first served. The requester shows control of a domain or a GitHub organisation. Open item O11 decides who runs it. |
| Reserved prefixes | `tavola` (ratified), `ext` (multi-vendor), `x` (private), `test`, `example` |
| Refused prefixes | `asp`, `asn`, `cmake`, `gemfile`, `go`, `html`, `peg`, `pf`, `robotx`, `vb`: they start dotted keys in code language registries |
| Built-in blocks | No prefix |
| Life cycle | Proposal, Draft, Candidate (tests and two independent viewers), Ratified, Deprecated |

### 6.2 Pins

A document pins each extension that it uses (PKG-11):

```yaml
extensions:
  acme.waterfall: "2.1.0 sha256:1dee6ce0ceb62e245195b46bbd701c9e8b1a46c86ec4d86a317a2c05ec24d572"
requires:
  - acme.waterfall
```

| Rule | Detail |
|---|---|
| Value | An exact SemVer version, one space, then `sha256:` and 64 lowercase hex characters |
| Hash | The SHA-256 of the published module file |
| `requires` | MUST be a subset of the `extensions` keys |
| Agents | Write the name and the version. `tavola check --fix` adds the hash. |
| Absent hash | An extension block with no full pin gives the error `ref.extension-unpinned` |

A pin names the exact bytes of an extension, so no update can change what a document shows.

### 6.3 Module, manifest and installation

| Step | Rule |
|---|---|
| Package | One WebAssembly 2.0 core module for each extension (PKG-12). [Components](components.md) gives the `block-renderer` contract and the scene. |
| Custom sections | `tavola-manifest`: JSON that matches [extension-manifest.schema.json](../spec/schemas/extension-manifest.schema.json). `tavola-schema`: the JSON Schema 2020-12 of the block body, with top-level `title` and `description`. |
| Install | `tavola ext install` takes a local `.wasm` file. It checks the pin, zero imports, the manifest and the policy. |
| Run | The viewer loads the module by its pinned digest, with no network. |
| Validate | Validators read the `tavola-schema` section. They never run the module. |
| Policy | Trust levels and the organisation policy apply ([data policy](data-policy.md)). |

The manifest of the extension above:

```json
{
  "name": "acme.waterfall",
  "version": "2.1.0",
  "contract": "tavola:extension/block-renderer@1.0.0",
  "title": "Waterfall chart",
  "bodyKind": "mapping",
  "formatVersions": ">=1.0 <2.0",
  "licence": "Apache-2.0",
  "homepage": "https://example.com/acme/waterfall",
  "source": "https://github.com/acme/tavola-waterfall"
}
```

OCI distribution, Sigstore signatures, SLSA provenance and the Go extension store move to 1.x.

## 7. Writer rules for the package

| Item | Write |
|---|---|
| Version line | `tavola: "1.0"`, quoted |
| Pins | The full pin, with the hash |
| Asset section | One empty line before it. Entries sorted by path, one empty line between entries. LF only, with no space, tab or CR at a line end. Base64 in lines of 64 characters. |
| Unknown content | Keep it, in place |

[Format](format.md) gives W01 to W21 for the rest of the file.

## Decisions

| Id | Decision |
|---|---|
| [PKG-01](decision-register.md) | Assets in one final HTML comment, with a header line for each asset |
| [PKG-02](decision-register.md) | A Zipdown-compatible profile, not the Zipdown container |
| [PKG-03](decision-register.md) | The single file and the folder form; no ZIP form; embedded assets only until O10 |
| [PKG-04](decision-register.md) | The suffix `.tavola.md` |
| [PKG-05](decision-register.md) | The Markdown media type with the variant `tavola`, and system types |
| [PKG-06](decision-register.md) | The version line, read by a fixed line grammar; the writer quotes it |
| [PKG-07](decision-register.md) | `MAJOR.MINOR` versions with no `minVersion` |
| [PKG-08](decision-register.md) | Ignore unknown content on read, keep it on save, warn by declared version |
| [PKG-09](decision-register.md) | Three fallback levels and a banner for absent required extensions |
| [PKG-10](decision-register.md) | Extension names `prefix.name` with a registered prefix |
| [PKG-11](decision-register.md) | Pins with an exact version and the SHA-256 of the module, and a `requires` list |
| [PKG-12](decision-register.md) | One WebAssembly 2.0 core module for each extension; local install by pin |
| [PKG-13](decision-register.md) | Trust levels and an organisation policy for extensions |

## Why this design

- **One text file.** A `.tavola.md` file passes mail filters, diffs in Git and opens in any editor. Of six tested asset layouts, the final HTML comment hid the payload in most parsers, and both tested formatters kept it.
- **A raw version line.** Every tested YAML parser read `1.10` as 1.1. One line grammar gives the same version in every runtime.
- **Visible fallback.** An old viewer never hides a new block without a sign, so a minor version can add blocks safely.
- **Exact pins.** A document names the exact bytes of each extension, so a new release cannot replace a pinned extension.

## Read next

- [Format](format.md): front matter, rich blocks, ids and writer rules.
- [Components](components.md): block schemas, the placeholder, and the extension contract.
- [Security](security.md): the signature line and the safety rules for assets.
- [Assets section](../spec/assets-section.md), [extension manifest schema](../spec/schemas/extension-manifest.schema.json).
