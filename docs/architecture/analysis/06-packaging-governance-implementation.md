# Package Tavola as one `.tavola.md` file with a hashed asset comment, and build one TypeScript core that a shared test suite governs

Workstream WS6: package format, versions, governance and implementation. ID prefix `PKG`.

## Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| PKG-01 | Put assets in one final HTML comment, with one header line per asset (path, media type, size, SHA-256) and base64 lines. The body links to `assets/…` paths. | High | Hard |
| PKG-02 | Define a Zipdown-compatible profile: same asset model, different container. Ship a lossless converter in both directions. | Medium | Easy |
| PKG-03 | Support two forms: the single file (canonical) and the folder form (file plus sibling `assets/`). Define no ZIP form in v1. | High | Easy |
| PKG-04 | Use the suffix `.tavola.md`, not `.tav.md`. | Medium | Hard |
| PKG-05 | Use `text/markdown; charset=UTF-8; variant=tavola`. Register the variant with IANA. Declare OS types that conform to Markdown. | High | Hard |
| PKG-06 | Mark a Tavola file with the front matter line `tavola: 1.0`. Read it with a fixed line grammar, not with a YAML library. | High | Hard |
| PKG-07 | Use glTF-style `MAJOR.MINOR` format versions with no `minVersion`. Use `0.N` for drafts. | High | Hard |
| PKG-08 | Ignore unknown content when you read. Keep unknown content when you save. Make validator warnings depend on the declared version. | High | Hard |
| PKG-09 | Use three fallback levels (document, block, property), plus a document banner for absent required extensions. | High | Hard |
| PKG-10 | Name extensions `prefix.name`, with a registered prefix. Reserve `tavola`, `ext`, `x`, `test` and `example`. | High | Hard |
| PKG-11 | Pin each extension in front matter as `name: VERSION sha256:HEX`. List hard dependencies in `requires`. | Medium | Hard |
| PKG-12 | Ship an extension as one Wasm component file with Tavola custom sections. Distribute it through OCI registries. Install it ahead of time into a local store. | Medium | Easy |
| PKG-13 | Sign extension releases with Sigstore. Apply four trust levels and an organisation policy file (with WS4). | Medium | Easy |
| PKG-14 | Write spec examples with input, expected typed tree and expected diagnostics. Extract them into a JSON suite. Publish the results. | High | Easy |
| PKG-15 | Define seven conformance classes: Parser, Producer, Validator, Viewer, Browser Viewer, Exporter and Indexer. Use BCP 14 keywords with requirement IDs. | High | Easy |
| PKG-16 | Licence the spec under CC BY 4.0, the code under Apache-2.0 and the tests and schemas under CC0 1.0. Use OWFa 1.0 for patents. Publish a trademark policy. | High | Hard |
| PKG-17 | Decide changes through staged RFCs. Move to a Joint Development Foundation project after v1. Keep DocLang as a liaison, not a home. | Medium | Easy |
| PKG-18 | Build one TypeScript core. Run it natively in JavaScript hosts and as one Wasm module in Go and Python. | Medium | Easy |
| PKG-19 | Make the browser renderer the reference implementation: one ES module, a web component, a standalone local-file viewer and static pre-render. Keep `view.js` at 120 KB gzip and load Vega and Mermaid lazily. | Medium | Easy |
| PKG-20 | Use one monorepo with `spec`, `schemas`, `conformance`, `packages`, `core-wasm`, `tools` and `docs`. | High | Easy |
| PKG-21 | Release v1 after five milestones, M0 to M4, with measurable exit criteria. Put the ten experiments into M0 to M3. | Medium | Easy |

## Requirements covered

| Requirement item | Decision IDs |
|---|---|
| Feature: Markdown at heart | PKG-01, PKG-04, PKG-06 |
| Feature: Rich blocks by name | PKG-10, PKG-11 |
| Feature: Check before sharing | PKG-14, PKG-15, PKG-18 |
| Feature: Predictable for agents | PKG-06, PKG-08, PKG-18 |
| Feature: Searchable by meaning | PKG-04, PKG-18 |
| New requirement: renders in browsers easily and securely | PKG-15, PKG-18, PKG-19 |
| Feature: Precise citations | PKG-05 (fragment syntax from WS5) |
| Feature: Self-describing | PKG-06 |
| Feature: Safe to open from anyone | PKG-01, PKG-12, PKG-13 |
| Feature: Self-contained by default | PKG-01, PKG-03 |
| Feature: New components, same safety | PKG-10 to PKG-13 |
| Feature: Graceful fallback | PKG-08, PKG-09 |
| User: Authors | PKG-03, PKG-04, PKG-20 |
| User: Writing agents | PKG-06, PKG-08, PKG-18 |
| User: Retrieval agents | PKG-01, PKG-18 |
| User: Readers | PKG-01, PKG-09 |
| User: Security and platform owners | PKG-12, PKG-13, PKG-16 |
| User: Extension builders | PKG-10 to PKG-13 |
| Principle 1: Safe by construction | PKG-01, PKG-12, PKG-13 |
| Principle 2: Plain text first | PKG-01, PKG-02, PKG-04 |
| Principle 3: Agents are first-class users | PKG-06, PKG-18 |
| Principle 4: One source, many views | PKG-03, PKG-18 |

## Architecture view

### File anatomy and the read path

A Tavola parser splits the bytes into four regions before it parses any Markdown. Thus the asset section never reaches the Markdown parser, and an edit to the body never breaks the asset section.

```mermaid
flowchart LR
  F["File bytes (.tavola.md)"] --> S["Split regions"]
  S --> FM["Front matter"]
  S --> B["Body (Markdown)"]
  S --> A["Asset section (final HTML comment)"]
  S --> G["Signature block (WS4, optional)"]
  FM --> V["Version line and pins"]
  A --> H["Verify size and SHA-256"]
  B --> C["Core parser"]
  V --> C
  H --> T["Typed tree with resolved assets"]
  C --> T
  T --> W["Viewer, validator, exporter, indexer"]
```

### Fallback levels

```mermaid
flowchart TD
  O["Tool opens a file"] --> M{"Major version supported?"}
  M -->|No| L1["Level 1: plain Markdown under Tavola safety rules, with a banner"]
  M -->|Yes| R{"Required extensions installed?"}
  R -->|No| BN["Document banner, and exports need confirmation"]
  R -->|Yes| K{"Block type known and valid?"}
  BN --> K
  K -->|No| L2["Level 2: placeholder with fallback content and source"]
  K -->|Yes| P{"All properties known?"}
  P -->|No| L3["Level 3: ignore unknown properties, keep them on save"]
  P -->|Yes| D["Draw the block"]
  L3 --> D
```

### Extension distribution

```mermaid
sequenceDiagram
  participant P as "Publisher CI"
  participant R as "OCI registry"
  participant C as "Tavola catalogue"
  participant I as "Installer (tavola ext)"
  participant S as "Local store"
  participant V as "Viewer"
  P->>R: Push component and Sigstore signature
  P->>C: Pull request with name, identity and digest
  I->>C: Resolve name and version
  I->>R: Pull by digest
  I->>I: Verify signature, policy and zero imports
  I->>S: Store as sha256/HEX.wasm
  V->>S: Load by pinned digest, no network
```

### Implementation hosts

```mermaid
flowchart TB
  SUITE["Conformance suite (JSON cases)"]
  CORE["@tavola/core (TypeScript)"]
  CORE --> BV["@tavola/view: reference browser renderer"]
  CORE --> JS["Node hosts: CLI, LSP, exporters"]
  CORE --> WASM["tavola-core.wasm (QuickJS through Javy)"]
  WASM --> GO["Go host: tavola binary, extension store"]
  WASM --> PY["Python host: tavola, tavola-index"]
  SUITE -.-> BV
  SUITE -.-> JS
  SUITE -.-> GO
  SUITE -.-> PY
```

## Decisions

### PKG-01: Put assets in one final HTML comment with a header line per asset

**Context.** The baseline puts hashed base64 assets after the body in one UTF-8 file (Report: Store one UTF-8 file with hashed assets after the body). The open item was the container. I tested five containers with three JavaScript libraries and five Python-bound libraries, in 12 set-ups. I also passed each test file through Prettier 3.10.2 and mdformat 1.0.0, the two common Markdown formatters. The test files had a 21,694-byte PNG and a 156-byte SVG.

