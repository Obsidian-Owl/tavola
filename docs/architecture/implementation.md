# Implementation and conformance

> **Summary**
> - **What:** the one core, the runtimes and packages, the install path, the conformance classes and the governance of the specification.
> - **Who:** implementers of Tavola tools, maintainers, and outside teams that want to claim conformance.
> - **Decision:** one TypeScript core, `@tavola/core`, does all text work. Node runs it directly, and Go and Python wrap one native `tavola` binary. Seven conformance classes govern every implementation, and a claim needs 100% of the required tests.

**Status:** current. **Read next:** [engineering](engineering.md), [conformance cases](../spec/conformance.md), [browser](browser.md).

## 1. Overview

```mermaid
flowchart TB
  SUITE["Conformance suite: JSON cases and the example file"]
  CORE["@tavola/core: TypeScript, ES2022, no I/O"]
  CORE --> VIEW["@tavola/view: the renderer and its bundle chunks"]
  CORE --> NODE["Node: CLI, LSP, PDF export, indexer, MCP server"]
  NODE --> BIN["tavola binary: Node single executable application"]
  BIN --> GO["Go package: JSON lines over standard I/O"]
  BIN --> PY["Python package: JSON lines over standard I/O"]
  SUITE -.-> VIEW
  SUITE -.-> NODE
  SUITE -.-> BIN
  SUITE -.-> GO
  SUITE -.-> PY
```

## 2. One core

All text semantics live once, in `@tavola/core`. One parser removes the parser differentials that let an attacker pass a check and still deceive the reader.

| Rule | Detail |
|---|---|
| Scope | The core is `@tavola/core` and nothing else. It splits the file, parses it, builds the Tavola tree, validates, fixes, makes the agent view and writes canonical output. |
| No I/O | The core is pure ES2022. It MUST NOT do I/O, and it MUST NOT generate code at run time. A lint rule enforces this ([engineering](engineering.md)). |
| Fetches | The renderer fetches declared data, never the core ([data policy](data-policy.md)). |
| Trusted viewer code | The core, plus the renderer's DOM builder, policy gate and fetcher ([security](security.md)) |
| Parser interface | The parser sits behind `parse(bytes): Tree`. A faster parser MAY replace micromark if it passes 100% of the Parser cases. |
| Renderer interface | `render(element, source, options)`, with the `isolation` and `idMode` options ([browser](browser.md)) |
| Hashes | SHA-256 comes from Web Crypto, `crypto.subtle.digest`, in every runtime. |

## 3. Runtimes and packages

### 3.1 Packages

v1 ships the packages below. All of them share one version number ([engineering](engineering.md)). The [pins](pins.md) give the runtime versions.

| Package | Runtime | Purpose |
|---|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | Browser, Node | Parser, validator, fixes, producer, asset section, JSON Schemas |
| `@tavola/view` | Browser | The renderer, its bundle chunks, `tavola-viewer.html` and `tavola-csp.json` |
| `@tavola/chart`, `@tavola/diagram`, `@tavola/exthost` | Browser | Chart compiler, Mermaid host and scene converter, extension host |
| `@tavola/export-pdf`, `@tavola/cli`, `@tavola/lsp`, `@tavola/index` | Node | PDF export, CLI and binary input, language server, reference indexer and MCP server |
| `@tavola/vscode` | VS Code | A thin LSP client. It ships in M2 only if the agent tools lead accepts the scope. |
| Go module `github.com/Obsidian-Owl/tavola/go` | Go | A wrapper over the binary, with no runtime dependencies |
| Python package `tavola` | Python | A wrapper over the binary, with no runtime dependencies |

The Go and Python packages ship in v1 as wrappers (M1). A Go or Python core on WebAssembly (Javy) is a research item, not a v1 package. The parse step took 1,916 ms in QuickJS and 124 ms in V8.

### 3.2 The binary

The native binary, `tavola`, is a Node single executable application. It holds the CLI, the LSP server, the indexer, the MCP server and the PDF export. It holds no native addon.

| Item | Rule |
|---|---|
| Build | `node --build-sea`, for the six targets in the [pins](pins.md) |
| Protocol | `tavola serve --stdio` reads one JSON request on each line and writes one JSON response on each line. |
| Request | `{"id": 7, "op": "parse", "input": {"text": "…", "fileName": "a.tavola.md"}}`. The operations are `parse`, `validate` and `fix`. |
| Response | `{"id": 7, "ok": true, "result": {…}}`, with the same `id` |
| Process | A wrapper keeps one binary process open. A bad request line gives an error response, and the process stays alive. |
| Version check | A wrapper requires the same `MAJOR.MINOR` from `tavola version --json` as its own version. |

### 3.3 Install

