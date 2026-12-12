# Package Tavola as one `.tavola.md` file with a hashed asset comment, and build one TypeScript core that a shared test suite governs

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).

Former status: integrated into [the architecture](../../architecture/README.md), revision 2. The README wins on each decision and change that it states. For detail, the sections that the README links are normative, except text marked **[Void]** or **[Changed]**.


Workstream WS6: package format, versions, governance and implementation. ID prefix `PKG`. WS8 decides between an HTML converter and native browser render. Parts that depend on that choice have the mark **[WS8]**.

## Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| PKG-01 | Put assets in one final HTML comment: one header line per asset (path, media type, size, SHA-256), then base64 lines. | High | Hard |
| PKG-02 | Define a Zipdown-compatible profile with a two-way converter, not the Zipdown container. | Medium | Easy |
| PKG-03 | Support the single file and the folder form. Define no ZIP form in v1. | High | Easy |
| PKG-04 | Use the suffix `.tavola.md`, not `.tav.md`. | Medium | Hard |
| PKG-05 | Use `text/markdown; charset=UTF-8; variant=tavola`. Register it with IANA and declare OS types that conform to Markdown. | High | Hard |
| PKG-06 | Mark a file with the front matter line `tavola: 1.0`, read by a fixed line grammar. | High | Hard |
| PKG-07 | Use `MAJOR.MINOR` format versions with no `minVersion`, and `0.N` for drafts. | High | Hard |
| PKG-08 | Ignore unknown content on read, keep it on save, and warn by declared version. | High | Hard |
| PKG-09 | Use three fallback levels and a banner for absent required extensions. | High | Hard |
| PKG-10 | Name extensions `prefix.name` with a registered prefix. | High | Hard |
| PKG-11 | Pin extensions as `name: VERSION sha256:HEX`, with a `requires` list. | Medium | Hard |
| PKG-12 | Ship one Wasm component per extension through OCI registries. Install ahead of time, never at display time. | Medium | Easy |
| PKG-13 | Sign releases with Sigstore. Apply trust levels and an organisation policy file (with WS4). | Medium | Easy |
| PKG-14 | Write executable spec examples and extract them into a JSON suite. | High | Easy |
| PKG-15 | Define seven conformance classes, which include Browser Viewer, and BCP 14 requirement IDs. | High | Easy |
| PKG-16 | Use CC BY 4.0 (spec), Apache-2.0 (code), CC0 (tests), OWFa 1.0 (patents) and a trademark policy. | High | Hard |
| PKG-17 | Decide by staged RFCs. Move to a JDF project after v1, with a DocLang liaison. | Medium | Easy |
| PKG-18 | Build one TypeScript core. Run it natively in JavaScript hosts and as Wasm in Go and Python. | Medium | Easy |
| PKG-19 | Deliver to browsers through one package with four entry points, size budgets and lazy chunks. Keep it valid for both WS8 models. | Medium | Easy |
| PKG-20 | Use one monorepo with a read-only suite mirror. | High | Easy |
| PKG-21 | Release v1 after milestones M0 to M4, with measurable exit criteria and all experiments. | Medium | Easy |

## Requirements covered

| Requirement item | Decision IDs |
|---|---|
| Markdown at heart; Plain text first | PKG-01, PKG-02, PKG-04, PKG-06 |
| Rich blocks by name; New components, same safety; Extension builders | PKG-10 to PKG-13 |
| Check before sharing; Predictable for agents; Writing agents | PKG-06, PKG-08, PKG-14, PKG-15, PKG-18 |
| Searchable by meaning; Retrieval agents | PKG-01, PKG-18 |
| Precise citations | PKG-05 (fragment syntax from WS5) |
| Self-describing | PKG-06, PKG-07 |
| Safe to open from anyone; Safe by construction; Security and platform owners | PKG-01, PKG-12, PKG-13, PKG-19 |
| Self-contained by default | PKG-01, PKG-03 |
| Graceful fallback; Readers | PKG-08, PKG-09 |
| Authors | PKG-03, PKG-04, PKG-20 |
| Agents are first-class users | PKG-06, PKG-18 |
| One source, many views | PKG-03, PKG-18, PKG-19 |
| New: renders in browsers easily and securely | PKG-15, PKG-18, PKG-19 |

## Architecture view

### File anatomy and the read path

A parser splits the bytes into four regions before it parses Markdown. Thus the asset section never reaches the Markdown parser, and a body edit never breaks the asset section.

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
  CORE --> BV["@tavola/view: browser delivery (model from WS8)"]
  CORE --> JS["Node hosts: CLI, LSP, exporters"]
  CORE --> WASM["tavola-core.wasm (QuickJS through Javy)"]
  WASM --> GO["Go host: tavola binary, extension store"]
  WASM --> PY["Python host: tavola, tavola-index"]
  SUITE -.-> BV
  SUITE -.-> JS
  SUITE -.-> GO
  SUITE -.-> PY