| Container (test file) | Payload shows as text in | Prettier 3.10.2 | mdformat 1.0.0 | Body edit safe |
|---|---|---|---|---|
| Inline data URIs in the body | Raw text always; markdown-it shows the SVG markup as text | No change | Not tested | Yes |
| Zipdown 0.5 container | 2 of 12; framing text in 12 of 12 | Broke it: added a blank line after front matter and changed `***` | Not tested | No: body hash, offsets and line ranges |
| Fenced blocks after the body | 12 of 12 | No change | Not tested | Yes |
| Final HTML comment | 2 of 12 (markdown-it and micromark with raw HTML off) | No change | No change | Yes |
| Link reference definitions with a multi-line title | 1 of 12 (Python-Markdown) | Changed the title quotes | **Deleted all asset definitions** | Yes |
| Sibling folder | None | No change | No change | Yes |

The 12 set-ups were these:

- commonmark.js 0.31.2 (default and safe), marked 18.4.1;
- markdown-it 15.0.3 (default and `html: true`), micromark 4.0.3 (default and with HTML);
- cmark-gfm 2025.10.22 (safe and unsafe), comrak 0.0.16, Python-Markdown 3.11.4, mistune 3.4.0.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Inline data URIs | ⚠️ no hash | ❌ 29 KB line in prose | ❌ blobs in agent context | ❌ unreadable source | ✅ trivial | ⚠️ CSP needs `data:` |
| Fenced blocks | ✅ hashes | ❌ payload shows everywhere | ⚠️ visible blobs | ❌ long code wall | ✅ simple | ✅ |
| Final HTML comment | ✅ hashes, strict grammar | ⚠️ shows when raw HTML is off | ✅ stop at one line | ✅ invisible in most tools | ✅ simple | ✅ formatters keep it |
| Link reference definitions | ✅ hashes | ✅ hidden in 11 of 12 | ✅ | ✅ | ✅ | ❌ mdformat deletes data |

**Decision.** Store assets in one HTML comment at the end of the file.

- Start it with the exact line `<!-- tavola-assets` and end it with the exact line `-->`.
- For each asset, write a header line `asset PATH MEDIA-TYPE SIZE sha256:HEX`, then the base64 text in lines of 64 characters.
- Separate entries with one empty line.
- Do not put a body hash, byte offsets or absolute line numbers in the file.
- In the body, refer to an asset by its relative path, for example `![Revenue trend](assets/revenue.png)`.

**Consequences.**

- Positive: people and agents can edit the body in any editor, and the file stays valid.
- Positive: GitHub-class libraries (cmark-gfm, comrak), VS Code (markdown-it with HTML on), marked and commonmark.js hide the payload.
- Positive: both formatters kept the payload byte for byte.
- Negative: tools that escape raw HTML show the base64 text after the body.
- Negative: base64 adds 33% to binary size, and an asset change makes a large Git diff. A Git text conversion driver (`tavola git-textconv`) shows only header lines in diffs.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a hosted tool in the E-PKG-1 test (GitHub, GitLab, Obsidian, VS Code) that shows the payload.

### PKG-02: Define a Zipdown-compatible profile, not the Zipdown container

**Context.** Zipdown 0.5 (11 November 2026) is the closest precedent and has the IANA variant `zipdown`. Its header must carry `zd-markdown-sha256`, and a viewer "MUST check the body's hash before showing the body" (Zipdown §20). Its index gives line ranges from the first line of the file, and its pointer gives a byte offset (Zipdown §12, §14). Its mandatory epilogue tells the reader to "Grab a Zipdown reader at zd.treeflow.ai" (Zipdown §13). The authors call the specification "not yet stable" (Zipdown status memo).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Align: Tavola files are Zipdown files with `zd-markdown-flavor: tavola` | ✅ same checks | ⚠️ visible framing | ❌ each body edit breaks the file | ❌ third-party link in each file | ✅ reuse code | ❌ unstable, one company |
| Compatible profile: same asset model, Tavola container | ✅ | ✅ | ✅ edits stay valid | ✅ | ✅ converter is small | ✅ independent |
| Diverge fully | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ no bridge to Zipdown tools |

**Decision.** Use a compatible profile. Keep these Zipdown rules:

- relative `assets/` links and the path rules, as a strict subset;
- standard base64 with `=` pad characters, in 64-character lines;
- the SHA-256 of decoded bytes, and one asset for each figure;
- verify before show, and no remote loads.

Use a different container (PKG-01). Ship `tavola convert --to zipdown` and `tavola convert --from zipdown`. The body bytes and the decoded hashes stay the same in both directions. Zipdown §6.2 lets a file name an IANA variant as its flavour, so a converted file can declare `zd-markdown-flavor: tavola`.

**Consequences.** Zipdown tools can carry Tavola documents after conversion. Tavola does not depend on a draft that it cannot control. The cost is one converter and one extra container grammar in the ecosystem.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** a stable Zipdown format 2 with no body-bound hashes or offsets and a neutral epilogue.

### PKG-03: Support the single file and the folder form, with no ZIP form in v1

**Context.** The baseline makes the single file canonical, allows a folder bundle and allows ZIP only for transport (Report: Store one UTF-8 file). A ZIP reader brings Zip Slip paths and bombs with a ratio over 28 million (Note 06 §1). Zed's 2026 sandbox escape came through archive extraction, not through Wasm (Report: Run extensions as WebAssembly). The single file is already a one-attachment transport.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Single file only | ✅ | ✅ | ✅ | ⚠️ no images on GitHub | ✅ | ✅ |
| Single file plus folder form | ✅ with path rules | ✅ GitHub shows images | ✅ | ✅ | ✅ | ✅ |
| Plus a ZIP transport form | ❌ archive attacks | ❌ binary | ❌ | ⚠️ | ❌ three readers | ⚠️ |

**Decision.** Define two forms with identical body links:

- The single file holds its assets in the asset section. It is the form to send, sign and archive.
- The folder form is a `.tavola.md` file with an `assets/` folder beside it. It is the form for Git repositories and image editors.

`tavola pack` embeds the linked assets. `tavola unpack` extracts them into a new, empty folder, follows no links and overwrites no file (Zipdown §11.2). When both forms supply a path, the embedded asset wins. **This overturns the baseline item "Allow ZIP only as a transport."**

**Consequences.** One reader handles both forms. Large decks with many images cost 33% more bytes. A later minor version can add a ZIP form if a measured need appears.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** files above the WS4 size limit in more than 5% of the M3 sample corpus.

### PKG-04: Use the suffix `.tavola.md`

**Context.** All Markdown-aware tools in the research treat any `*.md` name as Markdown: Linguist, VS Code and Obsidian (Note 06 §3). RFC 7764 §2.1 recommends "the variant identifier as the prefix to the file extension", for example `example.pandoc.markdown`. A tool that follows this rule reads `.tav.md` as the unregistered variant `tav`. On macOS and Windows the system type comes from the last suffix only (Note 06 §3 gap; test E-PKG-3).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `.tavola.md` | ✅ | ✅ Markdown everywhere | ✅ | ✅ name explains itself | ✅ | ✅ RFC 7764 §2.1 form |
| `.tav.md` (baseline) | ✅ | ✅ | ✅ | ⚠️ readers must learn "tav" | ✅ | ⚠️ maps to variant `tav` |
| `.tav` | ✅ | ❌ no Markdown display | ⚠️ | ⚠️ | ⚠️ | ⚠️ |
| `.md` only | ✅ | ✅ | ⚠️ content check only | ❌ no visible signal | ✅ | ✅ |

**Decision.** Producers MUST save new Tavola documents as `NAME.tavola.md`. A `.md` file with the version line (PKG-06) is also a Tavola document, so a `README.md` can stay a README. **This overturns the baseline suffix `.tav.md`.**

**Consequences.** A recipient can search the word in the suffix and find the viewer. The name is three characters longer. Other workstreams must change `.tav.md` in their examples.

**Confidence:** Medium. **Reversibility:** Hard. **Evidence that would change it:** a failed trademark clearance for "Tavola" (PKG-16).

### PKG-05: Register `variant=tavola` and declare OS types that conform to Markdown

**Context.** The Markdown Variants registry is "First Come First Served", and it had 14 entries on 13 November 2026 (Note 06 §3). RFC 7763 says "Magic number(s): None". No `+markdown` suffix exists. Apple added `net.daringfireball.markdown` in its version 27 systems.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `text/markdown; variant=tavola` | ✅ | ✅ recipients fall back to Markdown | ✅ | ✅ | ✅ one template | ✅ |
| `text/vnd.tavola` | ✅ | ❌ shown as unknown text | ✅ | ⚠️ | ⚠️ expert review | ✅ |