| User | Install | Binary | Integrity |
|---|---|---|---|
| Node | `npm install @tavola/cli`, or a library package such as `@tavola/core` | None. Node runs the packages. | npm provenance; check with `npm audit signatures` |
| Python | `pip install tavola` | Inside the wheel for the platform, at `tavola/_bin/tavola` | PyPI attestations. The project publishes no source distribution, because it has no use without the binary. |
| Go | Add the module, then run `go run github.com/Obsidian-Owl/tavola/go/cmd/tavola-install@vX.Y.Z`. | `tavola-install` downloads the release asset. `tavola.Open()` looks for `TAVOLA_BIN`, then `tavola` on `PATH`. | `tavola-install` checks the SHA-256 that the module source holds. `sum.golang.org` logs that source. |
| Any | Download `tavola-X.Y.Z-<target>.tar.gz` or `.zip` from the GitHub release. | The release asset | `SHA256SUMS`, then `gh attestation verify` |

The [pins](pins.md) give the lowest supported Node, Go and Python versions. The browser renderer has its own install paths ([browser](browser.md)).

## 4. Conformance

### 4.1 Classes

| Class | What it does | Required tests |
|---|---|---|
| Parser | Bytes to version, Tavola tree and verified assets | Parser |
| Producer | Canonical save, pins, preservation of unknown content | Parser, Producer |
| Validator | Diagnostics and fixes | Parser, Validator |
| Viewer | Doc and deck views with fallback and safety rules | Parser, Viewer |
| Browser Viewer | A Viewer in three browser engines, in one of three profiles | Parser, Viewer, Browser, leak matrix |
| Exporter | Tagged PDF | Parser, Exporter |
| Indexer | Search chunks, index text, anchors and the agent view | Parser, Indexer |

| Rule | Detail |
|---|---|
| Claim | A conformance claim MUST pass 100% of the required tests of its class, on the public results page. |
| Browser engines | A Browser Viewer runs in Chromium, Firefox and WebKit, in the current and previous major versions of each browser. |
| Browser Viewer profiles | Embedded, standalone and pre-render: one for each browser mode ([browser](browser.md)). In v1 the pre-render Browser Viewer profile tests the `static` pre-render profile only. |
| Extension host | A Viewer or Exporter claim states whether it includes the extension host. |
| Exporter | The Exporter class covers tagged PDF only. |
| Indexer | The Indexer class tests the search chunks and the agent view ([search and citations](search-and-citations.md)). |
| Browser tests | They check observable output only: the display plan, the accessibility tree, the network log and CSP reports. |
| Browser failures | A browser test fails on any request outside the base URL, any CSP or Trusted Types violation, or a bundle chunk above its budget. |
| Static output | A pre-rendered page MUST contain no script. |
| Example file | [The example file](examples/quarterly-review.tavola.md) is a must-pass case for every class. It MUST validate with no error and no warning. CI runs it on each change to the architecture, the register or a schema. |

### 4.2 Cases and the suite

The specification holds executable examples. A tool extracts each example into a JSON case. Hand-written cases add exact bytes, assets and attacks. The [conformance case format](../spec/conformance.md) gives the example form, the case form and a pre-render Browser Viewer profile case.

| Rule | Detail |
|---|---|
| Case content | Input bytes, the expected Tavola tree and the expected diagnostics |
| Tree match | Trees match as subsets. |
| Diagnostic match | Diagnostics match on rule id, severity and start position. |
| Adapters | Each implementation supplies an adapter that speaks JSON lines on standard I/O. Five adapters run the suite: Node, binary, Go, Python and browser. |
| Results | The harness publishes the results of each implementation and version as one table. |

The suite runs in CI at four points ([engineering](engineering.md)):

| Run | Pull request | Merge queue | Night | Release |
|---|---|---|---|---|
| Node adapter (in process) | All cases | All cases | All cases | All cases |
| Binary adapter | All cases, `linux-x64` | All cases, `linux-x64` | Six targets | Six targets |
| Go and Python adapters | Parser cases | All cases | All cases | All cases |
| Browser adapter | Chromium | Chromium, Firefox, WebKit | Plus Safari | Three engines |
| Example file | Yes | Yes | Yes | Yes |
| Corpus | When `packages/core` changes | Yes | Yes | Yes |
| Requirement coverage | Yes | Yes | No | Yes |

### 4.3 Language policy

| Rule | Detail |
|---|---|
| Keywords | Normative text uses the BCP 14 keywords, in capitals only. |
| Requirement ids | Each normative requirement has an id of the form `R-<AREA>-<NNN>`, for example `R-PKG-012`. |
| Coverage | CI fails when a requirement has no case. |
| Style | The specification uses ASD-STE100 ([documentation standard](../STANDARD.md)). |

### 4.4 Published addresses