```

**[Changed: Go and Python wrap one native binary (REV-05), and the indexer is TypeScript, `@tavola/index` (C34); see [README §4.8.1](../../architecture/README.md#481-one-core-several-hosts).]**

## Decisions

### PKG-01: Put assets in one final HTML comment with a header line per asset

**Context.** The baseline puts hashed base64 assets after the body of one UTF-8 file (Report: Store one UTF-8 file with hashed assets after the body). The container was open. I tested six layouts with a 21,694-byte PNG and a 156-byte SVG in 12 library set-ups and two formatters. The set-ups covered commonmark.js, marked, markdown-it, micromark, cmark-gfm, comrak, Python-Markdown and mistune.

| Layout | Payload visible in | Prettier 3.10.2 | mdformat 1.0.0 | Body edit safe |
|---|---|---|---|---|
| Inline data URIs | Source, as one long line | No change | Not tested | Yes |
| Zipdown 0.5 container | 2 of 12; framing in 12 | Broke it | Not tested | No |
| Fenced blocks | 12 of 12 | No change | Not tested | Yes |
| Final HTML comment | 2 of 12 (raw HTML off) | No change | No change | Yes |
| Link reference definitions | 1 of 12 | Changed quotes | **Deleted the assets** | Yes |
| Sibling folder | None | No change | No change | Yes |

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Inline data URIs | ⚠️ no hash | ❌ 29 KB line in prose | ❌ blobs in context | ❌ | ✅ | ⚠️ CSP needs `data:` |
| Fenced blocks | ✅ hashes | ❌ payload shows | ⚠️ | ❌ code wall | ✅ | ✅ |
| Final HTML comment | ✅ strict grammar | ⚠️ shows if raw HTML is off | ✅ stop at one line | ✅ hidden in most tools | ✅ | ✅ formatters keep it |
| Link reference definitions | ✅ | ✅ hidden in 11 of 12 | ✅ | ✅ | ✅ | ❌ mdformat deletes data |

**Decision.** Store assets in one HTML comment at the end of the file.

- Start it with the exact line `<!-- tavola-assets` and end it with the exact line `-->`.
- For each asset, write `asset PATH MEDIA-TYPE SIZE sha256:HEX`, then base64 in lines of 64 characters. Separate entries with one empty line.
- Put no body hash, byte offsets or line numbers in the file.
- Link assets by relative path, for example `![Revenue trend](../../architecture/analysis/assets/revenue.png)`.

**Consequences.** Any editor can change the body, and the file stays valid. Most libraries hide the payload, and both formatters kept it. Tools that escape raw HTML show the base64 after the body. Base64 adds 33%, and `tavola git-textconv` shortens Git diffs.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a hosted tool in E-PKG-1 that shows the payload.

### PKG-02: Define a Zipdown-compatible profile, not the Zipdown container

**Context.** Zipdown 0.5 is the closest precedent and has the IANA variant `zipdown`. A Zipdown viewer "MUST check the body's hash before showing the body" (Zipdown §20). Its index uses absolute line ranges, and its pointer uses a byte offset (Zipdown §12, §14). Its mandatory epilogue says "Grab a Zipdown reader at zd.treeflow.ai" (Zipdown §13). The authors call it "not yet stable".

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Align: Tavola files are Zipdown files | ✅ | ⚠️ visible framing | ❌ each body edit breaks the file | ❌ third-party link in each file | ✅ | ❌ unstable, one company |
| Compatible profile and converter | ✅ | ✅ | ✅ edits stay valid | ✅ | ✅ small converter | ✅ independent |
| Diverge fully | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ no bridge |

**Decision.** Keep the Zipdown asset model: relative `assets/` paths, padded base64 in 64-character lines, SHA-256 of decoded bytes, verify before show and no remote loads. Use the PKG-01 container. Ship `tavola convert --to zipdown` and `--from zipdown`, which keep body bytes and asset hashes. A converted file declares `zd-markdown-flavor: tavola`, as Zipdown §6.2 allows.

**Consequences.** Zipdown tools can carry Tavola documents after conversion. Tavola does not depend on a draft that it cannot control.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** a stable Zipdown format 2 with no body-bound hashes or offsets and a neutral epilogue.

### PKG-03: Support the single file and the folder form, with no ZIP form in v1

**Context.** The baseline allows ZIP for transport (Report: Store one UTF-8 file). A ZIP reader brings Zip Slip paths and bombs with ratios over 28 million (Note 06 §1). Zed's 2026 sandbox escape came through archive extraction, not through Wasm (Report: Run extensions as WebAssembly). The single file is already one attachment.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Single file only | ✅ | ✅ | ✅ | ⚠️ no images on GitHub | ✅ | ✅ |
| Single file plus folder form | ✅ with path rules | ✅ GitHub shows images | ✅ | ✅ | ✅ | ✅ |
| Plus a ZIP form | ❌ archive attacks | ❌ binary | ❌ | ⚠️ | ❌ three readers | ⚠️ |

**Decision.** The single file holds its assets in the asset section and is the form to send, sign and archive. The folder form is a `.tavola.md` file with an `assets/` folder beside it, for Git and image editors. `tavola pack` embeds linked assets. `tavola unpack` writes only into a new, empty folder and follows no links (Zipdown §11.2).

**This overturns the baseline item "Allow ZIP only as a transport."**

**Consequences.** One reader handles both forms. A later minor version can add ZIP if a measured need appears.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** more than 5% of the M3 corpus above the WS4 size limit.

### PKG-04: Use the suffix `.tavola.md`

**Context.** Linguist, VS Code and Obsidian treat any `*.md` name as Markdown (Note 06 §3). RFC 7764 §2.1 recommends "the variant identifier as the prefix to the file extension". Thus a tool that follows it reads `.tav.md` as the unregistered variant `tav`. Apple and Microsoft systems use the last suffix only (test E-PKG-3).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `.tavola.md` | ✅ | ✅ Markdown everywhere | ✅ | ✅ name explains itself | ✅ | ✅ RFC 7764 form |
| `.tav.md` (baseline) | ✅ | ✅ | ✅ | ⚠️ "tav" is opaque | ✅ | ⚠️ variant `tav` |
| `.tav` | ✅ | ❌ no Markdown display | ⚠️ | ⚠️ | ⚠️ | ⚠️ |

**Decision.** Producers MUST save new documents as `NAME.tavola.md`. A `.md` file with the version line (PKG-06) is also a Tavola document. **This overturns the baseline suffix `.tav.md`.**

**Consequences.** A recipient can search the suffix word and find a viewer. Other workstreams must change `.tav.md` in their examples.

**Confidence:** Medium. **Reversibility:** Hard. **Evidence that would change it:** a failed trademark clearance (E-PKG-6).

### PKG-05: Register `variant=tavola` and declare OS types that conform to Markdown

**Context.** The Markdown Variants registry is "First Come First Served" and had 14 entries in November 2026 (Note 06 §3). RFC 7763 gives no magic number, and no `+markdown` suffix exists. Apple systems have the type `net.daringfireball.markdown` from version 27.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `text/markdown; variant=tavola` | ✅ | ✅ falls back to Markdown | ✅ | ✅ | ✅ one template | ✅ |
| `text/vnd.tavola` | ✅ | ❌ unknown text | ✅ | ⚠️ | ⚠️ expert review | ✅ |

**Decision.**

- Media type `text/markdown; charset=UTF-8; variant=tavola`. Submit the template at M1, after trademark clearance.
- Apple: export `dev.tavola.document` (placeholder), which conforms to `net.daringfireball.markdown`. Claim Markdown with rank `Alternate`.
- Windows: register `Tavola.Document.1` under `.md\OpenWithProgids`.
- Linux: add `text/x-tavola`, a subclass of `text/markdown`, with the glob `*.tavola.md`.
- VS Code: keep the language id `markdown`, and activate the Tavola extension by suffix or version line.
- Linguist: no entry in v1, because a new language stops the Markdown display.

**Consequences.** Double-click opens the default Markdown app. The Tavola viewer appears in "Open With".

**Confidence:** High. **Reversibility:** Hard for IANA, easy for OS declarations. **Evidence that would change it:** proof in E-PKG-3 that Launch Services matches multi-dot tags.

### PKG-06: Mark a Tavola file with a version line that a fixed grammar reads

**Context.** Text has no magic number, so a front matter key must mark the file. Each tested YAML parser turned `version: 1.10` into 1.1 (Report: Front matter, raw HTML and the parser need strict rules). JavaScript writes the float `1.0` as `"1"`. Zipdown solves the same problem: "readers find zd- entries by that spelling, never through a library" (Zipdown §4.5).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `tavola: 1.0`, read by line grammar | ✅ no parser differential | ✅ | ✅ unquoted is safe | ✅ | ✅ one regex | ✅ |
| `tavola: "1.0"`, read by YAML | ⚠️ no quotes gives 1.1 | ✅ | ⚠️ | ✅ | ✅ | ⚠️ |
| `tavola: 1.0.0` | ✅ | ✅ | ✅ | ⚠️ patch has no use | ✅ | ⚠️ |

**Decision.** The front matter contains exactly one top-level line `tavola: MAJOR.MINOR`. Parsers read it from the raw line with the regex in the specification sketch, never from the YAML value. Quoted forms and `tavola: 1` are also valid. Detection order:

1. A version line gives the declared version.
2. Else, the suffix, the media type variant or a user choice gives 1.0, and the validator reports the absent line.
3. Else, the file is plain Markdown. A Tavola tool MAY read it as 1.0.

**Consequences.** One rule works in all languages. A second `tavola:` line makes the file invalid.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a WS1 front matter syntax other than YAML.

### PKG-07: Use glTF-style `MAJOR.MINOR` versions with no `minVersion`

**Context.** glTF minor versions are "backward and forward compatible", and an asset can set `minVersion` (Note 06 §4). Tavola shows each unknown block as a visible placeholder (PKG-09). Thus an old viewer never hides a new block without a sign.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `MAJOR.MINOR`, no `minVersion` | ✅ | ✅ | ✅ one key | ✅ | ✅ | ✅ |
| glTF with `minVersion` | ✅ | ✅ | ⚠️ agents must compute it | ✅ | ⚠️ | ✅ |
| Living standard | ✅ | ✅ | ⚠️ | ✅ | ✅ | ❌ old files can change sense |

**Decision.**

- A minor version only adds. It MUST NOT remove a feature or change the sense of current syntax. Each new property has a default that keeps the old sense.
- Only a major version removes a feature. Viewers MUST show the previous major version for five years.
- Drafts use `0.N`, and each may break. The specification text has its own errata number.
- A viewer shows a file with a newer minor version, with a short notice.

**Consequences.** Authors and agents write one value. **This removes `minVersion` from the baseline.**

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a minor feature that a viewer cannot ignore without a silent change of sense.

### PKG-08: Ignore unknown content on read, keep it on save, and warn by declared version

**Context.** Protocol Buffers and nbformat keep unknown fields. Tiptap discards content outside its schema by default (Report: Use glTF-style versions). An unknown key can be a new feature or an agent typo.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Ignore, keep, warn by version | ✅ | ✅ | ✅ typos found | ✅ | ✅ | ✅ |
| Reject unknown content | ✅ | ✅ | ⚠️ | ❌ new files fail | ✅ | ❌ |
| Ignore silently | ✅ | ✅ | ❌ typos hidden | ✅ | ✅ | ✅ |

**Decision.**

| Unknown item | Viewer | Validator, file not newer | Validator, file newer | Producer |
|---|---|---|---|---|
| Front matter key | Ignore | Warning, "did you mean" | Information | Keep |
| Key with prefix `x-` | Ignore | None | None | Keep |
| Rich block type | Level 2 | Error if no pin | Information | Keep bytes |
| Block property | Level 3 | Warning | Information | Keep |
| Enum value | Level 2 | Error | Information | Keep |
| Media type outside allowlist | No display | Error | Error | Keep |

Reserve keys that start with `tavola` (specification) or `x-` (private use), and dotted keys (owner of that prefix). Producers SHOULD edit source ranges, so that order and comments stay.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a WS1 parser that cannot keep front matter source ranges.

### PKG-09: Use three fallback levels and a banner for absent required extensions

**Context.** Mature catalogue formats define behaviour for a newer document, an unknown element and an unknown property (Note 07 §3). The requirement names only the block placeholder. glTF uses `extensionsRequired` for content that a viewer must understand.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Three levels plus banner | ✅ | ✅ | ✅ index uses fallback text | ✅ | ✅ | ✅ |
| Block placeholder only | ✅ | ✅ | ⚠️ | ⚠️ new majors look wrong | ✅ | ⚠️ |
| Refuse to open | ✅ | ❌ | ❌ | ❌ | ✅ | ⚠️ |

**Decision.**

- Level 1 (document): for an unsupported major version, show plain Markdown under Tavola safety rules, with a banner.
- Level 2 (block): show the WS2 placeholder for an unknown type, an absent optional extension, a pin mismatch or a schema failure.
- Level 3 (property): ignore unknown properties and keep them.
- Absent required extension: level 2 for its blocks, a document banner, and confirmation before export.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** M2 reader tests that find the banner unclear.

### PKG-10: Name extensions `prefix.name` with a registered prefix

**Context.** glTF lets "Any vendor" request a prefix by GitHub issue and has 81 prefixes (Note 06 §5). The fence info string must hold the name, and a dot is valid there.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `prefix.name`, prefix registry | ✅ | ✅ | ✅ short, greppable | ✅ | ✅ | ✅ |
| Reverse-DNS | ✅ | ✅ | ⚠️ long | ⚠️ | ✅ | ✅ |
| URL namespaces | ✅ | ⚠️ | ❌ typo-prone | ❌ | ⚠️ | ✅ |

**Decision.**

- Grammar: prefix `[a-z][a-z0-9]{1,15}`, a dot, then name `[a-z][a-z0-9]*(-[a-z0-9]+)*`, 64 characters or fewer.
- Registry: `spec/registry/prefixes.json`, first come first served. The requester shows control of a domain or GitHub organisation.
- Reserved: `tavola` (ratified), `ext` (multi-vendor), `x` (private), `test` and `example`. Core blocks have no prefix (WS2).
- Lifecycle: Proposal, Draft, Candidate (tests and two independent viewers), Ratified, Deprecated.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a WS1 fence grammar that rejects dots.

### PKG-11: Pin each extension with an exact version and the SHA-256 of its file

**Context.** The Go checksum database keeps each module version the same for everyone (Report: Name extensions with a prefix). OCI tags can move, so only a digest fixes content.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| `name: VERSION sha256:HEX` plus `requires` | ✅ content fixed | ✅ | ✅ a tool adds the hash | ✅ | ✅ | ✅ |
| Version only | ❌ tag can move | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| glTF lists of names | ⚠️ no content pin | ✅ | ⚠️ two lists | ✅ | ✅ | ✅ |

**Decision.** The key `extensions` maps each name to an exact SemVer version, a space and `sha256:` with 64 lowercase hex characters. The hash is the SHA-256 of the `.wasm` file, which equals its OCI layer digest. The key `requires` MUST be a subset of `extensions`. Agents write the name and version, and `tavola fix` adds the hash. An organisation policy MAY allow a newer patch, with a notice.

**Consequences.** A malicious new release cannot replace a pinned extension.

**Confidence:** Medium. **Reversibility:** Hard. **Evidence that would change it:** a WS2 contract that needs more than one file.

### PKG-12: Ship one Wasm file per extension through OCI registries, and install ahead of time

**Context.** Chrome bans remotely hosted code, and Typst imports cached packages with no network (Note 06 §5). `wkg` publishes components to OCI registries. Zed's escape shows that install code is part of the trusted base (Note 04 §3).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| One `.wasm` with custom sections, OCI, local store | ✅ no archive, no fetch | ✅ | ✅ | ✅ | ✅ standard tools | ✅ any registry |
| ZIP package | ❌ archive attacks | ✅ | ✅ | ✅ | ⚠️ | ✅ |
| Fetch on first display | ❌ network at display | ✅ | ✅ | ✅ | ✅ | ❌ |

**Decision.**

- One extension is one Wasm component with custom sections `tavola-manifest` (JSON), `tavola-schema` (JSON Schema 2020-12) and optional `tavola-docs`. Validators read the schema and do not run the component.
- Publishers push to any OCI registry with layer type `application/wasm`.
- The catalogue is an append-only JSON file in Git. It maps names to repositories, publisher identities and digests.
- `tavola ext install NAME@VERSION` pulls by digest, verifies and stores `sha256/HEX.wasm`.
- Viewers never fetch at display time. Web viewers serve approved extensions from their own origin.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** WS4 runtime limits that custom sections cannot meet.

### PKG-13: Sign extension releases with Sigstore and apply organisation policy (with WS4)

**Context.** npm and PyPI link packages to builds with Sigstore records (Note 06 §5). VS Code signs extensions but does not sandbox them, so a signature shows the publisher, not safety (Note 04 §3).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Sigstore, provenance and policy file | ✅ | ✅ | ✅ | ✅ | ✅ Go libraries | ✅ |
| Catalogue key only | ⚠️ one key | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| No signatures | ❌ | ✅ | ✅ | ✅ | ✅ | ❌ |

**Decision.**

- Publishers sign with cosign keyless mode from CI and attach SLSA provenance. Private publishers MAY use a key and no public log.
- Trust levels: `bundled`, `verified`, `community` and `private`. Developer mode labels unsigned local builds.
- The installer rejects a component that imports any function (WS4).
- `tavola-policy.json` lists allow rules, denied digests, user install rights and patch substitution.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** a WS4 trust model that needs document signers in the same policy.

### PKG-14: Write executable spec examples and extract them into a JSON suite

**Context.** CommonMark keeps 652 runnable examples in its specification. The JSON Schema suite needs "only a JSON parser", and Bowtie publishes results (Note 06 §6). Implementations still drift, so a suite reduces drift but does not remove it.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Spec examples, JSON cases, results page | ✅ attack cases | ✅ | ✅ diagnostics tested | ✅ | ✅ | ✅ |
| Prose spec and reference code | ⚠️ | ✅ | ⚠️ | ✅ | ✅ | ❌ code becomes the spec |
| HTML output comparison | ⚠️ | ✅ | ❌ no diagnostics | ✅ | ✅ | ⚠️ ties tests to one WS8 model |

**Decision.**

- Each example has input, expected typed tree and expected diagnostics, separated by a line with one `.`.
- `tools/spec-extract` writes `conformance/cases/AREA/ID.json`. Hand-written cases add bytes, assets and attacks.
- Trees match as subsets. Diagnostics match on code, severity and start position.
- Each implementation supplies an adapter. The harness publishes results as a static page.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** a WS1 typed tree with no stable JSON form.

### PKG-15: Define seven conformance classes and a normative language policy

**Context.** ODF and EPUB separate producer and consumer requirements (Note 06 §6). The report uses "reader" for a person, so class names avoid it. RFC 8174 gives keywords normative force "only when they are in all capitals".

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Seven classes, two profiles | ✅ | ✅ | ✅ | ✅ | ✅ partial products can claim | ✅ |
| Producer and consumer only | ⚠️ viewers untested | ✅ | ⚠️ | ✅ | ✅ | ⚠️ |

**Decision.**

| Class | What it does | Tests |
|---|---|---|
| Parser | Bytes to version, typed tree and verified assets | Parser |
| Producer | Canonical save, pins, preservation | Parser, Producer |
| Validator | Diagnostics and fixes (WS5) | Parser, Validator |
| Viewer | Doc and deck views with fallback and safety rules | Parser, Viewer |
| Browser Viewer | A Viewer in current Chromium, Firefox and Safari and their previous majors | Parser, Viewer, Browser |
| Exporter | PDF or PowerPoint | Parser, Exporter **[Void: user decision U2; see README §2.3.]** |
| Indexer | Search chunks and anchors (WS5) | Parser, Indexer |

- Viewer and Exporter have a Core profile and an Extended profile with the WS4 extension host.
- A claim needs 100% of the required tests on the public results page.
- Browser tests run in Playwright in three engines. They check observable output only: display plan JSON, accessibility tree, network log and CSP reports. Thus they hold for both WS8 models.
- A Browser test fails on any request outside the base URL, any CSP or Trusted Types violation, or a chunk above its budget. Static output MUST contain no script.
- Normative text uses BCP 14 capitals with IDs such as `R-PKG-012`. CI fails when a requirement has no test. Write the specification in ASD-STE100.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** WS3 view rules that a display plan cannot express.

### PKG-16: Use CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 and a published trademark policy

**Context.** C2PA and WHATWG use CC BY 4.0 for specification text. OWFa 1.0 grants royalty-free copyright and patent rights with defensive termination (Note 06 §8). A 2024 deck lists OWFa 1.0 as a JDF patent mode (Trust Over IP; secondary). "Standard Markdown" had to change its name, so the name is the main control over forks.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ fits JDF |
| CC BY-SA spec, MIT code | ✅ | ✅ | ✅ | ✅ | ✅ | ⚠️ no patent grant |
| Proprietary spec | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |

**Decision.**

- Spec text: CC BY 4.0. Code: Apache-2.0 with DCO sign-off. Schemas, cases and corpus: CC0 1.0.
- Patents: an OWFa 1.0 commitment for each final version. Spec contributors sign the OWF CLA 1.0.
- Trademark: register "Tavola" in classes 9 and 42, after a clearance search in M0. Allow "Tavola-compatible" only with 100% results in the claimed class.

**Confidence:** High. **Reversibility:** Hard. **Evidence that would change it:** a failed clearance, or JDF terms that exclude OWFa 1.0.

### PKG-17: Decide by staged RFCs, and move to a JDF project after v1

**Context.** DocLang is "a sub-language of XML" whose "only job is machine understanding" (IBM Research, 12 August 2026; Note 06 §8). LF AI & Data founded it in June 2026 under the JDF governance model. DocLang encodes layout, page boxes and text order. It does not address how people write, show or secure documents. Thus it overlaps with Tavola on retrieval metadata only.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Steward-led to v1, then JDF project | ✅ | ✅ | ✅ | ✅ | ✅ fast start | ✅ entity holds the mark |
| W3C Community Group | ✅ | ✅ | ✅ | ✅ | ✅ no fee | ⚠️ cannot hold the mark |
| Join the DocLang group | ✅ | ⚠️ XML focus | ⚠️ | ⚠️ | ⚠️ | ❌ different scope |

**Decision.**

- RFC stages: 0 Idea, 1 Proposal, 2 Draft (spec text and tests), 3 Candidate (implementation and outside review), 4 Accepted.
- Editors decide by lazy consensus after a 14-day last call. A technical committee settles disputes by a two-thirds vote.
- Release at most two minor versions each year.
- Move to a JDF project affiliated with LF AI & Data when v1 ships, two organisations have independent Parsers and three organisations write RFCs. Transfer the trademark then.
- Open a DocLang liaison, and align retrieval permission fields with DocLang terms (WS5).

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** JDF costs above the budget; then use a W3C Community Group.

### PKG-18: Build one TypeScript core, and run it as Wasm in Go and Python

**Context.** The team codes in Go, TypeScript and Python, and the browser is the primary display surface. Thus browser size, speed and security weigh most. Zipdown names "parser differentials" as a security risk (Zipdown §20). If a Go validator and a browser viewer parse one file differently, an attacker can pass the check and still deceive the reader. Both WS8 models parse in JavaScript, in the browser or at build time.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| One TypeScript core; Wasm in Go and Python | ✅ one parser | ✅ | ✅ same diagnostics | ✅ native in browsers | ✅ team languages | ⚠️ one implementation |
| Go core; Wasm for browsers | ✅ | ✅ | ✅ | ❌ 2 to 4 MB before first render | ⚠️ | ⚠️ |
| Rust core with bindings | ✅ | ✅ | ✅ | ⚠️ Wasm download | ❌ new language | ✅ |
| Three independent cores | ❌ parser differentials | ✅ | ⚠️ drift | ✅ | ❌ triple work | ✅ |

**Decision.** Write all text semantics once in `@tavola/core`: split, detection, parse, typed tree, validation, fixes and canonical output. Use pure ES2022 with no I/O and no runtime code generation. Compile it with Javy into `tavola-core.wasm`. Go runs it on wazero and Python on wasmtime. Each host adds only files, OS integration and a native asset reader. **[Changed: Go and Python wrap one native binary, and Javy stays research with no folder (REV-05, C35); see [README §4.8.1](../../architecture/README.md#481-one-core-several-hosts).]**

| Language | Package | Purpose |
|---|---|---|
| TypeScript | `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | Parser, validator, fixes, Producer, asset section, schemas |
| TypeScript | `@tavola/view` | Browser delivery (PKG-19) |
| TypeScript | `@tavola/chart`, `@tavola/diagram`, `@tavola/exthost` | Chart profile, Mermaid host, extension host |
| TypeScript | `@tavola/export-pdf`, `@tavola/export-pptx`, `@tavola/cli`, `@tavola/lsp` | Exports, CLI, language server **[Void: user decision U2; see README §2.3.]** |
| Go | `tavola`, `assets`, `extstore`, `cmd/tavola` | Embedded core, asset reader, OCI and Sigstore store, static CLI **[Void: one Go module wraps the binary; no `assets` or `extstore` (C35); see [README §4.8.4](../../architecture/README.md#484-engineering-platform).]** |
| Python | `tavola`, `tavola-index` | Embedded core, CLI, reference indexer and MCP server (WS5) **[Void: the indexer is TypeScript, `@tavola/index` (C34); see [README §4.8.1](../../architecture/README.md#481-one-core-several-hosts).]** |

**Consequences.** Agents get the same diagnostics from npm, PyPI and Go. Exports need Node. E-PKG-5 tests the spec with an independent Parser.

**Confidence:** Medium. **Reversibility:** Easy, because the suite lets a native core replace Wasm in one host. **Evidence that would change it:** E-PKG-2 fails; then try a Node subprocess first.

### PKG-19: Deliver Tavola to browsers through one package with four entry points, valid for both WS8 models

**Context.** A new user requirement says "the format must render in browsers easily and securely". WS8 decides between an HTML converter and native render from the typed tree. Both models need the same entry points, budgets and tests. A strict CSP alone does not stop every leak channel (Report: Build pages from a typed tree).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| One package, four entry points, behaviour tests | ✅ shared invariants | ✅ | ✅ | ✅ one tag or one file | ✅ thin layers | ✅ fits both WS8 models |
| Web component only | ✅ | ✅ | ✅ | ⚠️ no offline local files | ✅ | ⚠️ |
| Static HTML only | ✅ no script | ✅ | ✅ | ❌ no deck or local view | ✅ | ⚠️ needs a build host |
| Fix the model in WS6 | ⚠️ | ✅ | ✅ | ✅ | ⚠️ | ❌ pre-empts WS8 |

**Decision.** Ship `@tavola/view` with four entry points on one ES module:

1. ES module: `render(source, element)`, with no bundler. It loads chunks only from its own base URL.
2. Web component: `<tavola-view src="report.tavola.md" view="doc">` fetches `src` from the page origin only, into a closed shadow root.
3. Standalone viewer: `tavola-viewer.html` is one file with inlined chunks. It opens local files by picker or drag and drop, under CSP `default-src 'none'`, and makes no request.
4. Static output: `tavola build` writes HTML with no script for any static host. The page MAY add the web component later.

These invariants hold in both models. Each browser entry point MUST:

- fetch nothing that the document names, except external data after reader consent (WS4);
- verify assets before display and show them as `blob:` URLs (R-PKG-006);
- work under Trusted Types and a CSP with no `unsafe-eval` and no inline script;
- run Mermaid and extensions in the WS4 sandboxes.

| **[WS8]** part | Converter model | Native model |
|---|---|---|
| Path from typed tree to page | HTML string, then a sanitiser and a Trusted Types policy | DOM nodes from the tree; no `innerHTML` |
| `tavola build` output | Converter output, written to files | Serialised DOM |
| Contents of `view.js` | Converter and sanitiser | Tree-to-DOM code |
| HTML status for WS3 | An output format | A display mode |

| Chunk | Contents | Budget (gzip) | Load rule |
|---|---|---|---|
| `view.js` | Core, views, tables, themes, asset reader | 120 KB | First render |
| `chart.js` | Chart profile, Vega-Lite and Vega | 350 KB | Chart block near the viewport |
| `diagram.js` | Mermaid in a sandboxed frame | 900 KB | Diagram block near the viewport |
| `exthost.js` | Extension host (WS4) | 40 KB | Extension block near the viewport |

Show each lazy block as its placeholder first. Load all chunks before print. First render of a 50 KB file with no charts takes 150 ms or less on a mid-range 2024 laptop. On a mid-range 2024 phone, it takes 400 ms or less.

**Consequences.** A page author shows a file with one script tag and one element. WS8 picks one **[WS8]** column; the rest stays.

**Confidence:** Medium. **Reversibility:** Easy. **Evidence that would change it:** E-PKG-8 misses the budgets, or WS8 needs a different entry point.

### PKG-20: Use one monorepo with a published suite mirror

**Context.** Spec, schemas, tests and three hosts change together in each RFC. Outside implementers want the suite alone, as JSON Schema users do (Note 06 §6).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Monorepo plus suite mirror | ✅ | ✅ | ✅ | ✅ | ✅ one change, one pull request | ✅ |
| One repository per package | ✅ | ✅ | ⚠️ version skew | ✅ | ❌ | ✅ |

**Decision.** Use the layout in the specification sketch. CI publishes `conformance/` to a read-only mirror and a versioned archive.

**Confidence:** High. **Reversibility:** Easy. **Evidence that would change it:** CI above 30 minutes for each pull request.

### PKG-21: Release v1 after five milestones with measurable exit criteria

**Context.** The report lists five experiments and five desk checks before the freeze (Report: Fifteen decisions define v1). The text format is hard to reverse and the display stack is not, so the plan tests the format first. The plan assumes five to six engineers.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| Format and suite first, then views, then extensions | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Viewer first | ⚠️ safety late | ✅ | ⚠️ | ✅ early demo | ⚠️ rework | ❌ code sets the format |

**Decision.**

| Milestone | Weeks | Content | Exit criteria |
|---|---|---|---|
| M0 Experiments, draft 0.1 | 8 | Research experiments 1 and 2; E-PKG-1 to E-PKG-4, E-PKG-6 | Name clear; WS8 model chosen; draft 0.1 fixes fences, ids, suffix, version line, assets and fallback; 150 examples |
| M1 Core and suite | 8 | Core Parser, harness, Go and Python hosts; research experiment 3 | 100% of 400 Parser cases on Node, Chromium, Go and Python; IANA template sent |
| M2 Browser viewer, validator | 10 | `@tavola/view` doc view; WS5 rules, LSP, Agent Skill; research experiment 4; E-PKG-8 | Browser tests 100% in three engines; budgets met; consent study done; spec 0.5 |
| M3 Deck, exports, extensions, search | 12 | Deck, PDF, PowerPoint, extension store, indexer; research experiment 5; E-PKG-5, E-PKG-7 | All seven classes in CI; two signed sample extensions; spec 0.9 frozen **[Void: user decision U2; see README §2.3.]** |
| M4 Release candidate | 6 | Security review, governance texts, `1.0.0-rc` | No open high-severity finding; one external implementer runs the suite |
| v1.0 | 4 | Public review | Four weeks with no high-severity spec issue |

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

- `R-PKG-001` The region starts at the last line that is exactly `<!-- tavola-assets` and ends at the next line `-->`. After it, only empty lines and one optional signature block (WS4) MAY follow.
- `R-PKG-002` Parsers MUST NOT pass the asset region to the Markdown parser.
- `R-PKG-003` Base64 MUST be canonical RFC 4648 with `=` pad characters. Its decoded length MUST equal `size`.
- `R-PKG-004` A segment MUST NOT be `.`, `..` or `.git`, end with `.`, contain `--` or start with a Windows device name. A path MUST be 255 octets or fewer.
- `R-PKG-005` Producers MUST sort entries by path and write LF. Parsers MUST accept CRLF.
- `R-PKG-006` A duplicate path, a stray line or a hash mismatch makes the section invalid. A Viewer MUST verify size and hash before it shows an asset.
- `R-PKG-007` A Viewer MUST show a failed asset as a placeholder with its alt text, and show the rest of the document.
- `R-PKG-008` A link `assets/P` resolves first to the embedded asset. In the folder form, it then resolves to the sibling file, under the WS4 local file rules.
- Proposed limits for WS4: 256 assets, 16 MiB for each asset and 64 MiB for each file.

### Complete example with assets

The example assumes the WS1, WS2 and WS4 baselines for `title`, rich blocks and alt text. Its hashes and sizes match the base64 text.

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

![Revenue trend, Q1 to Q4 2026](../../architecture/analysis/assets/revenue.png)

```acme.waterfall
title: Change in operating cost
steps:
  - {label: Q3 cost, value: 410}
  - {label: Cloud, value: -35}
  - {label: Staff, value: 22}
```

![The API gateway sends requests to two services](../../architecture/analysis/assets/gateway.svg)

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

Show assets as header lines in Git diffs:

```gitattributes
*.tavola.md diff=tavola
```

```ini
[diff "tavola"]
	textconv = tavola git-textconv
```

### Version line and WS6 front matter keys

**[Changed: one schema `$id` form, set at the M0 exit (C38); see [README §4.8.4](../../architecture/README.md#484-engineering-platform).]**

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

// @tavola/view entry point. The render path inside it is [WS8].
export function render(
  source: string | File,
  target: Element,
  options?: { view?: 'doc' | 'deck'; baseUrl?: string; extensions?: 'none' | 'installed' }
): Promise<{ diagnostics: Diagnostic[]; displayPlan: unknown }>;
```

The Go and Python hosts write one JSON request per line to standard input and read one JSON response per line:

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

**[Void: the ENG-09 layout replaces this layout, with no `export-pptx`, `core-wasm/`, Go `assets` and `extstore`, or Python `tavola-index` (C35); see [README §4.8.4](../../architecture/README.md#484-engineering-platform).]**

```text
tavola/
├── spec/                    Specification, written as Tavola files
│   ├── core.tavola.md       Syntax, typed tree, versions, fallback
│   ├── assets.tavola.md     Asset section and folder form
│   ├── extensions.tavola.md Names, pins, package, distribution
│   ├── browser.tavola.md    Browser entry points and invariants (render path from WS8)
│   ├── conformance.tavola.md
│   ├── registry/            prefixes.json, catalogue.json
│   └── iana/                Variant registration text
├── schemas/                 JSON Schemas 2020-12 (front matter, typed tree, blocks, diagnostics, manifest, policy, case)
├── conformance/
│   ├── cases/AREA/ID.json   Extracted and hand-written cases
│   ├── files/               Byte-exact inputs and assets
│   ├── browser/             Playwright tests: display plan, network log, CSP reports, budgets
│   ├── corpus/              Fifty or more real documents
│   └── results/             Published results for each implementation
├── packages/
│   ├── ts/                  core, assets, schemas, view, chart, diagram, exthost, export-pdf, export-pptx, cli, lsp, vscode   [export-pptx: void]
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
| WS1 | Front matter is YAML. Reserve keys with prefix `tavola` or `x-`, and dotted keys. Fence names accept `prefix.name`. The typed tree has a JSON schema with positions. mdformat without its plugin broke front matter in my test. |
| WS2 | Core blocks have no prefix. The contract WIT world is versioned, and the block schema travels in `tavola-schema`. WS2 MAY link `text/csv` assets. WS2 defines the level 2 placeholder. |
| WS3 | PDF and PowerPoint exports embed verified assets. Views show the level 1 banner, the required-extension banner and the export confirmation. HTML status follows WS8. **[Void: user decision U2; see README §2.3.]** |
| WS4 | Confirm the media allowlist, verify-before-show, the size limits and the folder-form file rules. The signature block follows the asset section. The installer rejects components with imports. The policy file is a joint schema. |
| WS5 | PKG rule codes use the WS5 scheme. Indexers skip the asset section. The Agent Skill tells agents to stop at `<!-- tavola-assets`. The anchor syntax fills the IANA fragment field. The reference indexer is Python. **[Void: the indexer is TypeScript, `@tavola/index` (C34); see [README §4.8.1](../../architecture/README.md#481-one-core-several-hosts).]** |
| WS8 | Choose the model by the end of M0. WS6 gives the entry points, invariants, budgets, Browser Viewer tests and the `render` signature. WS8 fills the **[WS8]** rows of PKG-19. |
| Baseline | Kept: one file with hashed assets, `variant=tavola`, glTF-style versions. Changed: `.tavola.md`; no `minVersion`; no ZIP form; a Zipdown-compatible profile, not its container. |

## v1 and later

| In v1 | Later |
|---|---|
| Single file and folder form | ZIP form, only on measured need |
| Asset section with nine media types | PDF and font assets, after WS4 review |
| `tavola: MAJOR.MINOR`, three fallback levels | Per-block must-understand markers |
| `.tavola.md`, `variant=tavola`, OS declarations | Linguist entry, Quick Look preview |
| Extension names, pins, OCI, Sigstore, policy | Ratified `tavola.*` extensions, private catalogue mirrors |
| Seven conformance classes, results page | Interop dashboard for external implementations |
| TypeScript core with Wasm in Go and Python | Native Parsers that pass 100% may replace Wasm in a host |

## Risks and validation experiments

PKG-21 schedules the five research experiments: syntax and charts in M0, browser leak in M1, consent in M2 and retrieval in M3.

| ID | Risk | Method | Success criterion | Effort |
|---|---|---|---|---|
| E-PKG-1 | Hosted tools show the payload | Upload the test files to GitHub, GitLab, Obsidian and VS Code | Asset comment invisible in all four | 1 day |
| E-PKG-2 | Core too slow in QuickJS | Parse and validate 50 corpus files in Go on wazero and Python on wasmtime | 95th percentile 250 ms or less; output equals Node | 3 days |
| E-PKG-3 | OS types of multi-dot names | Read the `UTType` of `a.tavola.md` on macOS 27; check Windows 11 | PKG-05 updated | 1 day |
| E-PKG-4 | Editors damage files | Save the example in VS Code, Obsidian, GitHub, Prettier and mdformat | Asset section and version line unchanged | 2 days |
| E-PKG-5 | Spec unclear with one implementation | A new engineer writes a Python Parser from the spec text | 95% of Parser cases pass | 4 weeks |
| E-PKG-6 | Name "Tavola" not free | Clearance search in Australia, the US and the EU | No blocking mark | 2 weeks |
| E-PKG-7 | Install path attacks | Fuzz the installer with bad components and OCI manifests | No write outside the store, no accepted import | 1 week |
| E-PKG-8 | Browser budgets miss | Build the chunks for the WS8 model; measure size and first render in three engines | All PKG-19 budgets met | 1 week |

I ran the PKG-01 layout test. Its scripts and outputs are in `/tmp/claude-0/s/101418833155/scratchpad/ws6/`.

## Open questions

1. Which domain and GitHub organisation will the steward use? The UTI, `$id` values and package names depend on it. **[Changed: user decision U10 and C38; see [README §4.8.4](../../architecture/README.md#484-engineering-platform).]**
2. Does the JDF series agreement offer OWFa 1.0 today? The only source is a 2024 secondary deck.
3. Will WS4 let the folder form read sibling files outside a workspace that the user opened?
4. Which WS8 model wins? The answer fills the **[WS8]** rows of PKG-19 and sets the HTML status for WS3.