**Decision.**

- Use `text/markdown; charset=UTF-8; variant=tavola`. Submit the RFC 7764 template (specification sketch) at M1, after trademark clearance.
- Apple: export the type `dev.tavola.document` (placeholder domain), which conforms to `net.daringfireball.markdown`. Claim `net.daringfireball.markdown` with the handler rank `Alternate`, so that the viewer appears in "Open With" and does not take over Markdown.
- Windows: register the ProgID `Tavola.Document.1` under `.md\OpenWithProgids`, with `Content Type` `text/markdown` and `PerceivedType` `text`.
- Linux: add a shared-mime-info type `text/x-tavola`, a subclass of `text/markdown`, with the glob `*.tavola.md`.
- VS Code: keep the language id `markdown`, and activate the Tavola extension for `*.tavola.md` or the version line. Other Markdown extensions then keep their function.
- GitHub Linguist: add no entry in v1, because a new language would stop the Markdown display (Note 06 §3).

**Consequences.** Double-click opens the default Markdown app on macOS and Windows, because both systems use the last suffix. The viewer detects Tavola by content.

**Confidence:** High. **Reversibility:** Hard for the registration, easy for OS declarations. **Evidence that would change it:** proof in E-PKG-3 that Launch Services matches multi-dot tags.

### PKG-06: Mark a Tavola file with a version line that a fixed grammar reads

**Context.** Text has no magic number, so a front matter key must mark the file (Report: Use the `.tav.md` suffix). Each tested YAML parser turned `version: 1.10` into the number 1.1 (Report: Front matter, raw HTML and the parser need strict rules). JavaScript writes the float `1.0` as `"1"`. Zipdown solves the same problem: "readers find zd- entries by that spelling, never through a library" (Zipdown §4.5).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `tavola: 1.0`, read by line grammar | ✅ no parser differential | ✅ GitHub shows it in the table | ✅ agents write it unquoted | ✅ | ✅ one regex | ✅ |
| `tavola: "1.0"`, read by YAML | ⚠️ quotes forgotten give 1.1 | ✅ | ⚠️ | ✅ | ✅ | ⚠️ |
| `tavola: 1.0.0` | ✅ | ✅ | ✅ | ⚠️ patch has no use | ✅ | ⚠️ |

**Decision.** The front matter of a Tavola file contains exactly one top-level line `tavola: MAJOR.MINOR`. Parsers read the value from the raw line with the regex in the specification sketch, never from the YAML value. Parsers also accept the forms in double or single quotes and the short form `tavola: 1` (read as 1.0). The canonical Producer writes the unquoted form as the first key. Detection follows this order:

1. A version line gives the declared version.
2. Else, the suffix `.tavola.md`, the media type variant `tavola`, or a user choice in a Tavola tool gives version 1.0, with a validator warning.
3. Else, the file is plain Markdown. A Tavola tool MAY read it as version 1.0, because each Markdown file is a valid Tavola document.

**Consequences.** One rule works in all languages. A second `tavola:` line makes the file invalid, as duplicate `zd-` keys do in Zipdown.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a WS1 choice of a front matter syntax other than YAML.

### PKG-07: Use glTF-style `MAJOR.MINOR` versions with no `minVersion`

**Context.** glTF requires minor versions to be "backward and forward compatible" and lets an asset set `minVersion` (Note 06 §4). OpenAPI ignores the patch number in tools. Zipdown separates the format number from the specification number. Tavola shows each unknown block as a visible placeholder (PKG-09), so an old viewer never hides a new block without a sign.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `MAJOR.MINOR`, no `minVersion` | ✅ | ✅ | ✅ one key | ✅ | ✅ | ✅ |
| glTF with `minVersion` | ✅ | ✅ | ⚠️ agents must compute it | ✅ | ⚠️ | ✅ |
| Living standard, no number | ✅ | ✅ | ⚠️ | ✅ | ✅ | ❌ old files can change sense |

**Decision.**

- The format version is `MAJOR.MINOR`. The specification document has its own version, such as `1.0.2` for errata.
- A minor version only adds. It MUST NOT remove a feature or change the sense of current syntax. Each new property needs a default that keeps the old sense when a viewer ignores it.
- A minor version MAY deprecate a feature. Only a major version removes it.
- A viewer MUST keep display support for the previous major version for five years after a new major version.
- Drafts use `tavola: 0.N`, and each 0.N may break. Version 1.0 freezes the format.
- When the file minor is newer than the viewer, the viewer shows the document and a short notice.

**Consequences.** Authors and agents write one value. **This refines the baseline: it removes `minVersion`.**

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a proposed minor feature that a viewer cannot ignore without a silent change of sense.

### PKG-08: Ignore unknown content on read, keep it on save, and warn by declared version

**Context.** Protocol Buffers and nbformat keep unknown fields. Tiptap discards content outside its schema unless a developer enables a check (Report: Use glTF-style versions). An unknown key can be a new feature or an agent typo.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Ignore, keep, warn by version | ✅ | ✅ | ✅ typos found | ✅ | ✅ | ✅ |
| Reject unknown content | ✅ | ✅ | ⚠️ | ❌ new files fail | ✅ | ❌ |
| Ignore silently | ✅ | ✅ | ❌ typos hidden | ✅ | ✅ | ✅ |

**Decision.**

| Unknown item | Parser and Viewer | Validator, file version not newer | Validator, file version newer | Producer |
|---|---|---|---|---|
| Front matter key | Ignore | Warning, with "did you mean" | Information | Keep |
| Key that starts with `x-` | Ignore | None | None | Keep |
| Rich block type | Level 2 placeholder | Error if no extension pin | Information | Keep the bytes |
| Block property | Ignore (level 3) | Warning, with suggestion | Information | Keep |
| Enum value of a known property | Level 2 placeholder | Error | Information | Keep |
| Media type outside the allowlist | No display | Error | Error | Keep |

Reserve these front matter keys:

- keys that start with `tavola`, for the specification;
- keys that start with `x-`, for private use;
- keys that contain a dot, for the owner of that extension prefix. Producers SHOULD edit source ranges, so that order and comments stay.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** WS1 parse results that cannot keep source ranges for front matter.

### PKG-09: Use three fallback levels and a banner for absent required extensions

**Context.** Mature catalogue formats define behaviour for a newer document, an unknown element and an unknown property (Note 07 §3). The requirement names only the block placeholder. glTF uses `extensionsRequired` for content that a viewer must understand.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Three levels plus required banner | ✅ | ✅ | ✅ index text from fallback | ✅ | ✅ | ✅ |
| Block placeholder only | ✅ | ✅ | ⚠️ | ⚠️ newer majors render wrongly | ✅ | ⚠️ |
| Refuse to open | ✅ | ❌ | ❌ | ❌ | ✅ | ⚠️ |

**Decision.**

- Level 1 (document): when the major version is not supported, show the body as plain Markdown under the Tavola safety rules. Show fenced blocks as code and images as alt text, with a banner that names the version.
- Level 2 (block): show the WS2 placeholder with the type name, the fallback content and the source. Use it for an unknown type, an absent optional extension, a pin mismatch or a schema failure.
- Level 3 (property): ignore unknown properties and keep them.
- Required extension absent: use level 2 for its blocks, show a document banner, and ask for confirmation before an export.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** reader tests in M2 that find the banner unclear.

### PKG-10: Name extensions `prefix.name` with a registered prefix

**Context.** glTF lets "Any vendor" request a prefix by GitHub issue and has 81 prefixes (Note 06 §5). Typst pins full versions. The fence info string must hold the name, and a dot is valid there.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `prefix.name`, prefix registry | ✅ | ✅ | ✅ short, greppable | ✅ | ✅ | ✅ |
| Reverse-DNS (`com.acme.waterfall`) | ✅ | ✅ | ⚠️ long | ⚠️ | ✅ | ✅ |
| URL namespaces | ✅ | ⚠️ | ❌ long, typo-prone | ❌ | ⚠️ | ✅ |

**Decision.**

