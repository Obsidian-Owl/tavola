# Pins, budgets and limits

> **Summary**
> - **What:** the one home of versions, tools, budgets, limits, view and theme sizes, coverage targets and release rules for Tavola v1.
> - **Who:** implementers, release managers, the security lead and reviewers.
> - **Decision:** each value is here only. Other files name the value and link this file. Change a value here first, with its decision or conflict id.

**Status:** current. **Read next:** [engineering](engineering.md), [roadmap](roadmap.md#2-exit-criteria-and-platform-gates), [security](security.md), [glossary](../glossary.md).

## 1. What this file holds

| Section | Holds | Owner role |
|---|---|---|
| 3, 11 | Standards; v1 quality targets | Specification editor |
| 4, 6, 7, 9, 12 | Runtimes; libraries; tools; time budgets; coverage targets | Core lead |
| 5, 8, 14, 15 | Drawing engines; bundle chunk budgets; deck budgets; view and theme sizes | Renderer lead |
| 10, 13 | Resource limits; release rules | Security lead |

Byte budgets and measured sizes use KiB and MiB ([glossary](../glossary.md#5-abbreviations-and-units)). C64 gives the reason.

## 2. Rules for pin values

- Each release MUST pin every dependency, tool and action to an exact version (ENG-05).
- "Build version" is the version that CI and the release build use. "Supported" is the range that users MAY run.
- A value in this file changes only with a decision id or a conflict id in its "Id" column.
- A topic file MUST NOT copy a value from this file. It names the value and links the section of this file.
- Each library and tool has one row here, with its version and its purpose. This row defines it. The [glossary](../glossary.md#2-terms) holds concepts only.

## 3. Standards

| Standard | Version or form | Id |
|---|---|---|
| CommonMark | 0.31.2 | SYN-01 |
| GitHub Markdown extensions | Four GFM extensions, GitHub footnotes, five GitHub alerts | SYN-01, U8 |
| YAML | 1.2.2, as the Tavola YAML subset | SYN-05 |
| JSON Schema | 2020-12 | SYN-07, CMP-01 |
| Design tokens | DTCG 2025.10, Resolver format | VIE-10 |
| WebAssembly | 2.0 core module, zero imports | CMP-14, C33 |
| Extension interface | WIT world `tavola:extension@1.0.0`, `block-renderer` | CMP-14 |
| Scene format | Tavola scene 1.0 | CMP-15 |
| ECMAScript output | ES2022, no polyfills | ENG-01 |
| Language server protocol | LSP 3.17 | AGT-02 |
| Static analysis output | SARIF 2.1.0 | AGT-02 |
| Signature scheme | Ed25519 over DSSE PAE | SEC-14 |
| Reserved signature label | C2PA 2.4, Annex A.9 shape | SEC-14 |
| CSV | RFC 4180 | CMP-07 |
| Accessibility | WCAG 2.2, the success criteria of conformance level AA | VIE-14, CMP-17 |
| Unicode | Unicode 18.0.0: the character data of the hidden-character tables | SEC-16 |
| Confusable characters | UTS #39 of Unicode 18.0.0, "Moderately Restrictive" profile | SEC-05 |
| Field types | Frictionless v2, nine types | CMP-07 |
| Citation object | W3C Web Annotation `SpecificResource` | AGT-11 |
| Quote fragment | WICG text directive | AGT-10 |
| Heading slugs | GitHub's, by [heading slugs](../spec/fragment.md#heading-slugs) | SYN-06, U72 |
| Format version | `MAJOR.MINOR`; v1 files carry `tavola: "1.0"` | PKG-06, PKG-07 |
| Package version | SemVer 2.0.0 | ENG-16 |
| Normative keywords | BCP 14 | PKG-15 |
| Language tags | BCP 47 | SYN-07 |
| Build provenance | SLSA v1.0 | ENG-18 |
| SBOM | SPDX 2.3 JSON and CycloneDX 1.6 JSON | ENG-18 |
| Vulnerability score | CVSS 4.0 | ENG-16 |
| Licences | [Implementation §5.2](implementation.md#52-licences-and-name) is the one home of the licences | PKG-16 |

## 4. Runtimes

| Runtime | Build version | Supported | Id |
|---|---|---|---|
| Node.js, all Node runtimes | 26.15.0 | `^24.11.0 \|\| >=26.0.0` in each npm `engines` field | ENG-01, C37 |
| Node.js for the Agent Skill script | Not applicable | Node.js 24 or later | AGT-08, C37 |
| Node.js in the native binary | 26.15.0, embedded | Not applicable | ENG-04 |
| TypeScript | 7.0.2 | Declarations work with TypeScript 5.9 or later. A smoke project checks TypeScript 6.0.3. | ENG-01 |
| Go | 1.27.5 (`toolchain go1.27.5`) | `go 1.26` or later in `go.mod` | ENG-01, ENG-07 |
| Python | 3.15.3 | 3.11 or later (`requires-python = ">=3.11"`) | ENG-01 |
| Browsers | Not applicable | Current and previous major of Chromium browsers, Firefox and Safari (WebKit) | ENG-01, BRW-08 |
| Native binary targets | `linux-x64`, `linux-arm64` (glibc 2.28 or later), `darwin-arm64`, `darwin-x64`, `win32-x64`, `win32-arm64` | musl builds in 1.x | ENG-04 |

Tavola supports each runtime line until its end of life. The binary moves to a new Node.js LTS line within 3 months after that line becomes Active LTS (ENG-01).

## 5. Drawing engines

| Drawing engine | Reference version | Purpose | Bundle chunk | Id |
|---|---|---|---|---|
| Mermaid | 12.4.1, `layout: "elk"`, its own ELK layout (U48); [subset](../spec/mermaid-subset.md#1-accepted-constructs) | Lays out and draws `mermaid` diagrams | `diagram.js` | C06, CMP-12, SEC-12 |
| Vega | 6.4.2 | Draws a compiled chart as a scene | `chart.js` | C06, SEC-13 |
| Vega-Lite | 6.5.0, locked Vega-Lite 6 profile | Chart grammar that a `chart` block compiles to | `chart.js` | C06, CMP-04 |
| vega-interpreter | 2.3.2 (no `'unsafe-eval'`) | Runs Vega expressions with no `eval` | `chart.js` | C06 |

- The specification names the reference versions. Each renderer release MUST pin the exact version of each drawing engine in `tavola-release.json` (C06).
- Conformance for drawing engine output is structural, not pixel exact (C06).
- A new Mermaid major version needs a Tavola minor version and a diagram suite that passes (C06).

## 6. Libraries

| Package | Library | Version | Purpose | Id |
|---|---|---|---|---|
| `@tavola/core` | `micromark` | 4.0.3 | CommonMark parser | ENG-02 |
| `@tavola/view` | `@fontsource-variable/` fonts | 5.3.2; `jetbrains-mono` 5.3.1 | Fonts | U80 |
| `@tavola/core` | `micromark-extension-gfm` | 3.0.0 | GFM syntax for micromark | ENG-02 |
| `@tavola/core` | `micromark-util-edit-map` (patched) | 1.0.0 | Event edits | U77 |
| `@tavola/core` | `decode-named-character-reference` | 1.3.0 | Decodes named character references. | ENG-02, U50 |
| `@tavola/core` | `micromark-util-decode-string` | 2.0.1 | Decodes escapes and references in strings. | ENG-02, U50 |
| `@tavola/core` | `micromark-util-decode-numeric-character-reference` | 2.0.2 | Decodes numeric character references. | ENG-02, U50 |
| `@tavola/core` | `micromark-util-normalize-identifier` | 2.0.1 | Normalises link and footnote labels. | ENG-02, U50 |
| `@tavola/core` | `@tavola/schemas` | Same release | Schema checks and the type keywords of block bodies. It has no runtime dependency. | U55 |
| `@tavola/schemas` (build time only) | ajv, with standalone code output | 8.20.0 | Compiles JSON Schema validators at build time. The build inlines its runtime helpers, which this pin covers. | ENG-02 |
| `@tavola/lsp` | `vscode-languageserver`, `vscode-languageserver-textdocument` | 11.0.2, 1.0.16 | Language server framework and its text document library | ENG-03 |
| `@tavola/index` | `@modelcontextprotocol/server` | 2.5.0 | MCP server framework | ENG-03 |
| `@tavola/index` | `node:sqlite` with FTS5 (SQLite 3.54.1 in Node.js 26) | In Node.js | Full-text search store | ENG-03, C36 |
| `@tavola/index` | sqlite-vec, only above 100,000 search chunks | 0.1.9 | SQLite extension for vector search | C36 |
| `@tavola/export-pdf` | `puppeteer-core` | 26.1.0 | Controls headless Chrome for the PDF export | ENG-03 |
| `@tavola/index` | `onnxruntime-web` | 1.31.1 | Runs the default embedding model | AGT-13, U56 |
| `@tavola/index` | `granite-embedding-small-english-r2` from IBM, as the int8 ONNX files `onnx/model_quantized.onnx`, `onnx/model_quantized.onnx_data` and `tokenizer.json` of the Hugging Face repository `onnx-community/granite-embedding-small-english-r2-ONNX` | Commit `1dc7835ba0cb9c76a3618d0bf0c427c97671b3c8`. SHA-256 in the same order: `a3fad524afc3f060216a8ddbb1ac89c9b6498fba8995b5718bde879076a2e9ba`, `1f4cf47e4adec7f7ae09db03d071ba8667e07f9a4203142c7efa8d37fe453597`, `feeb83348dcb033bc6b9d2e1f7906ca9eb2d122845000c9416d894d7c2927149`. The build checks each hash. | The default embedding model: Apache-2.0, 384 dimensions, 8,192 tokens, English. The Hugging Face ONNX community converted it. | AGT-13, U56 |
| Reference only, not a dependency | `github-slugger` | 2.0.0 | Not the reference: it drops `Join_Control` ([SL-59 research](../../features/024-heading-ids/research.md#2-the-kept-characters)) | SYN-06, U72 |

`@tavola/core` has no other third-party runtime dependency. The five `micromark-util` and decode helpers above, which micromark already uses, and the first-party `@tavola/schemas` and `@tavola/assets` add no package to its tree (U65). The Go and Python wrappers have none (ENG-02, ENG-07).

## 7. Tools

### 7.1 Pinned tools

| Area | Tool | Version | Purpose | Id |
|---|---|---|---|---|
| PDF and pre-render | Chrome for Testing `chrome-headless-shell` | In `tavola-release.json`, with its SHA-256 | Headless browser that prints the PDF and writes the pre-render | ENG-03 |
| Tool pins and tasks | mise | 2026.12.6 (Linux SHA-256: x64 `073b574ef96a105ce36b0a7cfd714f5f2030b4da6639a5189e08cf95d32377a8`, arm64 `b9feb492d97f0005cb26c6f3be4a7f217cd14937be6d3eae1214254e1cf2a8b6`) | Pins tool versions and runs tasks from `mise.toml` | ENG-08, U42 |
| Tool pins and tasks | `mise-action` | Commit SHA (§13) | Runs the `mise.toml` tasks in CI | ENG-08 |
| Workspaces | pnpm | 12.29.0 | JavaScript package manager with workspaces | ENG-06 |
| Types | `tsc` | 7.0.2 | TypeScript type checker and compiler | ENG-06 |
| Bundles | esbuild | 0.28.2 | JavaScript bundler | ENG-06 |
| Code generators | json-schema-to-typescript | 16.0.0 | Makes the `Diagnostic` type of `@tavola/schemas` from its schema at build time | U44 |
| Differential tests | `mdast-util-from-markdown` and `mdast-util-gfm` | 2.1.0 and 3.1.0 | The reference tree for the tree test of `@tavola/core` | U50 |
| Differential tests | `commonmark-spec` | 0.31.2 | Examples of the pinned CommonMark specification | U50 |
| Lint | oxlint | 1.96.0 | JavaScript and TypeScript linter | ENG-06 |
| Lint | oxlint-tsgolint | 7.0.2009 | Type-aware rules for oxlint | ENG-06 |
| Lint | `eslint-plugin-no-unsanitized` | 4.1.5 | Bans unsafe writes to DOM HTML sinks | ENG-06 |
| Lint | `eslint-plugin-regexp` | 3.3.3 | Finds quadratic regexes | ENG-06 |
| Format | Biome | 2.6.10, formatter only | Code formatter | ENG-06 |
| Package checks | publint | 0.3.25 | Checks the files and exports of each npm package | ENG-06 |
| Package checks | `@arethetypeswrong/cli` | 0.18.5 | Checks the TypeScript types of each package export | ENG-06 |
| Package checks | knip | 6.52.0 | Finds unused files, exports and dependencies | ENG-06 |
| Name checks | `oxc-parser` | 0.161.0 | Parses TypeScript for `factory:names` and regex lint tests | U37, SEC-17 |
| Package checks | reuse | 6.3.0 | Checks the REUSE 3.3 licence data of each file | ENG-06 |
| Changelog | Changesets (`@changesets/cli`) | 3.2.0 | Records package changes and writes the changelog | ENG-16 |
| Unit tests | Vitest | 5.1.2 | TypeScript unit test runner | ENG-10 |
| Unit tests | Vite | 8.4.4 | Vitest peer dependency | ENG-10 |
| Unit tests | `go test` | Go toolchain (§4) | Go unit tests and fuzz tests | ENG-10, ENG-11 |
| Unit tests | pytest, pytest-cov, coverage | 9.2.0, 7.1.0, 7.18.0 | Python test runner, its coverage plugin and coverage tool | ENG-10 |
| Browser tests | Playwright Test | 1.66.0 | Browser tests in Chromium, Firefox and WebKit | ENG-10 |
| Browser tests | `@axe-core/playwright` | 4.14.1 | Runs axe-core accessibility checks in Playwright | ENG-12 |
| Browser tests | Container `mcr.microsoft.com/playwright:v1.66.0-noble` | By digest | Fixed browser test image for visual tests | ENG-12 |
| Property tests | fast-check, Hypothesis | 4.11.0, 6.173.2 | Property tests for TypeScript and for Python | ENG-11 |
| Fuzz | Jazzer.js | 4.0.0 | Fuzz tests for JavaScript | ENG-11 |
| Differential parser test | commonmark.js | 0.31.2 | CommonMark reference parser in JavaScript | ENG-11 |
| Differential YAML test | `yaml` | 2.9.1 | JavaScript YAML parser, a reference for fuzz target F3 | ENG-11 |
| Mutation | Stryker, Vitest runner | 10.2.0 | Mutation tests | ENG-10 |
| Benchmarks | tinybench | 6.2.5 | JavaScript micro-benchmarks | ENG-10 |
| Benchmarks | Go `testing.B` | Go toolchain (§4) | Go benchmarks | ENG-10 |
| Go | `gofmt` | Go toolchain (§4) | Go code formatter | ENG-07 |
| Go | golangci-lint | 2.16.0 | Runs the Go linters govet, staticcheck, errcheck, gosec, revive | ENG-07 |
| Go | govulncheck | `golang.org/x/vuln` 1.11.0 | Reports known vulnerabilities that Go code calls | ENG-07 |
| Python | uv | 0.13.14 | Python package and environment manager | ENG-07 |
| Python | hatchling | 1.33.0 | Python wheel build backend | ENG-07 |
| Python | ruff | 0.17.7 | Python linter and formatter | ENG-07 |
| Python | mypy | 2.4.1 | Python type checker | ENG-07 |
| Python | pip-audit | 2.10.1 | Checks Python dependencies for known vulnerabilities | ENG-07 |
| Workflow checks | actionlint | 1.7.12 | Checks GitHub Actions workflow files | ENG-15 |
| Workflow checks | zizmor | 1.33.1 | Finds security faults in GitHub Actions workflows | ENG-15 |
| Workflow checks | `step-security/harden-runner` | Commit SHA (§13) | Watches and limits the network of a CI job. Major version 2. | ENG-15 |
| Factory | Spec Kit `specify-cli` | 1.5.0, Git tag | Spec-driven commands | ENG-22 |
| Factory | `@finos/calm-cli` | 1.74.4 | Validates the CALM model | ENG-24 |
| Factory | Claude Code CLI `@anthropic-ai/claude-code` | 2.1.337 | Runs the review panel with read-only tools. `tools/review-runner/pnpm-lock.yaml` holds the hash. | ENG-25 |
| Supply chain | Syft | 1.57.2 | Writes SBOMs | ENG-18 |
| Supply chain | `actions/attest-build-provenance` | Commit SHA (§13) | Signs SLSA provenance attestations. Major version 4. | ENG-18 |
| Supply chain | `actions/dependency-review-action` | Commit SHA (§13) | Blocks a pull request that adds a vulnerable or banned dependency | ENG-14 |
| Supply chain | `actions/attest-sbom` | Commit SHA (§13) | Signs SBOM attestations | ENG-18 |
| Supply chain | OSV-Scanner | 2.7.1 | Checks dependencies against the OSV database | ENG-18 |
| Supply chain | OpenSSF Scorecard | 2.6.0 | Scores the security practice of the repository | ENG-18 |
| Supply chain | CodeQL | Query suite `security-extended` | GitHub code scanner | ENG-18 |

### 7.2 Other named tools and services

The docs name these tools and services. A Tavola release pins none of them. `tools/doccheck` pins only its own Mermaid version.

| Tool or service | Version | Purpose |
|---|---|---|
| Renovate | None | Opens pull requests that update dependencies |
| Dependabot | None | GitHub alerts for vulnerable dependencies |
| Sigstore | None | Signs artefacts with short-lived keys |
| GitHub CLI `gh attestation verify` | None | Checks the attestations of a downloaded release asset |
| GitHub Pages | None | Static site service for the schemas |
| SignPath Foundation, Azure Artifact Signing | None | Windows code-signing services |
| notarytool | None | Apple notarisation command |
| SmartScreen | None | Windows check of downloaded files |
| c2patool | None | C2PA command-line tool that reads manifests |
| GitHub App | None | Gives a workflow a short-lived token that opens pull requests |
| Go checksum database `sum.golang.org` | None | Public log of the checksum of each Go module version |
| OpenSSF Best Practices badge | None | Self-assessment of open source security practice |
| unified | None | JavaScript project of syntax tree tools. It defines mdast. |
| dagre | None | Mermaid graph layout that EXP-08 compared with ELK. Tavola does not use it (U48). |
| linkedom | None | DOM tree that EXP-08 used as the DOM shim in a Worker. Tavola does not ship it (O41). |
| ELK (Eclipse Layout Kernel) | None | Mermaid graph layout that the locked Mermaid configuration selects, inside the Mermaid bundle |
| vega-embed | None | Vega helper library for web pages. Tavola does not use it. |
| QuickJS, V8 | None | JavaScript runtimes. QuickJS is an embeddable interpreter. V8 runs Chromium and Node.js, and runs extension Wasm in the native binary. |
| Javy | None | Runs JavaScript in Wasm through QuickJS. Research only. |
| mdast-util-gfm | None | Defines the mdast nodes of the GFM extensions, which the Tavola tree follows |
| diff-match-patch | None | Text diff library. Its Bitap fuzzy match defines the `changed` re-anchor outcome. |
| veraPDF | None | PDF/A and PDF/UA checker |
| Nu validator | None | W3C HTML checker |
| NVDA, VoiceOver, TalkBack | None | Screen readers on Windows, Apple systems and Android, for the manual test layer |
| GitHub, GitLab, VS Code, Obsidian | None | Editors and sites in which EXP-02 tests the Markdown display |
| Prettier, mdformat | None | Markdown formatters. EXP-02 checks that a save keeps id comments and the asset section. |
| Open VSX | None | Open registry of VS Code extensions |
| VS Code Marketplace | None | Microsoft registry of VS Code extensions |
| Linguist, Shiki, Prism, highlight.js | None | Code highlighters that read the fence info string |
| qmd | None | Search tool for local Markdown files, with an MCP server |
| Turborepo | None | Monorepo build cache |
| ruamel.yaml, goccy/go-yaml, PyYAML | None | Python and Go YAML parsers, references for fuzz target F3 |
| js-yaml, go-yaml | None | Generic YAML tools that EXP-18 tests |
| Google Antigravity | None | Agent harness, with a workspace hook, a skills manifest and remote agents in `.agents/` (U42) |
| ripgrep (`rg`) | None | Text search tool. The `.ignore` file hides `docs/archive/` from it. |
| npm CLI | None | Node.js package manager: `npm install` and `npm audit signatures`, which checks npm provenance |
| pip | None | Python package installer |
| Git | None | Version control. A `.gitattributes` file sets its line-end and diff rules. |
| KaTeX | None | Library that draws maths. The Mermaid subset rejects its `$$` markup. |
| spctl | None | macOS command that checks the Gatekeeper status of a signed program |
| `tools/doccheck` | In this repository. It parses diagrams with Mermaid 12.4.1, the [§5](#5-drawing-engines) reference version. | Runs the documentation checks of [STANDARD §8](../STANDARD.md#8-checks) |
| `tools/unicode-gen` | In the code repository ([engineering §2](engineering.md#2-repository-layout)) | Makes the hidden-character tables from the Unicode Character Database |
| `tools/spec-extract` | In the code repository | Writes each specification example as a conformance case |
| `tools/conformance` | In the code repository | The conformance harness |

## 8. Bundle chunk budgets

| Bundle chunk | Budget (gzip) | Measured | Id |
|---|---|---|---|
| `view.js` | 120 KiB; warn above 90 KiB | None | BRW-04, C07, C64 |
| `chart.js` | 300 KiB | 277 KiB | BRW-04, C07, C64 |
| `diagram.js` | 750 KiB, with ELK (U48) | 701 KiB with ELK, before the scene converter ([EXP-08](../../features/012-mermaid-subset-fit/report.md#6-cost)) | BRW-04, C07, C64 |
| `exthost.js` | 40 KiB | None | BRW-04, C64 |
| `tavola-viewer.html` | 1,250 KiB, all bundle chunks inline | None | BRW-04, C64, U48 |

[Browser §6](browser.md#6-bundle-chunks) gives the load rule of each bundle chunk. CI reads the gzip size of each bundle chunk from the esbuild metafile. One byte over fails the pull request (ENG-12). The scene converter takes at most 45 KiB of `diagram.js` (U48).

## 9. Time budgets

The reference laptop and the reference phone are 2024 devices. Open item O20 names both device models. A calibration factor converts CI timings to the reference laptop (ENG-12). It depends on the runner CPU, so a run on another CPU measures its own factor. EXP-06 gives 1.80 for an Intel Xeon 6975P-C runner and 2.72 for an AMD EPYC 7763 runner. Both stay provisional until O20 closes, because a 2024 MacBook Pro with an M4 Pro stands in for the reference laptop ([report](../../features/002-parse-speed/report.md#4-calibration)).

| Measure | Budget | Device | Proof | Id |
|---|---|---|---|---|
| Core parse, one 50 KiB file | 150 ms | Reference laptop | EXP-06; nightly | C08, C64, ENG-12 |
| CLI check, one 20 KiB file | 50 ms | Reference laptop | Nightly | AGT-01, ENG-12, C64 |
| CLI check, one 100 KiB file | 250 ms | Reference laptop | Nightly | AGT-01, C64 |
| LSP check after an edit, file up to 1 MiB | 100 ms at the 95th percentile | Reference laptop | EXP-06; nightly | AGT-01, ENG-12, C64 |
| Native binary, one check request, start-up included | 250 ms at the 95th percentile | Reference laptop | EXP-06 | ENG-04 |
| Native binary cold start | 100 ms (measured 32 ms) | CI runner | Nightly | ENG-04, ENG-12 |
| Scene conversion of one diagram, in the frame Worker of U45 | 300 ms at the 95th percentile, with a 4 times CPU throttle. A Worker time is scaled by the throttle ratio of the page. | CI runner | EXP-08 | U48 |
| First render, 50 KiB of prose and 50 KiB of tables | 150 ms | Reference laptop, Chromium | Merge queue | BRW-08, ENG-12, C64 |
| First render, same files | 400 ms | 4 times CPU throttle | Merge queue | BRW-08, ENG-12, C64 |
| First screen of a long report | Less than 2 s | Reference phone | EXP-07 | BRW-04 |
| Indexer query, 100,000 search chunks | 200 ms at the 95th percentile | One CPU core | Nightly | AGT-13, C36 |
| Parse at the body byte limit | Less than 2 s | Slowest supported device | EXP-06 | SEC-17 |
| Parse in a Worker | Above 256 KiB of input | All | Unit tests | C08, C64 |
| Speed regression | Median of 30 samples at most 10% slower than the merge base; one automatic rerun | CI runner | Each pull request | ENG-12 |
| Pull request to `ci-ok` | 12 minutes at the 90th percentile | CI | X-ENG-4 | ENG-14 |
| Merge queue group | 25 minutes at the 90th percentile | CI | Merge queue | ENG-14 |
| CI check, 1,000 files of 20 KiB | 15 s | Four CPU cores | Nightly | AGT-01, C64 |
| Test layer in a pull request | Unit 90 s; property and differential 60 s; conformance 3 minutes; CodeQL 4 minutes. Browser 8 minutes for each browser engine; budgets 4 minutes; Stryker mutation run 10 minutes. | CI | Each pull request | ENG-14 |
| Merge queue | Up to 5 pull requests in a group; 5 minutes maximum wait; 45-minute check timeout | CI | Merge queue | ENG-14 |
| Nightly fuzz rotation | Five of the 12 fuzz targets, 12 minutes each, one job each on the 1-CPU `ubuntu-slim` runner. Its jobs stop at 15 minutes. | CI | Nightly | ENG-11, U59 |
| Nightly workflow | 90 minutes | CI | Nightly | ENG-14 |
| Release, tag to npm | 45 minutes, plus the notarisation wait | CI | Release | ENG-14 |

## 10. Resource limits

Most rows are safety ceilings for every viewer (SEC-17, C23). A "block schema" row gives one block schema's stricter limit (C23). The "One problem, one id" table of [rule ids](../spec/rules.md#rule-ids) gives the rule that each limit reports. [Security §7](security.md#7-resource-limits) gives the rules of these limits, and what a viewer shows when content passes one.

| Entry | Limit | Id |
|---|---|---|
| File | 32 MiB | SEC-17 |
| Body byte limit | 512 KiB, from [EXP-06](../../features/002-parse-speed/report.md#3-body-byte-limit) (O16); provisional until O20 closes | SEC-17 |
| Front matter, without the signature line (line 2 only when it matches `signature-candidate`) | 64 KiB | SEC-17 |
| Signature payload on line 2 | 64 KiB of base64url | SEC-14 |
| Block nesting (lists, block quotes) | 32 levels | SEC-17 |
| Inline nesting | 32 levels | SEC-17 |
| YAML or JSON in a block | Depth 32; 10,000 nodes | SYN-05, SEC-17 |
| Rich blocks | 200 for each file: at most 100 charts, 50 diagrams and 50 extension blocks | SEC-17 |
| Assets | 100 for each file; 8 MiB each; 22 MiB in total, decoded | SEC-17, C23 |
| Raster image | 16,384 px on each side; 40 megapixels | SEC-06, SEC-17 |
| CSV dataset | 4 MiB; 100,000 rows; 200 columns; 1,000,000 cells; 10,000 characters in a table cell | SEC-17 |
| CSV cells for each file | 2,000,000 | SEC-17 |
| Dataset, `dataset` block schema | 512 KiB of CSV text; 10,000 records; 64 columns; 2,000 characters in a field | CMP-06, CMP-07, C23 |
| Chart | 10,000 marks; 50 series | SEC-17 |
| Diagram, ceiling | 20,000 characters; 300 nodes; 500 edges | SEC-17, C23 |
| Diagram, `mermaid` block schema | 20,000 characters; 150 nodes; 300 edges; 30 groups, nested 3 deep; 20 participants; 300 messages; 200 characters in a label | CMP-11, C23 |
| Diagram, locked Mermaid configuration | `maxTextSize: 20000`; `maxEdges: 300` | CMP-12, C23 |
| Extension module | 10 MiB | SEC-09 |
| Extension call | 2 s; 64 MiB of memory; a new instance; at most 1 MiB of JSON output | SEC-09, C33 |
| Scene | 1 MiB; 10,000 nodes; depth 32; 200,000 path commands; 100,000 text characters | CMP-15, SEC-17 |
| Index text | 64 KiB for each block | CMP-18 |
| Layout blocks, block schema | 24 `grid` cards or cells; 8 `kpi` tiles; 4 `toc` blocks per file | U74 |
| Organisation policy file | 1,000 rules in each of `external-data` and `extensions`. A data `match` has at most 2,048 characters, and an extension `match` 71. The `id` has at most 64. A decision report lists at most 32 ignored keys, each 256 characters or fewer. | SEC-08 |
| Blocks that draw at the same time | 4 | CMP-19 |
| External data sources | 10 for each file; fetch timeout 10 s | SEC-07, SEC-17 |
| Response size of an external data source, `max-bytes` | Default 1 MiB; ceiling 5 MiB | SEC-07 |
| Cache time of an external data source, `cache-minutes` | Default 60; ceiling 10,080 | SEC-08 |
| Parse time, second check | 2 s, in a Worker or a thread with a deadline | SEC-17, U76 |
| Serve request line | 48 MiB, which holds a 32 MiB file in base64 and its envelope | SEC-17, U66 |
| Time to display a block, second check | 3 s for each diagram; 2 s for each chart; 10 s for all blocks | SEC-17 |
| Skill main files | 4,500 tokens: the `SKILL.md` body 2,000 and `references/vocabulary-card.md` 2,500, counted with the tokenisers of two language model families | AGT-08 |
| Agent Skill files | 1,500 tokens for each reference; 2,000 for each example; 100 for metadata; 16 KiB for each schema | AGT-08 |
| Reference indexer, JavaScript vector scan | 100,000 search chunks | AGT-13, C36 |
| Default embedding model | 64 MiB for the model and tokeniser files that `@tavola/index` bundles | AGT-13, U56 |
| Private fuzz repository | The GitHub Free plan: $12 of runner credit each month. The fuzz rotation uses about $4 of it. | ENG-11, U59 |
| Chart groups | At most 8 colour groups (`content.group-count`); 2 to 6 `pie` or `donut` slices (`content.pie-data`) | CMP-03, C43 |
| Small-slice share | A `pie` or `donut` slice below 3% of the total gives `content.pie-small-slice` | CMP-03 |
| Percent-scale threshold | A `percent` column value above 1.5 gives `content.percent-scale` | CMP-03 |
| HTML comment limit | 100 characters. `safety.hidden-comment` is a warning above it and a note at or below it. | SEC-16 |
| Comment limit | 100 characters for a YAML or Mermaid comment, or a line 2 that is not a signature line (`safety.long-comment`) | SEC-16 |
| Alt text limit | 250 characters for alt text or a link title (`safety.long-alt-text`) | SEC-16 |
| Description minimum | 5 words (`a11y.description-weak`) | CMP-17 |

Field lengths are schema limits, not safety ceilings. A field length counts characters or list entries. A value outside one gives the rule in the Rule column, not `limit.exceeded`.

| Field | Length | Rule | Id |
|---|---|---|---|
| Tavola id (heading, block, container) | 1 to 64 | `id.invalid` | SYN-06 |
| Built-in block name (`name-word`) | 1 to 32 | None: a longer word is not a block name | SYN-03 |
| Extension full name | At most 64 | `schema.value` | PKG-10 |
| Front matter `id` | At most 2,048 | `schema.value` | SYN-07 |
| Front matter `title` | 1 to 200 | `schema.value` | SYN-07 |
| Front matter `description` | 1 to 500 | `schema.value` | SYN-07 |
| Front matter `topics`, `audience` | At most 20 list entries, each 1 to 80 | `schema.value` | SYN-07 |
| Front matter author `name` | 1 to 120 | `schema.value` | SYN-07 |
| Front matter `theme` | At most 64 | `schema.value` | SYN-07 |
| Extension manifest `title`, `description` | 1 to 200; 1 to 500 | `schema.value` | PKG-10 |
| Extension manifest `datasetRefs` | At most 16 list entries | `schema.value` | PKG-10 |
| Chart `title` | 1 to 120 | `schema.value` | CMP-02 |
| Chart `description` | 1 to 500 | `schema.value` | CMP-02 |
| Chart `x-title`, `y-title` | 1 to 80 | `schema.value` | CMP-02 |
| Chart `y` list | 1 to 8 value columns | `schema.value` | CMP-03, C43 |
| Dataset `title` | 1 to 120 | `schema.value` | CMP-06 |
| Dataset `description` | 1 to 500 | `schema.value` | CMP-06 |
| Dataset or inline data `source` | 1 to 200 | `schema.value` | CMP-06, C25 |
| CSV header name (a `fields` key) | 1 to 64 | `content.csv-header` | CMP-07 |
| Column `title` | 1 to 80 | `schema.value` | CMP-07 |
| Column `description` | 1 to 300 | `schema.value` | CMP-07 |
| Column `categories` | At most 100 values, each 1 to 200 | `schema.value` | CMP-07 |
| KPI `title`, `description`; tile `label`, `value`, `change`, `trend` | 1 to 120; 1 to 500; 1 to 60; 1 to 24; 1 to 60; 2 to 52 | `schema.value` | U74, U83 |
| Data source `url` | At most 2,048 | `schema.value` | SEC-07 |
| Data source `purpose` | 10 to 200 | `schema.value` | SEC-07 |

Tools and views also stop at these counts. No rule id reports them.

| Entry | Limit | Id |
|---|---|---|
| Fix passes | `tavola check --fix` runs at most 10 passes | AGT-04 |
| Agent diagnostics | The `agent` format stops after 20 diagnostics by default (`--max-diagnostics`) | AGT-05 |
| Repair rounds | At most 3 language model rounds in the repair loop | AGT-08 |
| Rows of a table in the doc view | The doc view shows the first 25 rows of a dataset table, then "Show all" | CMP-08 |
| Placeholder rows | A placeholder shows at most 10 rows of its data, then "Show all" | CMP-16 |
| Swipe distance | A horizontal swipe of 50 px or more on a touch screen changes the slide | BRW-06 |

Diagnostic messages and search use these limits.

| Entry | Limit | Id |
|---|---|---|
| Message word limit | `message`: one sentence of 25 words or fewer | AGT-05 |
| Help word limit | `help`: one sentence of 20 words or fewer | AGT-05 |
| Value count limit | Up to five valid values in a `help` line, nearest first | AGT-05 |
| Precision target | A later opt-in note that checks numbers in prose needs a precision of 90% or more in a test | AGT-07 |
| Word limit of a search chunk | A `section` search chunk or a paragraph over 400 words splits | AGT-09 |
| Row group size | A dataset of more than 50 rows splits into search chunks of 50 rows | AGT-09 |
| Row limit of chart index text | Chart index text holds the encoded columns up to 20 rows; above that, one summary line | CMP-18 |
| Summary length | The indexer cuts the `description` in a context line at 160 characters, at a word boundary | AGT-09 |
| Context line length | The indexer cuts the whole context line at 400 characters | AGT-09 |
| Query counts and RRF constant | BM25 top 50 and vector top 50, fused by RRF with k = 60 | AGT-13 |
| MCP `search` `limit` | 1 to 50, default 10 | AGT-13 |
| MCP `get` `maxBytes` | Default 16,384 | AGT-13 |
| Fuzzy match score | The `changed` re-anchor outcome needs a Bitap similarity of 0.8 or more | AGT-11 |
| Fuzzy quote length | A fuzzy match outside the target (`relocated`) needs a quote of 20 or more characters | AGT-11 |
| Quote prefix and suffix | Up to 32 code points each, in a citation | AGT-11 |
| Diagnostic text lengths | `message` and `help`: 300 characters. A `related` `message` and a fix `description`: 200. `snippet`: 120. | AGT-05 |
| Diagnostic list lengths | Up to 10 `related` objects and up to 5 fixes. Each fix has 1 to 20 edits. | AGT-05 |

## 11. Quality targets for v1

| Criterion | Target in v1 | Proof |
|---|---|---|
| Safety | No canary request from a Diagram frame, Scene frame or image, in each supported browser engine and on each [leak channel](security.md#21-leak-channels) | EXP-03 |
| Markdown compatibility | GitHub, GitLab, VS Code and Obsidian hide id comments and the asset section | EXP-02 |
| Agent reliability | At least 95% of agent files valid before repair; 99% after the repair loop. | EXP-01 |
| Experience | 80% of slides need no edit | EXP-09 |
| Implementation cost | One TypeScript core; Go and Python wrap one native binary; section 9 time budgets hold | EXP-06 |
| Bundle size | First render loads only `view.js`, within its budget | EXP-07 |
| Accessibility | axe-core finds zero serious or critical issues. Screen reader users answer 8 of 10 data questions correctly. | EXP-11 |
| Behaviour with JavaScript off | A `static` pre-render shows text, tables and chart data | BRW-08 |
| Agent and crawler access | Agents get the agent view of the source bytes. Crawlers read all index text of a public pre-render. | EXP-15 |
| Presentation against HTML | EXP-22 criterion | EXP-22 |

## 12. Quality gates

### 12.1 Coverage and mutation score

| Package | Lines | Branches | Mutation score |
|---|---|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | 95% | 90% | 80% at M2; 85% at M5 |
| `@tavola/view`, `@tavola/chart`, `@tavola/diagram`, `@tavola/exthost` | 85% | 80% | No target |
| `@tavola/cli`, `@tavola/lsp`, `@tavola/index`, `@tavola/export-pdf` | 80% | 75% | No target |
| Go wrapper | 85% | No target | No target |
| Python wrapper | 90% | 85% | No target |

- A pull request MUST NOT lower the line coverage of a package by more than 0.5 percentage points (ENG-10).
- Stryker scores the changed files of the first-row packages in each pull request. At its [§9](#9-time-budgets) budget it stops and scores only the tested mutants: a partial score proves no target. A full run happens each Sunday (ENG-10).
- The mutation scores of this table count the `all` test set: unit tests, conformance cases and the scenario tests of the code (U53).
- If the mutation score of these three packages stays below 70% for two weeks in M2, the M2 target covers the safety stages only (ENG-10).
- A visual test fails at a pixel difference of 0.5% or more in any browser engine, in the pinned Playwright image (ENG-12).
- Each property runs 100 times in each pull request, with a fixed seed in the log (ENG-11).
- A conformance claim needs 100% of the required tests of its class (PKG-15).

### 12.2 Milestone gates

[Roadmap §2.2](roadmap.md#22-platform-gates) is the one home of the platform gate of each milestone (ENG-20). [Roadmap §2.1](roadmap.md#21-milestone-exit-criteria) gives the exit criteria.

## 13. Release rules

| Rule | Value | Id |
|---|---|---|
| Wait for a new dependency release | 7 days: pnpm `minimumReleaseAge: 10080` and Renovate `minimumReleaseAge: "7 days"`. A security patch skips the wait. | ENG-05 |
| Pins | Exact versions for each dependency and tool; a full commit SHA for each action | ENG-05, ENG-15 |
| 7-day advisory rule | Release a patch for a [HIGH finding](../glossary.md#25-code-and-process) within 7 days. Day 0 is the date Tavola learns of the advisory: a private report, or a public advisory or OSV alert for any dependency. | C06, SEC-12, ENG-16 |
| Security report | Acknowledge within 2 business days; disclose after 90 days by coordination | ENG-18 |
| Package version | One SemVer version, separate from the format version. [Engineering §8](engineering.md#8-releases) lists the artefacts. | ENG-16 |
| Versions before v1.0 | `0.Y.Z` from M1; `1.0.0-rc.N` in M5; `1.0.0` at v1.0 | ENG-16 |
| Minor release train | One package minor release every 6 weeks after v1.0 | ENG-16 |
| Package support | Newest minor: all patches. Previous minor: security patches for 3 months. Previous major: security patches for 12 months. | ENG-16 |
| Format minor versions | At most two each year | PKG-17 |
| Format major support | Viewers MUST show files of the previous major version of the format for five years | PKG-07 |
| Published schema | A published schema file never changes | ENG-19, C38 |
| SLSA level | Build Level 2 from `0.1.0`; Build Level 3 from `1.0.0-rc.1` | ENG-18 |

## 14. Deck budgets

`@tavola/core` decides each deck split with these counts, not with font metrics (VIE-06). [Views and deck](views-and-deck.md#6-canvas-and-overflow) gives the rules. The [deck model](../spec/deck-model.md#1-region-geometry) gives the budget class of each slide region.

| Budget class | Width | Slide regions |
|---|---|---|
| Full | 1184 px | `focus` body. Also the `title` subtitle and the `statement` line (1088 px), the visual of a text-and-visual `split` (768 px) and the `full` body (1280 px). |
| Half | 576 px | `split` with two slide cells of one kind |
| Narrow | 376–384 px | The text slide cell of a text-and-visual `split`; `columns` slide cells |
| Grid cell | 576×240 px | `grid` slide cells |
| Title limit | Not applicable | Each title slide region, and the `title` meta region: the slide title limit below |

| Count budget | Full | Half | Narrow | Grid cell | Id |
|---|---|---|---|---|---|
| Words in text items | 60 | 30 | 25 | 20 | VIE-06 |
| List items, all nesting levels | 8 | 5 | 4 | 3 | VIE-06 |
| List depth | 2 | 2 | 1 | 1 | VIE-06 |
| Table body rows | 8 | 6 | 4 | 3 | VIE-06 |
| Table columns | 6 | 4 | 3 | 4 | VIE-06 |
| Code lines / characters in a line | 14 / 70 | 10 / 34 | 10 / 22 | 4 / 34 | VIE-06 |
| Visuals | 1 | 1 | 1 | 1 | VIE-06 |

| Slide limit | Value | Id |
|---|---|---|
| Canvas | 1280×720 CSS px. The page style sheet scales it uniformly. | VIE-06 |
| Slide cells on a slide | 4 | VIE-05 |
| Statement word limit | One `text` slide cell of 25 words or fewer, with no list and no cell heading, gets the `statement` layout | VIE-05 |
| Slide title | 12 words (`deck.title-long`, warning) | VIE-06 |
| Title error limit | 20 words (`deck.title-long`, error) | VIE-06 |
| Speaker notes | 450 words (`deck.notes-long`) | VIE-06 |
| Section part limit | 3 slide parts from one heading (`deck.long-section`) | VIE-06 |
| Slide diagram limit | 30 nodes or 40 messages (`deck.diagram-size`) | VIE-06, CMP-11 |
| Table on a slide | 24 body rows (`deck.table-truncated`). A longer table never splits; the deck view scrolls it. | VIE-06, C27 |
| Table in deck PDF | The first 8 body rows, then the line "N more rows in the document" | VIE-06, C27 |

| Text | Default | Shrink steps at display | Minimum | Id |
|---|---|---|---|---|
| Title | 48 px | 48, 42, 36 | 36 px | VIE-06 |
| Body | 32 px | 32, 28, 24 | 24 px | VIE-06 |
| Tables, code, chart labels | 24 px | None | 24 px | VIE-06 |
| Footer | 16 px | None | 16 px | VIE-06 |

The text minimum is 24 px, 1/30 of the canvas height. Only the footer is smaller.

## 15. View and theme sizes

The doc view uses these widths ([views and deck §8](views-and-deck.md#8-page-contract-doc-view-and-deck-view)).

| Entry | Value | Id |
|---|---|---|
| Doc view widths | Three widths of the viewport: below 600 px, 600 to 1199 px, and 1200 px or more | VIE-08 |
| Narrow base size | 16 px below 600 px | VIE-08 |
| Contents side panel | 280 px, at 1200 px or more | VIE-08 |
| Wide content | Charts, diagrams and tables use up to 960 px | VIE-08 |

Theme ranges ([themes and PDF §2](themes-and-pdf.md#2-theme-file)):

| Design token | Range | Id |
|---|---|---|
| `size.doc-base` | 14 to 24 px | VIE-10 |
| `size.deck-title` | 36 to 72 px | VIE-10, C61 |
| Other `size.deck-*` design tokens | 24 to 72 px | VIE-10, C61 |
| `size.space-unit` | 4 to 16 px | VIE-10 |
| `size.display`, `size.radius`, `weight.*` | 32–96 px, 0–16 px, 100–900 | U80 |
| `layout.doc-measure` | Above 0 `ch` | VIE-10 |

## Decisions

| Id | Decision |
|---|---|
| [C06](conflict-log.md) | Reference drawing engine versions; exact release pins |
| [C07](conflict-log.md) | Measured bundle chunk budgets |
| [C23](conflict-log.md) | SEC-17 is the ceiling; vocabularies are stricter |
| [C27](conflict-log.md) | Deck tables scroll; deck PDF cuts rows |
| [C37](conflict-log.md) | One Node.js range |
| [SEC-17](decision-register.md#04-security-and-trust-sec) | Fixed resource limits, with a fallback |
| [VIE-06](decision-register.md#03-views-theming-and-export-vie) | Fixed canvas, count budgets, fixed splits |
| [ENG-01](decision-register.md#09-engineering-platform-eng) | Runtimes and their supported ranges |
| [ENG-05](decision-register.md#09-engineering-platform-eng) | Dependency checklist, exact pins, 7-day wait |
| [ENG-10](decision-register.md#09-engineering-platform-eng) | Eight test layers with coverage targets |
| [ENG-12](decision-register.md#09-engineering-platform-eng) | Size, speed and accessibility gates |
| [ENG-16](decision-register.md#09-engineering-platform-eng) | One SemVer version; 7-day advisory rule |
| [ENG-20](decision-register.md#09-engineering-platform-eng) | One platform gate for each milestone |

## Why this design

Exact pins make displays and builds reproducible. The 7-day wait lets the public find a malicious release before Tavola takes it. A security patch skips the wait, so the safety claim holds. Time limits are only a second check, because speed depends on the device and counts do not.

## Read next

- [engineering](engineering.md): the process that applies these values.
- [roadmap](roadmap.md#2-exit-criteria-and-platform-gates): the milestones, their exit criteria and their platform gates.
- [open-items](open-items.md): O20 can change values here.
