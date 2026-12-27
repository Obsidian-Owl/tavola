# Packaging, versions and extensions

> **Summary**
> - **What:** the file as a package: suffix, file regions, assets, versions, fallback and extensions.
> - **Who:** people who build a parser, Producer-class tool, viewer or extension, and people who publish Tavola files.
> - **Decision:** One UTF-8 file, `NAME.tavola.md`, holds the text and its assets. A `MAJOR.MINOR` version line marks it. A document pins each extension by version and SHA-256.

**Status:** current. **Read next:** [format](format.md), [components](components.md), [asset section](../spec/assets-section.md).

## 1. File layout

A file has three file regions, in this order: front matter, body and asset section. The optional signature line is line 2 of the file. In plain mode, the front matter and the asset section are optional. In Tavola mode, the front matter MUST hold the required fields of [format §6](format.md#6-front-matter).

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

| File region | Defined in | Without a Tavola viewer |
|---|---|---|
| Front matter | [format §6](format.md#6-front-matter) | A front matter table on GitHub. A CommonMark tool with no front matter support shows the fields as text after a rule. The closing `---` gives a second rule, or makes the last line a heading. |
| Signature line, line 2 of the file | [security §9](security.md#9-signature), [signature line](../spec/signature-line.md) | The front matter table on GitHub does not show it. |
| Body | [format §2](format.md#2-base-syntax) and [§4](format.md#4-rich-blocks) | Normal Markdown display. An embedded image shows only its alt text, or a broken image. |
| Asset section | This file and the [asset section spec](../spec/assets-section.md) | Tools that keep HTML comments, such as GitHub, hide it. Tools that escape HTML show it as base64 text. |

## 2. Suffix, media type and system types

| Entry | Rule |
|---|---|
| Suffix | Producer-class tools MUST save new documents as `NAME.tavola.md` (PKG-04). A Markdown file with the suffix `.md` and a version line is also in Tavola mode ([format](format.md#3-tavola-mode)). |
| Media type | `text/markdown; charset=UTF-8; variant=tavola` (PKG-05). This is the one home of the media type. |
| Fragments | The fragment grammar of [search and citations §3](search-and-citations.md#3-fragments) |
| IANA | The project registers the variant `tavola` with the [IANA template](../../features/019-m1-decisions/iana-template.md#2-template). It sends it when the specification pages work at the project domain (U62). v1 does not depend on the registration. |
| Apple | The exported type conforms to `net.daringfireball.markdown`, the system type for Markdown. Its identifier is the project domain in reverse order, then `.tavola` (U61). |
| Windows | `Tavola.Document.1` under `.md\OpenWithProgids` |
| Linux | `text/x-tavola`, a subclass of `text/markdown`, with the glob `*.tavola.md` |
| VS Code | The language id stays `markdown`. The Tavola VS Code extension starts on the suffix or the version line. |
| Linguist | No entry in v1, because a new language stops the Markdown display |

A double-click opens the default Markdown application. The Tavola viewer appears in "Open With".

## 3. Asset section

The asset section is the last file region (PKG-01). It is one HTML comment that holds each embedded asset as a header line and base64 lines. The [asset section spec](../spec/assets-section.md#1-example) gives an example.

| Rule | Detail |
|---|---|
| Place | The last file region. It starts at the last line `<!-- tavola-assets` and ends at the next line `-->`. Only empty lines MAY follow it. |
| Entry | A header line `asset PATH MEDIA-TYPE SIZE sha256:HEX`, then canonical base64 in lines of 64 characters. |
| Path | Starts with `assets/` and uses lowercase ASCII. Producer-class tools sort entries by path. |
| Parser | The parser never passes the section to the Markdown parser. |
| Link | The body links an asset by its path, such as `assets/logo.png` in an image link. The `theme` key links a theme asset ([themes and PDF §3](themes-and-pdf.md#3-theme-names-and-resolution)). |
| Link errors | An asset with no link gives `asset.unused` (error). A link to a path with no entry gives `asset.missing` (error). |
| Failures | A grammar failure, or a size or SHA-256 mismatch, makes the whole section invalid. The viewer then shows the section as text. The [asset section spec](../spec/assets-section.md#3-asset-section-rules) gives each result. |
| Media types | PNG, JPEG, WebP, AVIF, GIF, CSV, JSON and plain text. SVG is not an asset type in v1. |
| Limits | Count and size limits are in [pins](pins.md#10-resource-limits). |

The [asset section spec](../spec/assets-section.md) gives the exact grammar, the path rules, the checks, the magic bytes and the diagnostics. The file holds no body hash, byte offsets or line numbers, so any editor can change the body and the file stays valid.

**Git.** `tavola git-textconv` shows each asset as its header line in Git diffs.

**Folder form.** v1 supports the single file only (PKG-03, C52). Open item O10 decides a folder form: a `.tavola.md` file with an `assets/` folder beside it. If O10 closes "yes", the folder form enters the format in 1.x. In v1, a link `assets/P` resolves only to the embedded asset. `tavola pack` embeds linked files into the asset section. `tavola unpack` writes only into a new, empty folder and follows no links. v1 has no ZIP form.

**Zipdown.** Tavola keeps the Zipdown asset paths and hashes, but not the ZIP container of Zipdown (PKG-02). `tavola convert --to zipdown` and `--from zipdown` keep the body bytes and the asset hashes. A converted file declares `zd-markdown-flavor: tavola`. A Zipdown conversion repackages the same source with no loss, so it is not an export in the sense of U5.

## 4. Versions

The version line marks the file (PKG-06). In Tavola mode, the front matter MUST hold a version line, and an absent line gives `meta.field-required` ([format §6](format.md#6-front-matter)). The front matter SHOULD hold at most one top-level version line: `tavola: MAJOR.MINOR` or `tavola: MAJOR`. Parsers read it from the raw line, never from the YAML value, because YAML reads `1.10` as 1.1.

Quoted forms and `tavola: 1` are valid. The canonical writer quotes the value: `tavola: "1.0"`. The grammar, the regular expression and the warning `meta.version-line` are in [tavola-grammar §3](../spec/tavola-grammar.md#3-front-matter-and-the-version-line).

| Rule | Detail |
|---|---|
| Minor version | Only adds. It MUST NOT remove or change a feature. A new property has a default that keeps the old meaning (PKG-07). |
| Major version | Only a major version removes a feature. Viewers MUST show the previous major version for the period in [pins](pins.md#13-release-rules). |
| Newer major version | The validator gives `meta.version-unsupported` (error). The viewer uses fallback level 1. |
| Drafts | Drafts use `0.N`, and each draft can break the previous one. |
| No `minVersion` | A file states one version only. |
| Newer minor version | A viewer shows the file with a one-line notice. [Section 5](#5-unknown-content-and-fallback) gives what unknown content shows, and the rules that report `note`. |
| Software versions | The packages use SemVer, separate from the format version ([engineering §8](engineering.md#8-releases)). |

## 5. Unknown content and fallback

A viewer shows unknown content at the fallback level in the table below. A Producer-class tool keeps it, and the validator reports it by declared version (PKG-08). The [rule registry](../spec/rules.md#registry) gives each trigger and severity. In a [file that declares a newer minor version](../spec/rules.md#files-of-a-newer-minor-version), each rule in the column "Validator, file newer" reports `note`, except `asset.invalid`.

| Unknown content | Viewer | Validator, file not newer | Validator, file newer | Producer-class tool |
|---|---|---|---|---|
| Front matter key | Fallback level 3; show in "Document info" | `meta.unknown-key` (warning), with "did you mean" | `meta.unknown-key` | Keep |
| Key that starts with `x-` | Ignore | None | None | Keep |
| Dotted block name that `extensions` does not list | Code block | `syntax.extension-undeclared` (note) | `syntax.extension-undeclared` | Keep bytes |
| Undotted block name that is not a built-in name, in a file that is not newer | Code block ([format §4](format.md#4-rich-blocks)) | None | Does not apply | Keep bytes |
| Undotted block name in a file of a newer minor version. The name is not a built-in name of the supported version, nor a name or alias in Linguist, Shiki, Prism or highlight.js. | Fallback level 2 | Does not apply | `syntax.block-unknown-newer` | Keep bytes |
| Rich block type that `extensions` lists | Fallback level 2 | `ref.extension-unpinned` (error) if no pin | `ref.extension-unpinned` | Keep bytes |
| Top-level block property, outside `hints` | Fallback level 2 | `schema.unknown-property` (error) | `schema.unknown-property` | Keep |
| Key under `hints` | Fallback level 3 | `safety.hints` (note) | `safety.hints` | Keep |
| Enum value | Fallback level 2 | `schema.enum` (error) | `schema.enum` | Keep |
| Media type outside the asset list | No display | `asset.invalid` (error) | `asset.invalid` (error) | Keep |

An ignored data field, such as a future `filter`, could change what a chart means. Thus only `hints` keys and front matter keys are ignorable ([components §2](components.md#2-catalogue-entries-and-versions)). Producer-class tools SHOULD edit source ranges, so that key order and comments stay.

A viewer chooses a fallback level for each file and each block (PKG-09):

```mermaid
flowchart TD
  accTitle: Fallback levels
  accDescr: The viewer checks the major version, then the required extensions, then each block and each unknown key, and picks a fallback level.
  O["Viewer opens a file"] --> M{"Major version supported?"}
  M -->|"no"| LV1["Fallback level 1: plain Markdown under Tavola safety rules, with a banner"]
  M -->|"yes"| R{"Required extensions installed?"}
  R -->|"no"| BN["Document banner; export needs confirmation"]
  R -->|"yes"| K{"Block type known and valid?"}
  BN --> K
  K -->|"no"| LV2["Fallback level 2: placeholder with fallback content and source"]
  K -->|"yes"| P{"Unknown key?"}
  P -->|"under hints, or a front matter key"| LV3["Fallback level 3: ignore it, keep it on save"]
  P -->|"other top-level block property"| LV2
  P -->|"none"| D["Draw the block"]
  LV3 --> D
```

| Fallback level | Scope | Cause | Result |
|---|---|---|---|
| 1 | Document | Unsupported major version | Plain Markdown under Tavola safety rules, with a banner |
| 2 | Block | Unknown type, absent optional extension, pin mismatch, schema failure | The placeholder of [components](components.md#7-placeholder) |
| 3 | Key | An unknown key under `hints`, or an unknown front matter key | Ignore it, keep it on save |

A name in `requires` with no installed module gives fallback level 2 for its blocks, a banner on the document and a confirmation before export. An absent [optional extension](../glossary.md#21-format-and-packaging) gives fallback level 2 only. A block over a resource limit is not a fallback level. [Security](security.md#7-resource-limits) gives what it shows.

## 6. Extensions

### 6.1 Names

An extension name is `prefix.name` (PKG-10). Themes use the same name rule, but a private theme uses an `x-` name, not the prefix `x` ([themes and PDF](themes-and-pdf.md#3-theme-names-and-resolution)).

| Entry | Rule |
|---|---|
| Prefix | `[a-z][a-z0-9]{1,15}`, or the private prefix `x` |
| Name | `[a-z][a-z0-9]*(-[a-z0-9]+)*`; the full name is within the length in [pins](pins.md#10-resource-limits) |
| Registry | The first valid request gets the prefix. The requester shows control of a domain, by a DNS TXT record, or of a GitHub organisation. The registry is a file in this repository (U57). A request is an issue, and the specification editor merges each entry. CI checks each entry against these rules, and GitHub Pages publishes the file. Each entry names the domain or organisation that the requester proved. |
| Reserved prefixes | `tavola` (ratified), `ext` (multi-vendor), `x` (private extensions), `test`, `example`. The prefix `x` is the one exception to the prefix grammar, and the registry never assigns it (C47). |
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
| `requires` | MUST be a subset of the `extensions` keys. A name that is not a key gives the error `ref.requires-unlisted`. |
| Agents | Write the name and the version. `tavola check --fix` adds the hash. |
| Absent hash | An extension block with no full pin gives the error `ref.extension-unpinned` |
| Absent module | A block of an extension in `requires` with no installed module gives the error `ref.extension-absent`. A block of an optional extension gets no error. Without the module, the validator checks only `id`, `title` and `description`. |

A pin names the exact bytes of an extension, so no update can change what a document shows.

### 6.3 Module, manifest and installation

| Step | Rule |
|---|---|
| Package | One [WebAssembly](pins.md#3-standards) core module for each extension (PKG-12). [Components §10](components.md#10-extensions) gives the `block-renderer` contract and the scene. |
| Custom sections | `tavola-manifest`: JSON that matches [extension-manifest.schema.json](../spec/schemas/extension-manifest.schema.json). Its `catalogue` object is the [catalogue entry](../spec/scene-format.md#5-catalogue-entry) of the block type. `tavola-schema`: the [JSON Schema](pins.md#3-standards) of the block body, with top-level `title` and `description`. |
| Install | `tavola ext install` takes a local `.wasm` file. It checks the pin, zero imports, the extension manifest and the policy. |
| Run | The viewer loads the module by its pinned digest, with no network. |
| Validate | Validators read the `tavola-schema` section. They never run the module. |
| Index | The indexer runs the pinned module to get the index text of a block ([search and citations](search-and-citations.md#23-index-text-of-an-extension-block), C48). |
| Policy | In v1, only the `extensions` rules of a policy file decide whether a module runs. Embedded mode and the standalone viewer both apply them ([data policy §6.5](data-policy.md#65-extension-rules), C68). Open item O23 decides trust levels (C51). |

The extension manifest of `acme.waterfall`:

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
  "source": "https://github.com/acme/tavola-waterfall",
  "catalogue": {
    "name": "acme.waterfall",
    "version": "2.1.0",
    "status": "extension",
    "body": { "syntax": "yaml" },
    "datasetRefs": ["/data"],
    "render": { "output": "scene", "interactions": ["detail", "focus", "show-data"] },
    "accessible": { "name": "/title", "description": "/description", "long": "extension" },
    "index": "extension",
    "fallback": { "title": "/title", "description": "/description", "data": "/data" },
    "limits": {},
    "export": { "pdf": "vector" },
    "hints": []
  }
}
```

For extensions, 1.x adds OCI distribution, Sigstore signatures, SLSA provenance and the Go extension store.

## 7. Writer rules for the package

| Entry | Write |
|---|---|
| Version line | `tavola: "1.0"`, quoted |
| Pins | The full pin, with the hash |
| Asset section | One empty line before it. Entries sorted by path, with one empty line between entries. The [grammar](../spec/assets-section.md#2-grammar) also accepts other counts of empty lines there (R-PKG-005). |
| Asset lines | LF only, with no space, tab or CR at a line end. Base64 in lines of 64 characters. |
| Unknown content | Keep it, in place |

[Format §11](format.md#11-canonical-writer-rules) gives W01 to W21 for the rest of the file.

## Decisions

The [decision register](decision-register.md#06-packaging-governance-and-implementation-pkg) holds the record of each decision.

| Id | Title |
|---|---|
| [PKG-01](decision-register.md#06-packaging-governance-and-implementation-pkg) | Assets in one final HTML comment |
| [PKG-02](decision-register.md#06-packaging-governance-and-implementation-pkg) | Zipdown asset model, not its container |
| [PKG-03](decision-register.md#06-packaging-governance-and-implementation-pkg) | One file; folder form waits for O10 |
| [PKG-04](decision-register.md#06-packaging-governance-and-implementation-pkg) | The suffix `.tavola.md` |
| [PKG-05](decision-register.md#06-packaging-governance-and-implementation-pkg) | Media type variant and system types |
| [PKG-06](decision-register.md#06-packaging-governance-and-implementation-pkg) | A version line read from the raw line |
| [PKG-07](decision-register.md#06-packaging-governance-and-implementation-pkg) | `MAJOR.MINOR` versions with no `minVersion` |
| [PKG-08](decision-register.md#06-packaging-governance-and-implementation-pkg) | Ignore, keep and warn on unknown content |
| [PKG-09](decision-register.md#06-packaging-governance-and-implementation-pkg) | Three fallback levels and a banner |
| [PKG-10](decision-register.md#06-packaging-governance-and-implementation-pkg) | Extension names `prefix.name` |
| [PKG-11](decision-register.md#06-packaging-governance-and-implementation-pkg) | Exact pins with a SHA-256 |
| [PKG-12](decision-register.md#06-packaging-governance-and-implementation-pkg) | One WebAssembly core module for each extension |
| [PKG-13](decision-register.md#06-packaging-governance-and-implementation-pkg) | Organisation policy for extensions |

## Why this design

- **One text file.** A `.tavola.md` file passes mail filters, diffs in Git and opens in any editor. In the 12 library set-ups of PKG-01, a final HTML comment shows the payload in only 2, and two formatters keep the comment.
- **A raw version line.** YAML reads `1.10` as the number 1.1 (PKG-06). One line grammar gives the same version in every runtime.
- **Visible fallback.** An old viewer never hides a new block without a sign. So a minor version can add a block type, and no reader loses content without notice.
- **Exact pins.** A document names the exact bytes of each extension, so a new release cannot replace a pinned extension.

## Read next

- [Format](format.md): front matter, rich blocks, ids and writer rules.
- [Components](components.md): block schemas, the placeholder, and the extension contract.
- [Security](security.md): the signature line and the safety rules for assets.
- [Asset section spec](../spec/assets-section.md), [extension manifest schema](../spec/schemas/extension-manifest.schema.json).