- Grammar: prefix `[a-z][a-z0-9]{1,15}`, then a dot, then name `[a-z][a-z0-9]*(-[a-z0-9]+)*`, with a total of 64 characters or fewer.
- Registry: `spec/registry/prefixes.json`, first come first served, by pull request. A request must show control of a domain or GitHub organisation.
- Reserved prefixes: `tavola` (project-ratified), `ext` (multi-vendor), `x` (private, never in the public catalogue), `test` and `example`.
- Core block names have no prefix (WS2 owns them).
- Lifecycle: Proposal, Draft, Candidate (tests, validator rules and two independent viewers), Ratified, Deprecated. A ratified block keeps its old name valid for the whole major version.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a WS1 fence grammar that rejects dots.

### PKG-11: Pin each extension with an exact version and the SHA-256 of its file

**Context.** The Go checksum database keeps the content of each module version the same for everyone (Report: Name extensions with a prefix). OCI tags can move, so only a digest fixes content. OCI descriptors write digests as `sha256:` and 64 hexadecimal characters.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Map `name: VERSION sha256:HEX` plus `requires` | ✅ content fixed | ✅ | ✅ flat, a tool adds the hash | ✅ | ✅ | ✅ |
| Version only | ❌ tag can move | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| glTF two lists of names | ⚠️ no content pin | ✅ | ⚠️ two lists | ✅ | ✅ | ✅ |

**Decision.** The front matter key `extensions` maps each extension name to one string: an exact SemVer version, a space and `sha256:` with 64 lowercase hexadecimal characters. The key `requires` lists the names that the document cannot do without. It MUST be a subset of `extensions`. The hash is the SHA-256 of the extension `.wasm` file, which equals its OCI layer digest.

Agents write only the name and version, and `tavola fix` adds the hash from the local store. A viewer loads only the component with the pinned hash. An organisation policy MAY allow a newer patch of the same `MAJOR.MINOR`, with a visible notice.

**Consequences.** A malicious new release cannot replace a pinned extension. A pin without a hash is a validator error with an automatic fix.

**Confidence:** Medium. **Reversibility:** Hard. **Evidence that would change it:** WS2 extension contracts that need more than one file.

### PKG-12: Ship one Wasm file per extension through OCI registries, and install ahead of time

**Context.** Chrome bans remotely hosted code, and Typst imports cached packages with no network access (Note 06 §5). Bytecode Alliance members stopped work on warg, and `wkg` publishes components to OCI registries. Zed's escape shows that unpack and install code is part of the trusted base (Note 04 §3).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| One `.wasm` with custom sections, OCI, local store | ✅ no archive, no fetch | ✅ | ✅ | ✅ | ✅ standard tools | ✅ any registry |
| ZIP package with manifest | ❌ archive attacks | ✅ | ✅ | ✅ | ⚠️ | ✅ |
| Fetch on first display | ❌ network at display | ✅ | ✅ | ✅ | ✅ | ❌ |

**Decision.**

- One extension is one Wasm component file with three custom sections:
  - `tavola-manifest`, in JSON;
  - `tavola-schema`, a JSON Schema 2020-12 for the block body;
  - `tavola-docs`, optional examples for agents.
- Validators read the schema section and do not run the component.
- Publishers push the file to any OCI registry with the layer media type `application/wasm`, as `wkg` does.
- The Tavola catalogue is an append-only JSON file in a public Git repository. It maps names to OCI repositories, publisher identities, trust levels and digests.
- `tavola ext install NAME@VERSION` resolves, pulls by digest, verifies and stores `sha256/HEX.wasm` in the user store or the managed store.
- Viewers never fetch at display time. A user or administrator installs extensions in a separate step.
- Web viewers serve approved extensions from their own origin.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** WS4 runtime limits that custom sections cannot meet.

### PKG-13: Sign extension releases with Sigstore and apply organisation policy (with WS4)

**Context.** npm and PyPI link packages to builds with Sigstore records (Note 06 §5). VS Code signs extensions but does not sandbox them, so a signature shows the publisher, not safety (Note 04 §3). Grafana shows signature levels.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Sigstore plus SLSA provenance plus policy file | ✅ | ✅ | ✅ | ✅ | ✅ mature Go libraries | ✅ |
| Catalogue key only | ⚠️ one key for all | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| No signatures | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |

**Decision.**

- Publishers sign each release with cosign keyless mode from CI and attach SLSA provenance as OCI referrers. Private publishers MAY sign with a key and no public log.
- Trust levels: `bundled`, `verified` (catalogue review and signer match), `community` (signed, not reviewed) and `private` (signer listed in the organisation policy). Developer mode accepts unsigned local builds and labels them.
- The installer rejects a component that imports any function, as WS4 requires.
- The organisation policy file `tavola-policy.json` lists allow rules, denied digests, user install rights and patch substitution.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** a WS4 trust model that needs document signer identity in the same policy.

### PKG-14: Write executable spec examples and extract them into a JSON suite

**Context.** CommonMark keeps 652 runnable examples in its specification. The JSON Schema suite needs "only a JSON parser", and Bowtie reports results across implementations (Note 06 §6). A 2026 audit still produced 130 merged pull requests, so a suite reduces drift but does not remove it.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Spec examples plus JSON cases plus results page | ✅ safety cases | ✅ | ✅ diagnostics tested | ✅ | ✅ | ✅ |
| Prose spec plus reference code | ⚠️ | ✅ | ⚠️ | ✅ | ✅ | ❌ code becomes the spec |
| HTML output comparison | ⚠️ | ✅ | ❌ no diagnostics | ✅ | ✅ | ⚠️ |

**Decision.**

- Each spec example has three parts: input, expected typed tree and expected diagnostics. A line with one `.` separates the parts.
- `tools/spec-extract` writes each example to `conformance/cases/AREA/ID.json` and adds hand-written cases for bytes, assets and attacks.
- Tree checks use subset match. Diagnostics match on code, severity and start position, never on message text.
- Each implementation supplies an adapter that reads one case and writes one result.
- `tools/conformance-harness` runs all adapters and publishes `conformance/results/` as a static page.
- A corpus of at least 50 real documents supports viewer, export and speed tests.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** a WS1 typed tree that has no stable JSON form.

### PKG-15: Define seven conformance classes and a normative language policy

**Context.** ODF and EPUB separate requirements for producers and consumers (Note 06 §6). The report defines "reader" as a person, so the class names avoid that word. RFC 8174 gives keywords their meaning "only when they are in all capitals".

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Seven classes, two profiles | ✅ | ✅ | ✅ | ✅ | ✅ partial products can claim | ✅ |
| Producer and consumer only | ⚠️ viewers untested | ✅ | ⚠️ | ✅ | ✅ | ⚠️ |

**Decision.**

| Class | What it does | Tests it must pass |
|---|---|---|
| Parser | Turns bytes into version, typed tree and verified asset list | Parser |
| Producer | Saves files: canonical form, pins, preservation | Parser and Producer |
| Validator | Reports diagnostics and fixes (WS5 catalogue) | Parser and Validator |
| Viewer | Shows doc and deck views with fallback and safety rules | Parser and Viewer |
| Browser Viewer | A Viewer that runs in current Chromium, Firefox and Safari, and in their previous major versions | Parser, Viewer and Browser |
| Exporter | Writes PDF or PowerPoint | Parser and Exporter (per format) |
| Indexer | Writes search chunks and anchors (WS5 profile) | Parser and Indexer |

- Viewer and Exporter have a Core profile and an Extended profile, which adds the WS4 extension host.
- A claim such as "Tavola 1.0 Viewer (Core)" needs 100% of the required tests on the public results page.
- A Viewer passes tests through a display plan JSON hook and through adversarial files under network capture.
- Browser tests run in Playwright in three engines. They fail on any request outside the base URL, any CSP or Trusted Types violation, any `innerHTML` sink and any chunk above its PKG-19 budget. Static pre-render output MUST contain no script.
- `@tavola/view` is the reference Browser Viewer, and it passes these tests before any other host ships.
- Normative text uses BCP 14 keywords in capitals only, and each requirement has an ID such as `R-PKG-012`.
- CI fails when a requirement has no test.
- Write the specification in ASD-STE100 Simplified Technical English.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** WS3 view rules that a display plan cannot express.

### PKG-16: Use CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 and a published trademark policy