| Item | Where | Rule |
|---|---|---|
| Conformance suite | Release asset `tavola-conformance-1.0.N.tar.gz`; read-only mirror `Obsidian-Owl/tavola-conformance` | `N` counts suite revisions for format 1.0. CC0. |
| Schemas | `https://<domain>/schemas/1.0/<name>.schema.json`, on GitHub Pages | The specification editor sets the domain at the M0 exit. Until then, drafts use `https://obsidian-owl.github.io/tavola/schemas/1.0/`. A published file never changes. |
| Rule pages | `https://obsidian-owl.github.io/tavola/rules/<rule-id>` until the domain decision | One page for each rule id ([validator](validator.md)) |
| Agent Skill | Release asset `tavola-skill-X.Y.Z.zip`, with provenance | The release fails if the skill core passes its token budget ([pins](pins.md)). |
| Results page | `https://obsidian-owl.github.io/tavola/conformance/` until the domain decision | One row for each implementation and version |

## 5. Governance

### 5.1 Change process

The specification moves by staged RFCs. The [pins](pins.md) give the number of minor format versions each year.

| Stage | Name | What the RFC holds |
|---|---|---|
| 0 | Idea | The idea |
| 1 | Proposal | The proposal |
| 2 | Draft | Specification text and tests |
| 3 | Candidate | An implementation and an outside review |
| 4 | Accepted | The final text |

- The editors decide by lazy consensus after a 14-day last call. A technical committee settles disputes by a two-thirds vote.
- The project rejects a change whose only reason is an export target.
- After v1, the project moves to a Joint Development Foundation project. The move does not gate v1. It needs two organisations with independent Parsers and three organisations that write RFCs.

### 5.2 Licences and name

| Item | Licence or rule |
|---|---|
| Specification text | CC BY 4.0. Contributors sign the OWF CLA 1.0. |
| Code | Apache-2.0, with DCO sign-off |
| Schemas, cases and corpus | CC0 1.0 |
| Patents | An OWFa 1.0 commitment for each final version |
| Name | Register "Tavola" as a trademark after a clearance search in M0. "Tavola-compatible" needs 100% results in the claimed class. |

### 5.3 Roles

Five roles own the work. Each top-level folder of the repository has one owner role ([engineering](engineering.md)).

| Role | Owns |
|---|---|
| Specification editor | Specification text, schemas, the example file, RFCs, governance texts, the docs |
| Core lead | `@tavola/core`, assets, schemas code, CLI, the binary, the Go and Python wrappers, the conformance harness |
| Renderer lead | `@tavola/view`, chart, diagram, extension host, PDF export, the publish action, browser tests |
| Security lead | Workflows, the trusted base, the security response process. The security lead meets the 7-day advisory rule. |
| Agent tools lead | LSP, indexer, MCP server, the VS Code client, the Agent Skill, the corpus |

## 6. Decisions

| Id | Decision |
|---|---|
| [PKG-14](decision-register.md) | Write executable specification examples, and extract them into a JSON suite. |
| [PKG-15](decision-register.md) | Define seven conformance classes and a normative language policy. The example file is a must-pass case. |
| [PKG-16](decision-register.md) | Use CC BY 4.0, Apache-2.0, CC0, OWFa 1.0 and a published trademark policy. |
| [PKG-17](decision-register.md) | Decide by staged RFCs. Move to a JDF project after v1. |
| [PKG-18](decision-register.md) | Build one TypeScript core. Go and Python wrap one native binary. |
| [PKG-20](decision-register.md) | Use one monorepo with a published suite mirror. |
| [BRW-03](decision-register.md) | Keep the TypeScript core in the browser, behind a parser interface. |
| [BRW-08](decision-register.md) | Define three Browser Viewer profiles, and test each in three browser engines. |
| [ENG-04](decision-register.md) | Build the binary as a Node single executable application for six targets. |
| [ENG-07](decision-register.md) | Give the Go and Python wrappers zero runtime dependencies. |
| [ENG-13](decision-register.md) | Run the conformance suite through five adapters. |
| [ENG-19](decision-register.md) | Publish the suite, the schemas and the Agent Skill at stable addresses. |
| [PPT-05](decision-register.md) | No format feature exists only to serve an export target. |

## 7. Why this design

- **One core.** Each file has one meaning in every runtime, so a check and a display cannot disagree.
- **One binary for Go and Python.** V8 parses about 15 times faster than QuickJS on WebAssembly. One binary also gives one output in every runtime.
- **Classes, not one claim.** A partial product, such as a validator, can claim conformance for what it does.
- **Observable browser tests.** Tests that check the display plan and the network log hold for every browser mode.

## 8. Read next

- [Engineering](engineering.md): repository, tests, CI and releases.
- [Conformance case format](../spec/conformance.md).
- [Roadmap](roadmap.md): when each class enters CI.