**Context.** C2PA and WHATWG use CC BY 4.0 for specification text. OWFa 1.0 grants royalty-free copyright and patent rights with defensive termination (Note 06 §8). A 2024 slide deck lists OWFa 1.0, W3C, RAND-RF and International as JDF patent modes (Trust Over IP, 2024; secondary). "Standard Markdown" had to change its name, so the name is the main control over forks.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| CC BY 4.0, Apache-2.0, CC0 tests, OWFa 1.0 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ fits JDF modes |
| CC BY-SA spec, MIT code | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ no patent grant |
| Proprietary spec | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |

**Decision.**

- Specification text: CC BY 4.0.
- Code: Apache-2.0, with DCO 1.1 sign-off on each commit.
- Schemas, conformance cases and corpus: CC0 1.0, so that any project can copy them.
- Patents: the steward makes an OWFa 1.0 commitment for each final format version. Specification contributors sign the OWF CLA 1.0.
- Trademark: register "Tavola" in classes 9 and 42. Publish the policy at the first public draft. Allow "Tavola-compatible" only for implementations with 100% results in the claimed class. Use the variant `tavola` only for conforming files.
- Run a clearance search for the name in M0, before the IANA registration and the suffix freeze.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a failed clearance search, or JDF terms that exclude OWFa 1.0.

### PKG-17: Decide by staged RFCs, and move to a JDF project after v1

**Context.** JDF "Defines a structured, machine-readable format for documents of any type" in its DocLang entry (Note 06 §8). DocLang is "a sub-language of XML" whose "only job is machine understanding" (IBM Research, 12 August 2026). LF AI & Data founded it on 9 June 2026 with IBM, NVIDIA and Red Hat (Linux Foundation press release). It works under "Joint Development Foundation's vendor-neutral, open governance model". DocLang encodes layout, page boxes, the order of text and governance controls. It does not address how people write, show or secure documents. Thus DocLang overlaps with Tavola on retrieval metadata only, not on the format.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Steward-led to v1, then JDF project | ✅ | ✅ | ✅ | ✅ | ✅ fast start | ✅ legal entity holds the mark |
| W3C Community Group | ✅ | ✅ | ✅ | ✅ | ✅ no fee | ⚠️ cannot hold the mark |
| Join the DocLang group | ✅ | ⚠️ XML focus | ⚠️ | ⚠️ | ⚠️ | ❌ different scope |
| Stay vendor-led | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ adoption risk |

**Decision.**

- RFC stages:
  - 0 Idea: an issue;
  - 1 Proposal: the problem and examples;
  - 2 Draft: spec text and tests in a branch;
  - 3 Candidate: reference implementation, validator rules and a review from outside the champion's team;
  - 4 Accepted: in the next minor version.
- Editors decide by lazy consensus after a 14-day last call. A technical committee settles disputes by a two-thirds vote.
- Release at most two minor versions each year.
- Move to a JDF project, affiliated with LF AI & Data as DocLang is. Move when v1 has shipped, two organisations have independent Parsers, and three organisations write RFCs.
- Transfer the trademark at that time. Choose the OWFa 1.0 patent mode.
- Open a liaison with the DocLang group, and align retrieval permission fields with DocLang terms (WS5).

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** JDF formation costs that exceed the project budget; then use a W3C Community Group.

### PKG-18: Build one TypeScript core, and run it as Wasm in Go and Python

**Context.** The team codes in Go, TypeScript and Python. The browser renderer is the primary display surface (PKG-19), so browser size, speed and security weigh most. The viewer, Vega and Mermaid run in JavaScript. JSON Schema validators drift despite a shared suite, and Zipdown names "parser differentials" as a security risk (Note 06 §7; Zipdown §20). Suppose a Go validator and a TypeScript viewer parse one file in different ways. Then an attacker can pass the check and still deceive the reader. The micromark parser gives exact positions for each node (Note 01 §3). The vl-convert tool shows that other languages can embed JavaScript libraries (Note 06 §7).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| One TypeScript core; Go and Python run it as Wasm | ✅ one parser, Wasm-isolated | ✅ | ✅ same diagnostics everywhere | ✅ native in browsers; ⚠️ slower in Go and Python | ✅ team languages | ⚠️ one implementation |
| Go core; Wasm for browsers and Python | ✅ | ✅ | ✅ | ❌ 2 to 4 MB Wasm before first render | ⚠️ semantics in Go, display in TypeScript | ⚠️ |
| Rust core (comrak) with bindings | ✅ | ✅ | ✅ | ⚠️ fast, but a Wasm download in browsers | ❌ new language | ✅ |
| Independent Go, Python and TypeScript cores | ❌ parser differentials | ✅ | ⚠️ drift | ✅ | ❌ three times the work | ✅ proves the spec |

**Decision.** Write all text semantics once in `@tavola/core`: split, detection, parse, typed tree, validation rules, fixes and canonical output. Write the core in pure ES2022 with no I/O, no `Intl` and no runtime code generation. Bundle it with esbuild and compile it with Javy (QuickJS) into `tavola-core.wasm`.

Go runs the module on wazero, with no cgo. Python runs it on wasmtime. Each host implements only bytes, files, OS integration and user interface. The asset section reader is native in each host, because it handles large byte arrays.

| Language | Package | Purpose |
|---|---|---|
| TypeScript | `@tavola/core` | Parser, typed tree, version and fallback rules, validator rules, fixes, Producer |
| TypeScript | `@tavola/assets` | Asset section split, read, verify, write, pack and unpack |
| TypeScript | `@tavola/schemas` | JSON Schemas and generated types |
| TypeScript | `@tavola/view` | Reference Browser Viewer: ES module, `<tavola-view>`, standalone viewer page, static pre-render (PKG-19) |
| TypeScript | `@tavola/chart`, `@tavola/diagram` | Chart profile and Mermaid host (WS2, WS4) |
| TypeScript | `@tavola/exthost` | Extension sandbox host for browsers and Node (WS4) |
| TypeScript | `@tavola/export-pdf`, `@tavola/export-pptx` | Export pipelines (WS3) |
| TypeScript | `@tavola/cli`, `@tavola/lsp`, `tavola-vscode` | Full command set, language server and VS Code extension |
| Go | `tavola` (root package) | `Parse`, `Validate`, `Fix` through the embedded core |
| Go | `assets` | Native asset section reader and writer |
| Go | `extstore` | OCI pull (oras-go), Sigstore checks (sigstore-go), policy and local store |
| Go | `cmd/tavola` | Static CLI: validate, fix, pack, unpack, convert, ext, git-textconv |
| Python | `tavola` | `parse`, `validate`, `fix` through the embedded core; native `tavola.assets`; CLI |
| Python | `tavola-index` | Reference indexer (SQLite FTS5 and sqlite-vec) and MCP server (WS5) |

**Consequences.** Agents get the same diagnostics from npm, PyPI and Go. Exports need Node, so the Go binary refers export commands to `@tavola/cli`. The desktop viewer bundles the Go binary for extension installs. A single implementation can hide spec gaps, so experiment E-PKG-5 builds an independent Parser from the spec text alone.

**Confidence:** Medium. **Reversibility:** Easy, because the suite lets a native core replace the Wasm core in one host. **Evidence that would change it:** E-PKG-2 fails; then run the same core in a V8 engine (a Node subprocess) before a change of strategy.

### PKG-19: Make the browser renderer the reference implementation, with four entry points from one ES module

**Context.** A new user requirement overrides the baseline: "the format must render in browsers easily and securely". The browser renderer is the primary display surface, and HTML is not an export. Browsers already run the chart and diagram renderers in JavaScript. A strict CSP alone does not stop every leak channel, so the renderer must build pages from the typed tree and fetch nothing that the document names (Report: Build pages from a typed tree).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| ES module with no build step | ✅ no eval, Trusted Types | ✅ | ✅ | ⚠️ page author writes a few lines | ✅ | ✅ web standard |
| Web component `<tavola-view src="report.tavola.md">` | ✅ shadow DOM, same-origin `src` | ✅ | ✅ | ✅ one tag | ✅ thin layer on the module | ✅ |
| Standalone viewer page for local files | ✅ no server, CSP `default-src 'none'` | ✅ | ✅ | ✅ drag and drop | ✅ same module | ✅ one file to archive |
| Pre-rendered static HTML for hosts such as GitHub Pages | ✅ no script at all | ✅ | ✅ | ⚠️ no sort or hover without the module | ✅ same DOM, serialised | ✅ |

**Decision.** Ship all four as layers of one package, `@tavola/view`. The ES module is the base, and the other three use it.

1. ES module: `import { render } from "./tavola/view.js"` renders a string or a `File` into an element. It needs no bundler and no framework. It loads its chunks only from its own base URL.
2. Web component: `<tavola-view src="report.tavola.md" view="doc">` fetches `src` only from the page origin. It renders into a closed shadow root. The attribute `view="deck"` selects the deck view.
3. Standalone viewer: `tavola-viewer.html` is one self-contained file with all chunks inlined. It opens local files through a file picker or drag and drop. Its CSP is `default-src 'none'`, with `blob:` images and hashed scripts and styles. It makes no network request.
4. Static pre-render: `tavola build` writes the same DOM as HTML with no script, for any static host. The page MAY load the web component later to add sort, hover and the deck view.

Security rules for all four:

- Build DOM nodes from the typed tree only. Never assign document text to `innerHTML`.
- Work under `require-trusted-types-for 'script'` and a CSP with no `unsafe-eval` and no `unsafe-inline` scripts.
- Decode assets into `blob:` URLs after verification (R-PKG-006).
- Run Mermaid and extensions in the WS4 sandboxes.
- Fetch nothing that the document names, except external data after reader consent (WS4).

Size and speed budgets (to confirm in E-PKG-8):

| Chunk | Contents | Budget (gzip) | Load rule |
|---|---|---|---|
| `view.js` | Core parser, typed tree, doc and deck views, tables, themes, asset reader | 120 KB | First render |
| `chart.js` | Chart block profile and Vega-Lite with Vega | 350 KB | When a chart block nears the viewport |
| `diagram.js` | Mermaid in a sandboxed frame | 900 KB | When a diagram block nears the viewport |
| `exthost.js` | Extension host (WS4) | 40 KB | When a pinned extension block nears the viewport |

- Show each lazy block first as its placeholder with the fallback content, then swap in the drawing.
- Load all lazy chunks before print, so printed pages are complete.
- First render of a 50 KB document with no charts: 150 ms or less on a mid-range 2024 laptop, 400 ms or less on a mid-range 2024 phone.

**Consequences.** One page author can show a Tavola file with one script tag and one element. The TypeScript core runs natively in the browser with no Wasm download, which supports PKG-18. HTML is a display mode, so WS3 keeps PDF and PowerPoint as exports.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** E-PKG-8 results above the budgets, or a browser that cannot run the renderer under Trusted Types.

### PKG-20: Use one monorepo with a published suite mirror

**Context.** Spec, schemas, tests and three hosts change together in each RFC. Outside implementers want to vendor the suite alone, as JSON Schema users do with a Git submodule (Note 06 §6).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Monorepo plus read-only suite mirror | ✅ | ✅ | ✅ | ✅ | ✅ one change, one pull request | ✅ |
| One repository per package | ✅ | ✅ | ⚠️ version skew | ✅ | ❌ | ✅ |

**Decision.** Use the layout in the specification sketch. CI publishes `conformance/` to a read-only mirror repository and to a versioned archive for each spec release.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** CI times above 30 minutes for each pull request.

### PKG-21: Release v1 after five milestones with measurable exit criteria

**Context.** The report lists five experiments and five desk checks before the freeze (Report: Fifteen decisions define v1). The text format is hard to reverse and the display stack is not, so the plan tests the format first. The plan assumes a team of five to six engineers.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Format and suite first, then views, then extensions | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Viewer first | ⚠️ safety late | ✅ | ⚠️ | ✅ early demo | ⚠️ rework | ❌ format set by code |

**Decision.**

| Milestone | Weeks | Content | Exit criteria |
|---|---|---|---|
| M0 Experiments and draft 0.1 | 8 | Research experiments 1 (syntax) and 2 (chart vocabulary); E-PKG-1 to E-PKG-4 and E-PKG-6; spec draft 0.1 | Trademark clearance passes; draft 0.1 fixes fence grammar, ids, suffix, version line, asset section and fallback; 150 or more examples; E-PKG-2 passes or the fallback engine is chosen |
| M1 Core and suite | 8 | `@tavola/core` Parser, harness, Go and Python hosts; research experiment 3 (browser leak) | 100% of 400 or more Parser cases on Node, Chromium, Go and Python with identical JSON; IANA template submitted; leak report published |
| M2 Browser viewer and validator | 10 | `@tavola/view` doc view with all four entry points; WS5 rules, fixes, LSP, Agent Skill; pack and unpack; research experiment 4 (consent study); E-PKG-8 | Browser Viewer tests 100% in three engines; `view.js` within budget; validator cases 100%; consent study with 12 or more readers done; spec 0.5 |
| M3 Deck, exports, extensions, search | 12 | Deck view, PDF and PowerPoint exports, extension host, store and catalogue, indexer and MCP; research experiment 5 (retrieval); E-PKG-5, E-PKG-7 | All six classes run in CI; two sample extensions signed and pinned; spec 0.9 Candidate frozen |
| M4 Release candidate | 6 | External security review, results page, governance texts, packages `1.0.0-rc` | No open high-severity security finding; 100% for the reference implementations in all classes; one external implementer runs the suite; OWFa commitment and trademark policy published |
| v1.0 | 4 | Public review of the candidate | No open high-severity spec issue for four weeks; tag the format `tavola: 1.0` |

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** an M0 experiment that reopens the fence grammar.

## Specification sketch

### File layout

A Tavola file has four regions in this order. Only the body is mandatory.

```abnf
tavola-file    = [front-matter] body [asset-section] [signature-block]
asset-section  = empty-line start-line entry *(empty-line entry) end-line
start-line     = "<!-- tavola-assets" LF
entry          = header-line *full-b64-line [short-b64-line]
header-line    = "asset" SP path SP media-type SP size SP "sha256:" 64hexlow LF
full-b64-line  = 64b64char LF
short-b64-line = 1*63b64char LF
end-line       = "-->" LF
empty-line     = LF
path           = "assets/" segment *("/" segment)
segment        = 1*(%x61-7A / DIGIT / "_" / "." / "-")   ; lowercase ASCII only
size           = "0" / (%x31-39 *DIGIT)                  ; decoded octets
hexlow         = DIGIT / %x61-66
b64char        = ALPHA / DIGIT / "+" / "/" / "="
media-type     = "image/png" / "image/jpeg" / "image/webp" / "image/avif" / "image/gif"
               / "image/svg+xml" / "text/csv" / "application/json" / "text/plain"
```

Normative rules for the asset section:

- `R-PKG-001` The asset region starts at the last line that is exactly `<!-- tavola-assets` and ends at the next line that is exactly `-->`. After it, a file MUST contain only empty lines and at most one signature block (WS4).
- `R-PKG-002` The body ends before the asset region. Parsers MUST NOT pass the asset region to the Markdown parser.
- `R-PKG-003` The base64 text MUST be canonical RFC 4648 base64 with `=` pad characters. Its decoded length MUST equal `size`.
- `R-PKG-004` A segment MUST NOT be `.`, `..` or `.git`. It MUST NOT end with `.` or contain `--`. Its part before the first dot MUST NOT be a Windows device name (`con`, `prn`, `aux`, `nul`, `com1` to `com9`, `lpt1` to `lpt9`). A path MUST be 255 octets or fewer and MUST NOT be both a file and a folder.
- `R-PKG-005` Producers MUST sort entries by path and MUST write LF line ends. Parsers MUST accept CRLF in the asset region.
- `R-PKG-006` Duplicate paths, any other line in the region, or a hash mismatch make the asset section invalid. A Viewer MUST verify size and hash before it shows an asset.
- `R-PKG-007` A Viewer MUST show an asset that fails verification as a placeholder with its alt text, and MUST show the rest of the document.
- `R-PKG-008` A body link `assets/P` or `./assets/P` resolves first to the embedded asset P. In the folder form, it then resolves to the file `assets/P` beside the document, only under the WS4 rules for local files.
- Proposed limits for WS4: 256 assets, 16 MiB for each decoded asset and 64 MiB for each file.

### Complete example with assets

The front matter keys `title`, the rich block syntax and the alt text rules belong to WS1, WS2 and WS4. The example assumes their baselines. The asset section below is valid: the hashes and sizes match the base64 text.

````markdown
---
tavola: 1.0
title: Quarterly revenue review
extensions:
  acme.waterfall: 2.1.0 sha256:1dee6ce0ceb62e245195b46bbd701c9e8b1a46c86ec4d86a317a2c05ec24d572
requires: [acme.waterfall]
---

# Quarterly revenue review

Revenue grew in each quarter of 2026.

![Revenue trend, Q1 to Q4 2026](assets/revenue.png)

```acme.waterfall
title: Change in operating cost
steps:
  - {label: Q3 cost, value: 410}
  - {label: Cloud, value: -35}
  - {label: Staff, value: 22}
```

![The API gateway sends requests to two services](assets/gateway.svg)

<!-- tavola-assets
asset assets/gateway.svg image/svg+xml 178 sha256:c915e035406ac8e93313aa3ffaeb332ec50ebbca7d93b81654c212c1a9264ad5
PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9
IjAgMCAxMjAgNjAiPjxyZWN0IHdpZHRoPSIxMjAiIGhlaWdodD0iNjAiIGZpbGw9
IiMxZjRlNzkiLz48dGV4dCB4PSIxMiIgeT0iMzYiIGZpbGw9IiNmZmZmZmYiIGZv
bnQtc2l6ZT0iMTYiPkdhdGV3YXk8L3RleHQ+PC9zdmc+Cg==

asset assets/revenue.png image/png 70 sha256:497790947d4666760ce38f3c00e852c71fdb66cae849bae8e9ede352719e1581
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhf
DwAChwGA60e6kgAAAABJRU5ErkJggg==
-->
````

Show assets as hash lines in Git diffs:

```gitattributes
*.tavola.md diff=tavola
```

```ini
[diff "tavola"]
	textconv = tavola git-textconv
```

### Version line and WS6 front matter keys

```text
Version line regex (one top-level line in the YAML front matter):
^tavola:[ ]+(?:"(?<q>(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?)"|'(?<s>(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?)'|(?<u>(0|[1-9][0-9]*)(\.(0|[1-9][0-9]*))?))[ ]*$
```

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://tavola.dev/schemas/1.0/front-matter-pkg.schema.json",
  "title": "Front matter keys that WS6 owns",
  "type": "object",
  "properties": {
    "tavola": {
      "description": "Format version. Parsers read it from the raw line, not from this value.",
      "type": ["string", "number", "integer"]
    },
    "extensions": {
      "type": "object",
      "propertyNames": { "pattern": "^[a-z][a-z0-9]{1,15}\\.[a-z][a-z0-9]*(-[a-z0-9]+)*$", "maxLength": 64 },
      "additionalProperties": {
        "type": "string",
        "pattern": "^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)( sha256:[0-9a-f]{64})?$"
      }
    },
    "requires": {
      "type": "array",
      "uniqueItems": true,
      "items": { "type": "string", "pattern": "^[a-z][a-z0-9]{1,15}\\.[a-z][a-z0-9]*(-[a-z0-9]+)*$" }
    }
  },
  "required": ["tavola"],
  "additionalProperties": true
}
```

### Core interface and Wasm host protocol

```typescript
export interface FormatVersion { major: number; minor: number }

export type DetectionSource = 'version-line' | 'suffix' | 'media-type' | 'user' | 'assumed';

export interface Detection {
  isTavola: boolean;
  source: DetectionSource;
  version: FormatVersion;
  declared: boolean;
}

export interface AssetEntry {
  path: string;
  mediaType: string;
  size: number;
  sha256: string;
  headerLine: number;
}

export interface SourceRange { startLine: number; endLine: number }

export interface SplitFile {
  frontMatter?: SourceRange;
  body: SourceRange;
  assets?: { region: SourceRange; entries: AssetEntry[]; valid: boolean };
  signature?: SourceRange;
}

export interface ParseInput {
  text: string;
  fileName?: string;
  mediaType?: string;
  verifiedAssets?: AssetEntry[];
  installedExtensions?: { name: string; version: string; sha256: string; schema: object }[];
}

export interface Diagnostic {
  code: string;
  severity: 'error' | 'warning' | 'information';
  range: { start: { line: number; column: number }; end: { line: number; column: number } };
  message: string;
}

export interface ParseResult {
  detection: Detection;
  split: SplitFile;
  tree: unknown; // WS1 typed tree, defined by schemas/typed-tree.schema.json
  diagnostics: Diagnostic[];
}

export interface TavolaCore {
  readonly coreVersion: string;
  readonly formatVersions: string[];
  parse(input: ParseInput): ParseResult;
  validate(input: ParseInput): Diagnostic[];
  fix(input: ParseInput, codes?: string[]): { text: string; applied: string[] };
}
```

The Go and Python hosts write one JSON request per line to standard input. They read one JSON response per line from standard output:

```json
{"id": 7, "op": "parse", "input": {"text": "---\ntavola: 1.0\n---\n\n# Title\n", "fileName": "a.tavola.md"}}
```

```json
{"id": 7, "ok": true, "result": {"detection": {"isTavola": true, "source": "version-line", "version": {"major": 1, "minor": 0}, "declared": true}, "split": {"frontMatter": {"startLine": 1, "endLine": 3}, "body": {"startLine": 4, "endLine": 5}}, "tree": {"type": "document", "children": [{"type": "heading", "depth": 1, "text": "Title"}]}, "diagnostics": []}}
```

### IANA variant registration

```text
Identifier: tavola
Name: Tavola
Description:
   Tavola is a CommonMark 0.31.2 and GFM profile for documents that
   people and agents write, that viewers show as a page or a slide
   deck, and that cannot run code. Named fenced blocks hold charts,
   data tables and diagrams as data. A Tavola file declares itself
   with the front matter line "tavola: MAJOR.MINOR". An optional HTML
   comment at the end of the file holds hashed base64 assets. A
   recipient that does not know this variant can show the file as
   CommonMark with no loss of the text.
Additional Parameters: None.
Fragment Identifiers: As defined by the anchor section of the Tavola
   specification (heading and block ids).
References: Tavola Specification, version 1.0.
Contact Information: (organisation) Tavola project editors.
```

### Operating system declarations

```xml
<key>UTExportedTypeDeclarations</key>
<array>
  <dict>
    <key>UTTypeIdentifier</key><string>dev.tavola.document</string>
    <key>UTTypeDescription</key><string>Tavola document</string>
    <key>UTTypeConformsTo</key><array><string>net.daringfireball.markdown</string></array>
    <key>UTTypeTagSpecification</key>
    <dict>
      <key>public.filename-extension</key><array><string>tavola.md</string></array>
    </dict>
  </dict>
</array>
```

```ini
Windows Registry Editor Version 5.00

[HKEY_CURRENT_USER\Software\Classes\Tavola.Document.1]
@="Tavola document"
"FriendlyTypeName"="Tavola document"

[HKEY_CURRENT_USER\Software\Classes\Tavola.Document.1\shell\open\command]
@="\"C:\\Program Files\\Tavola\\Tavola.exe\" \"%1\""

[HKEY_CURRENT_USER\Software\Classes\.md\OpenWithProgids]
"Tavola.Document.1"=""
```

```xml
<?xml version="1.0" encoding="UTF-8"?>
<mime-info xmlns="http://www.freedesktop.org/standards/shared-mime-info">
  <mime-type type="text/x-tavola">
    <comment>Tavola document</comment>
    <sub-class-of type="text/markdown"/>
    <glob pattern="*.tavola.md" weight="60"/>
  </mime-type>
</mime-info>
```

### Extension manifest and organisation policy

The `tavola-manifest` custom section of an extension file:

```json
{
  "name": "acme.waterfall",
  "version": "2.1.0",
  "contract": "tavola:extension/render@1.0.0",
  "title": "Waterfall chart",
  "licence": "Apache-2.0",
  "homepage": "https://example.com/acme/waterfall",
  "source": "https://github.com/acme/tavola-waterfall",
  "fallback": "table-of-steps",
  "formatVersions": ">=1.0 <2.0"
}
```

An organisation policy file (schema owned jointly with WS4):

```json
{
  "policyVersion": 1,
  "userInstall": "verified",
  "substitution": "exact",
  "allow": [
    {
      "names": "acme.*",
      "signer": {
        "issuer": "https://token.actions.githubusercontent.com",
        "subjectPattern": "^https://github\\.com/acme/tavola-[a-z-]+/\\.github/workflows/release\\.yml@refs/tags/v[0-9.]+$"
      }
    },
    { "names": "x.finance-*", "signer": { "publicKey": "keys/finance-team.pub" } }
  ],
  "denyDigests": ["sha256:0b3c7f1a9d2e4c6b8a0f1e3d5c7b9a1f2e4d6c8b0a1f3e5d7c9b1a3f5e7d9c1b"]
}
```

### Conformance example and case

A spec example, as the specification source writes it:

`````text
````example
---
tavola: 1.0
---

```kpi-tile
value: 42
```
.
{"type": "document", "children": [{"type": "richBlock", "name": "kpi-tile", "fallbackLevel": 2}]}
.
[{"code": "AGT-E-UNKNOWN-BLOCK", "severity": "error", "start": {"line": 5, "column": 1}}]
````
`````

The extracted case:

```json
{
  "id": "pkg-fallback-004",
  "requirement": "R-PKG-031",
  "classes": ["parser", "validator", "viewer"],
  "since": "1.0",
  "input": { "text": "---\ntavola: 1.0\n---\n\n```kpi-tile\nvalue: 42\n```\n", "fileName": "case.tavola.md" },
  "expect": {
    "treeMatch": "subset",
    "tree": { "type": "document", "children": [{ "type": "richBlock", "name": "kpi-tile", "fallbackLevel": 2 }] },
    "diagnostics": [{ "code": "AGT-E-UNKNOWN-BLOCK", "severity": "error", "start": { "line": 5, "column": 1 } }]
  }
}
```

### Repository layout

```text
tavola/
├── spec/                    Specification, written as Tavola files
│   ├── core.tavola.md       Syntax, typed tree, versions, fallback
│   ├── assets.tavola.md     Asset section and folder form
│   ├── extensions.tavola.md Names, pins, package, distribution
│   ├── conformance.tavola.md
│   ├── registry/            prefixes.json, catalogue.json
│   └── iana/                Variant registration text
├── schemas/                 JSON Schemas 2020-12 (front matter, typed tree, blocks, diagnostics, manifest, policy, case)
├── conformance/
│   ├── cases/AREA/ID.json   Extracted and hand-written cases
│   ├── files/               Byte-exact inputs and assets
│   ├── corpus/              Fifty or more real documents
│   └── results/             Published results for each implementation
├── packages/
│   ├── ts/                  core, assets, schemas, view, chart, diagram, exthost, export-pdf, export-pptx, cli, lsp, vscode
│   ├── go/                  tavola, assets, extstore, cmd/tavola
│   └── py/                  tavola, tavola-index
├── core-wasm/               esbuild and Javy build of @tavola/core, with checksum
├── extensions/              Contract WIT (WS2, WS4), SDK and two sample extensions
├── skill/                   Agent Skill (WS5)
├── tools/                   spec-extract, conformance-harness, schema-codegen, fuzz, bench, release
├── rfcs/                    NNNN-title.md
├── governance/              GOVERNANCE.md, TRADEMARKS.md, CONTRIBUTING.md
├── docs/                    Website, guides, architecture
└── LICENSES/                Apache-2.0, CC-BY-4.0, CC0-1.0
```

## Interfaces and assumptions

| Workstream | What WS6 assumes or asks |
|---|---|
| All | The new user requirement makes the browser renderer primary. PKG-19 treats static HTML as a display mode, not an export. |
| WS1 | Front matter is YAML between `---` lines at the start of the file. Please reserve keys that start with `tavola` or `x-`, and dotted keys. The fence name grammar accepts `prefix.name`. The typed tree has a stable JSON schema with positions. The canonical writer edits source ranges. Note: mdformat 1.0.0 without its front matter plugin turned front matter into a thematic break and a heading in my test. |
| WS2 | Core block names have no prefix. The extension contract has a versioned WIT world, which the manifest names. The block schema travels in the `tavola-schema` section. WS2 MAY let a dataset block link a `text/csv` asset. WS2 defines the level 2 placeholder content. |
| WS3 | HTML leaves the export list; PKG-19 covers it. PDF and PowerPoint exports embed verified assets. The views show the level 1 banner, the required-extension banner and the export confirmation. |
| WS4 | Please confirm the asset media allowlist, the SVG-as-image rule, verify-before-show, the proposed size limits and the local file rules for the folder form. The signature block comes after the asset section and covers the whole file. The installer rejects components with imports. The policy file is a joint schema. |
| WS5 | Validator rule codes for PKG rules use the WS5 code scheme. Conformance cases compare WS5 diagnostics on code, severity and start position. Indexers skip the asset section and use fallback text for unknown blocks. The Agent Skill tells agents to stop at `<!-- tavola-assets` and to use `tavola pack`. The anchor syntax fills the IANA fragment field. I propose Python for the reference indexer and MCP server. |
| Baseline | Confirmed: one file with hashed assets, `variant=tavola`, glTF-style versions. Changed: suffix `.tavola.md`; no `minVersion`; no ZIP form in v1; Zipdown container replaced by a compatible profile. |

## v1 and later

| In v1 | Later |
|---|---|
| Single file and folder form | ZIP form, only if E-PKG data shows need |
| Asset section with nine media types | PDF and font assets, after a WS4 review |
| `tavola: MAJOR.MINOR`, three fallback levels | Per-block must-understand markers, if a minor feature needs them |
| `.tavola.md`, `variant=tavola`, OS declarations | Linguist entry, Quick Look preview extension |
| Extension names, pins, OCI distribution, Sigstore, policy | Ratified `tavola.*` extensions; private catalogue mirrors |
| Seven conformance classes, results page | Interop dashboard across external implementations |
| TypeScript core with Go and Python Wasm hosts | Native Parsers that pass 100% of Parser cases may replace the Wasm core in a host |
| Steward-led governance with OWFa 1.0 | JDF project, then an international standard route |
| Zipdown converter | Full Zipdown alignment if Zipdown format 2 meets PKG-02 conditions |

## Risks and validation experiments

The roadmap (PKG-21) also schedules the five research experiments:

1. Syntax test, in M0.
2. Chart vocabulary test, in M0.
3. Browser leak test, in M1.
4. Consent study, in M2.
5. Retrieval test, in M3.

| ID | Risk | Method | Success criterion | Effort |
|---|---|---|---|---|
| E-PKG-1 | Hosted tools show the payload | Upload the six test files to GitHub, GitLab, Obsidian and the VS Code preview; capture each view | The asset comment is invisible in all four | 1 day |
| E-PKG-2 | The core is too slow in QuickJS | Run parse and validate on 50 corpus files (median 20 KB, maximum 200 KB) in Go on wazero and in Python on wasmtime | 95th percentile 250 ms or less; output identical to Node | 3 days |
| E-PKG-3 | OS type behaviour of multi-dot names | On macOS 27 read `mdls` and the `UTType` of `a.tavola.md`; on Windows 11 check the association | Behaviour recorded; PKG-05 text updated | 1 day |
| E-PKG-4 | Editors and formatters damage files | Edit and save the example in VS Code, Obsidian, the GitHub web editor, Prettier and mdformat with its front matter plugin; then validate | Asset section and version line unchanged in all | 2 days |
| E-PKG-5 | The spec is unclear because one implementation exists | An engineer who did not write the core writes a Python Parser from the spec text in four weeks | 95% or more of Parser cases pass; each failure gives a spec or test fix | 4 weeks |
| E-PKG-6 | The name "Tavola" is not free | Trademark clearance search in classes 9 and 42 in Australia, the United States and the European Union | No blocking mark; else choose a new name before M1 | 2 weeks, external |
| E-PKG-8 | Browser budgets miss | Build `view.js`, `chart.js` and `diagram.js`; measure gzip size and first render on the corpus in three engines on a 2024 laptop and phone | All PKG-19 budgets met | 1 week |
| E-PKG-7 | Install path attacks (Zed lesson) | Fuzz the installer with malformed components, custom sections and OCI manifests | No crash, no write outside the store, no accepted import | 1 week |

Local experiment already done for PKG-01: six asset layouts in 12 Markdown library set-ups and two formatters. The scripts and outputs are in the WS6 scratch folder, `/tmp/claude-0/s/101418833155/scratchpad/ws6/`.

## Open questions

1. Which domain and GitHub organisation will the steward use? The UTI, the schema `$id` values, the Go module path and the npm scope depend on the answer. This analysis uses `dev.tavola` and `tavola.dev` as placeholders.
2. Does the JDF series agreement offer the OWFa 1.0 patent mode today? The only source is a 2024 secondary slide deck.
3. Will WS4 allow the folder form to read sibling files outside a workspace that the user opened?
