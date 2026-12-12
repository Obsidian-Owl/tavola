# Pins, budgets and limits

> **Summary**
> - **What:** the one table of external versions, size and time budgets, resource limits, quality gates and release rules for Tavola v1.
> - **Who:** implementers, release managers, the security lead and reviewers.
> - **Decision / result:** each value lives here only. Other files name the item and link this file. Change a value here first, with its decision or conflict id.

**Status:** current. **Read next:** [engineering](engineering.md), [roadmap](roadmap.md), [security](security.md), [glossary](../glossary.md).

## 1. What this file holds

| Section | Holds | Owner role |
|---|---|---|
| 3, 11 | Standards; v1 quality targets | Specification editor |
| 4, 6, 7, 9, 12 | Runtimes; libraries; tools; time budgets; quality gates | Core lead |
| 5, 8 | Drawing engines; bundle chunk budgets | Renderer lead |
| 10, 13 | Resource limits; release rules | Security lead |

## 2. Rules

- Each release MUST pin every dependency, tool and action to an exact version (ENG-05).
- "Build version" is the version that CI and the release build use. "Supported" is the range that users MAY run.
- A value in this file changes only with a decision id or a conflict id in its "Id" column.
- A topic file MUST NOT copy a value from this file. It names the item and links this file.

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
| Field types | Frictionless v2, nine types | CMP-07 |
| Citation object | W3C Web Annotation `SpecificResource` | AGT-11 |
| Quote fragment | WICG text directive | AGT-10 |
| Heading slugs | github-slugger 2.0.0 | SYN-06 |
| Format version | `MAJOR.MINOR`; v1 files carry `tavola: "1.0"` | PKG-06, PKG-07 |
| Package version | SemVer 2.0.0 | ENG-16 |
| Normative keywords | BCP 14 | PKG-15 |
| Language tags | BCP 47 | SYN-07 |
| Build provenance | SLSA v1.0 | ENG-18 |
| SBOM | SPDX 2.3 JSON and CycloneDX 1.6 JSON | ENG-18 |
| Vulnerability score | CVSS 4.0 | ENG-16 |
| Licences | CC BY 4.0 (specification), Apache-2.0 (code), CC0 (conformance cases), OWFa 1.0, REUSE 3.3 | PKG-16, ENG-06 |

## 4. Runtimes

| Runtime | Build version | Supported | Id |
|---|---|---|---|
| Node.js, all Node runtimes | 26.15.0 | `^24.11.0 \|\| >=26.0.0` in each npm `engines` field and for the Agent Skill script | ENG-01, C37 |
| Node.js in the native binary | 26.15.0, embedded | Not applicable | ENG-04 |
| TypeScript | 7.0.2 | Declarations work with TypeScript 5.9 or later. A smoke project checks TypeScript 6.0.3. | ENG-01 |
| Go | 1.27.5 (`toolchain go1.27.5`) | `go 1.26` or later in `go.mod` | ENG-01, ENG-07 |
| Python | 3.15.3 | 3.11 or later (`requires-python = ">=3.11"`) | ENG-01 |
| Browsers | Not applicable | Current and previous major of Chromium browsers, Firefox and Safari (WebKit) | ENG-01, BRW-08 |
| Native binary targets | `linux-x64`, `linux-arm64` (glibc 2.28 or later), `darwin-arm64`, `darwin-x64`, `win32-x64`, `win32-arm64` | musl builds in 1.x | ENG-04 |

Tavola supports each runtime line until its end of life. The binary moves to a new Node.js LTS line within 3 months after that line becomes Active LTS (ENG-01).

## 5. Drawing engines

| Drawing engine | Reference version | Bundle chunk | Id |
|---|---|---|---|
| Mermaid | 12.4.1, `flowchart` and `sequenceDiagram` only, `layout: "dagre"` | `diagram.js` | C06, CMP-12, SEC-12 |
| Vega | 6.4.2 | `chart.js` | C06, SEC-13 |
| Vega-Lite | 6.5.0, locked Vega-Lite 6 profile | `chart.js` | C06, CMP-04 |
| vega-interpreter | 2.3.2 (no `'unsafe-eval'`) | `chart.js` | C06 |
| Headless browser for PDF and pre-render (not a drawing engine) | Chrome for Testing `chrome-headless-shell`. Its version and SHA-256 are in `tavola-release.json`. | None | ENG-03 |

- The specification names the reference versions. Each renderer release MUST pin exact drawing engine versions in `tavola-release.json` (C06).
- Conformance for drawing engine output is structural, not pixel exact (C06).
- A new Mermaid major version needs a Tavola minor version and a diagram suite that passes (C06).

## 6. Libraries

| Package | Library | Version | Id |
|---|---|---|---|
| `@tavola/core` | `micromark` | 4.0.3 | ENG-02 |
| `@tavola/core` | `micromark-extension-gfm` | 3.0.0 | ENG-02 |
| `@tavola/schemas` (build time only) | ajv, standalone mode | 8.20.0 | ENG-02 |
| `@tavola/lsp` | `vscode-languageserver`, `vscode-languageserver-textdocument` | 11.0.2, 1.0.16 | ENG-03 |
| `@tavola/index` | `@modelcontextprotocol/server` | 2.5.0 | ENG-03 |
| `@tavola/index` | `node:sqlite` with FTS5 (SQLite 3.54.1 in Node.js 26) | Built in | ENG-03, C36 |
| `@tavola/index` | sqlite-vec, only above 100,000 search chunks | 0.1.9 | C36 |
| `@tavola/export-pdf` | `puppeteer-core` | 26.1.0 | ENG-03 |
| `@tavola/index` | `onnxruntime-web`, chosen with the embedding model (O7) | 1.31 | ENG-03 |

`@tavola/core` has no other runtime dependency. The Go and Python wrappers have none (ENG-02, ENG-07).

## 7. Tools

| Area | Tool and version | Id |
|---|---|---|
| Tool pins and tasks | mise 2026.12 (`mise.toml`, `mise-action` in CI) | ENG-08 |
| Workspaces | pnpm 12.29.0 | ENG-06 |
| Types | `tsc` 7.0.2 | ENG-06 |
| Bundles | esbuild 0.28.2 | ENG-06 |
| Lint | oxlint 1.97.0, oxlint-tsgolint 7.0.2009, `eslint-plugin-no-unsanitized` 4.1.5 | ENG-06 |
| Format | Biome 2.6.10, formatter only | ENG-06 |
| Package checks | publint 0.3.25, `@arethetypeswrong/cli` 0.18.5, knip 6.55.0, reuse 6.3.0 | ENG-06 |
| Changelog | Changesets 3.2 | ENG-16 |
| Unit tests | Vitest 5.1.2, `go test`, pytest 9.2.0, pytest-cov 7.1.0, coverage 7.18.0 | ENG-10 |
| Browser tests | Playwright Test 1.66.0, `@axe-core/playwright` 4.14.1, container `mcr.microsoft.com/playwright:v1.66.0-noble` by digest | ENG-10, ENG-12 |
| Property tests | fast-check 4.11.0, Hypothesis 6.173.2 | ENG-11 |
| Fuzz | Jazzer.js 4.0.0, `go test -fuzz` | ENG-11 |
| Differential parser test | commonmark.js 0.31.2 | ENG-11 |
| Mutation | Stryker 10.1.1, Vitest runner | ENG-10 |
| Benchmarks | tinybench 6.2.5 | ENG-10 |
| Go | golangci-lint 2.16.0, govulncheck (`golang.org/x/vuln` 1.11.0) | ENG-07 |
| Python | uv 0.13.14, hatchling 1.33.0, ruff 0.17.7, mypy 2.4.1, pip-audit 2.10.1 | ENG-07 |
| Workflow checks | actionlint 1.7.12, zizmor 1.33.1, `step-security/harden-runner` 2.24.0 | ENG-15 |
| Supply chain | Syft 1.57.2, `actions/attest-build-provenance` 4.2.2, OSV-Scanner 2.7.1, OpenSSF Scorecard 2.6.0, CodeQL `security-extended` | ENG-18 |

## 8. Bundle chunk budgets

| Bundle chunk | Budget (gzip) | Measured | Id |
|---|---|---|---|
| `view.js` | 120 KiB; warn above 90 KiB | Not yet | BRW-04, C07 |
| `chart.js` | 300 KiB | 284 KiB | BRW-04, C07 |
| `diagram.js` | 300 KiB; 750 KiB if EXP-08 chooses ELK | 261 KiB, before the scene converter | BRW-04, C07 |
| `exthost.js` | 40 KiB | Not yet | BRW-04 |
| `tavola-viewer.html` | 900 KiB, all bundle chunks inline | Not yet | BRW-04 |

[browser](browser.md) gives the load rule of each bundle chunk. CI reads the gzip size of each bundle chunk from the esbuild metafile in each pull request. One byte over the budget fails the pull request (ENG-12).

## 9. Time budgets

The reference laptop is a mid-range 2024 laptop. The reference phone is a mid-range 2024 phone. Open item O20 names both devices. A calibration factor converts CI timings to the reference laptop. The specification editor records it in M0 (ENG-12).

| Measure | Budget | Device | Proof | Id |
|---|---|---|---|---|
| Core parse, one 50 KiB file | 150 ms | Reference laptop | EXP-06; nightly | C08, ENG-12 |
| CLI check, one 20 KiB file | 50 ms | Reference laptop | Nightly | AGT-01, ENG-12 |
| CLI check, one 100 KiB file | 250 ms | Reference laptop | Nightly | AGT-01 |
| LSP check after an edit, file up to 1 MiB | 100 ms at the 95th percentile | Reference laptop | EXP-06; nightly | AGT-01, ENG-12 |
| Native binary, one check request, start-up included | 250 ms at the 95th percentile | Reference laptop | EXP-06 | ENG-04 |
| Native binary cold start | 100 ms (measured 32 ms) | CI runner | Nightly | ENG-04, ENG-12 |
| First render, 50 KiB of prose and 50 KiB of tables | 150 ms | Reference laptop, Chromium | Merge queue | BRW-08, ENG-12 |
| First render, same files | 400 ms | 4 times CPU throttle | Merge queue | BRW-08, ENG-12 |
| First screen of a long report | Less than 2 s | Reference phone | EXP-07 | BRW-04 |
| Indexer query, 100,000 search chunks | 200 ms at the 95th percentile | One CPU core | Nightly | AGT-13, C36 |
| Parse at the body byte limit | Less than 2 s | Slowest supported device | EXP-06 | SEC-17 |
| Parse in a Worker | Above 256 KiB of input | All | Unit tests | C08 |
| Speed regression | Median of 30 samples at most 10% slower than the merge base; one automatic rerun | CI runner | Each pull request | ENG-12 |
| Pull request to `ci-ok` | 12 minutes at the 90th percentile | CI | X-ENG-4 | ENG-14 |
| Merge queue group | 25 minutes at the 90th percentile | CI | Merge queue | ENG-14 |
| CI check, 1,000 files of 20 KiB | 15 s | Four CPU cores | Nightly | AGT-01 |
| Nightly workflow | 90 minutes | CI | Nightly | ENG-14 |
| Release, tag to npm | 45 minutes, plus the notarisation wait | CI | Release | ENG-14 |

Each test layer of [engineering](engineering.md#51-test-layers) has a target at v1 (ENG-10):

| Test layer | Size at v1 | Time in a pull request |
|---|---|---|
| 1 Unit | 2,500 tests | 90 s |
| 2 Property and differential | 120 properties, 100 runs each; 10,000 runs each night | 60 s |
| 3 Conformance | 1,200 cases, the example file, 50 corpus files | 3 minutes |
| 4 Security | 12 fuzz targets; lint and CodeQL | 4 minutes for CodeQL |
| 5 Browser | Display, leak and sink cases | 8 minutes for each browser engine |
| 7 Budgets | 5 size budgets, 9 speed benchmarks | 4 minutes |

## 10. Resource limits

These are the safety ceilings for every viewer (SEC-17). [security](security.md) gives what a viewer shows when content passes a limit. A block vocabulary MAY set a stricter limit, never a looser one (C23). Size and count limits are conformance tests. Time limits are only a second check, because they depend on the device.

| Item | Limit | Id |
|---|---|---|
| File | 32 MiB | SEC-17 |
| Body byte limit | 1 MiB until EXP-06 sets the final value (O16) | SEC-17 |
| Front matter, without line 2 | 64 KiB | SEC-17 |
| Signature payload on line 2 | 64 KiB of base64url | SEC-14 |
| Block nesting (lists, block quotes) | 32 levels | SEC-17 |
| Inline nesting | 32 levels | SEC-17 |
| YAML or JSON in a block | Depth 32; 10,000 nodes | SYN-05, SEC-17 |
| Rich blocks | 200 for each file: at most 100 charts, 50 diagrams and 50 extension blocks | SEC-17 |
| Assets | 100 for each file; 8 MiB each; 22 MiB in total, decoded | SEC-17, C23 |
| Raster image | 16,384 px on each side; 40 megapixels | SEC-06, SEC-17 |
| CSV dataset | 4 MiB; 100,000 rows; 200 columns; 1,000,000 cells; 10,000 characters in a cell | SEC-17 |
| CSV cells for each file | 2,000,000 | SEC-17 |
| Dataset, `dataset` block schema | 512 KiB of CSV text; 10,000 records; 64 columns; 2,000 characters in a field; 100 `categories` values | CMP-06, CMP-07, C23 |
| Chart | 10,000 marks; 50 series | SEC-17 |
| Diagram, ceiling | 20,000 characters; 300 nodes; 500 edges | SEC-17, C23 |
| Diagram, `mermaid` block schema | 20,000 characters; 150 nodes; 300 edges; 30 groups, nested 3 deep; 20 participants; 300 messages; 200 characters in a label | CMP-11, C23 |
| Diagram, locked Mermaid configuration | `maxTextSize: 20000`; `maxEdges: 300` | CMP-12, C23 |
| Extension module | 10 MiB | SEC-09 |
| Extension call | 2 s; 64 MiB of memory; a new instance; at most 1 MiB of JSON output | SEC-09, C33 |
| Scene | 1 MiB; 10,000 nodes; depth 32; 200,000 path commands; 100,000 text characters | CMP-15, SEC-17 |
| Index text | 64 KiB for each block | CMP-18 |
| Blocks that draw at the same time | 4. Print, PDF and deck preparation draw all blocks first. | CMP-19 |
| External sources | 10 for each file; fetch timeout 10 s | SEC-07, SEC-17 |
| External source response, `max_bytes` | Default 1 MiB; ceiling 5 MiB | SEC-07 |
| External source cache, `cache_minutes` | Default 60; ceiling 10,080 | SEC-08 |
| Parse time, second check | 2 s, in a Worker or a thread with a deadline | SEC-17 |
| Display time, second check | 3 s for each diagram; 2 s for each chart; 10 s for all blocks | SEC-17 |
| Skill main files | 4,500 tokens: the `SKILL.md` body 2,000 and `references/vocabulary-card.md` 2,500, counted with the tokenizers of two model families | AGT-08, ENG-19 |
| Agent Skill parts | 1,500 tokens for each reference; 2,000 for each example; 100 for metadata; 16 KiB for each schema | AGT-08 |
| Reference indexer, JavaScript vector scan | 100,000 search chunks | AGT-13, C36 |
| Private fuzz repository | 2,000 runner minutes each month on a Free plan (O21) | ENG-11 |

## 11. Quality targets for v1

| Criterion | Target in v1 | Proof |
|---|---|---|
| Safety | No canary request from a Diagram frame, a Scene frame or an image in each supported browser engine, for leak channels LC1 to LC18 | EXP-03 |
| Markdown compatibility | GitHub, GitLab, VS Code and Obsidian hide id comments and the asset section | EXP-02 |
| Agent reliability | 95% or more of agent files valid before repair. 99% or more valid after the repair loop. | EXP-01 |
| Experience | 80% of slides need no edit | EXP-09 |
| Implementation cost | One TypeScript core; Go and Python wrap one native binary; the time budgets of section 9 hold | EXP-06 |
| Bundle size | First render loads only `view.js`, within its budget | EXP-07 |
| Accessibility | axe-core finds zero serious or critical issues. Screen reader users answer 8 of 10 data questions correctly. | EXP-11 |
| Behaviour with JavaScript off | A `static` pre-render shows text, tables and chart data | BRW-08 |
| Agent and crawler access | Agents get the agent view of the source bytes. Crawlers read all index text in a pre-render. | EXP-15 |

## 12. Quality gates

### 12.1 Coverage and mutation score

| Package | Lines | Branches | Mutation score |
|---|---|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | 95% | 90% | 80% at M2; 85% at M5 |
| `@tavola/view`, `@tavola/chart`, `@tavola/diagram`, `@tavola/exthost` | 85% | 80% | Not measured |
| `@tavola/cli`, `@tavola/lsp`, `@tavola/index`, `@tavola/export-pdf` | 80% | 75% | Not measured |
| Go wrapper | 85% | Not measured | Not measured |
| Python wrapper | 90% | 85% | Not measured |

- A pull request MUST NOT lower the line coverage of a package by more than 0.5 percentage points (ENG-10).
- Stryker runs on the changed core files in each pull request, with a 10-minute limit. A full run happens each Sunday (ENG-10).
- If the core mutation score stays below 70% for two weeks in M2, the M2 target covers the safety stages only (ENG-10).
- A visual test fails at a pixel difference of 0.5% or more in any browser engine, in the pinned Playwright container (ENG-12).
- Each property runs 100 times in each pull request, with a fixed seed in the log (ENG-11).
- A conformance claim needs 100% of the required tests of its class (PKG-15).

### 12.2 Gate at the end of each milestone (ENG-20)

| Milestone | Platform gate |
|---|---|
| M0 | Rulesets, the merge queue and `ci-ok` exist. Lint, SHA pins, zizmor and actionlint run as required checks. harden-runner runs in `audit` mode. |
| M0 | The project holds the npm scope `@tavola` and the PyPI name `tavola`. The EXP-06 harness gives the calibration factor. |
| M1 | Core coverage meets section 12.1, and CI records the mutation score. Fuzz targets F1 to F4 are in the nightly rotation, with no open crash for 7 days. |
| M1 | Six binary targets build. `0.1.0` ships with SLSA Build Level 2, SBOMs and harden-runner in `block` mode. |
| M1 | `SECURITY.md` and the advisory path exist (O12). X-ENG-1 to X-ENG-3 pass. |
| M2 | Firefox and WebKit run in the merge queue. Size budget and axe-core gates apply. The core mutation score is 80%. |
| M2 | Apple notarises the signed macOS binaries, and the Windows binaries carry signatures. The nightly reproducibility check and the LSP speed budget pass. `0.5.0` ships. |
| M3 | Visual baselines exist in three browser engines. The pre-render Browser Viewer profile tests and the PDF checks (EXP-10) pass. |
| M3 | The first render budget runs in the merge queue. `0.7.0` ships. |
| M4 | All 12 fuzz targets are in the nightly rotation. The indexer speed budget and all seven conformance classes run in CI. Scorecard is 7.5 or more. `0.9.0` ships. |
| M5 | SLSA Build Level 3 applies. Scorecard is 8.0 or more, with the OpenSSF Best Practices badge. The core mutation score is 85%. |
| M5 | No HIGH finding from CodeQL or OSV is open. An outside implementer runs the published suite, and `1.0.0-rc.1` ships. |
| v1.0 | `1.0.0` ships after four weeks of release candidates with no HIGH issue. Unsigned artefacts reproduce 100%. |
| v1.1 | The policy profile runs in CI. The managed viewer build has a signature and an attestation. |

## 13. Release rules

| Rule | Value | Id |
|---|---|---|
| Wait for a new dependency release | 7 days: pnpm `minimumReleaseAge: 10080` and Renovate `minimumReleaseAge: "7 days"`. A security fix skips the wait. | ENG-05 |
| Pins | Exact versions for each dependency and tool; a full commit SHA for each action | ENG-05, ENG-15 |
| HIGH or CRITICAL advisory | Release the fix within 7 days. Day 0 is the public advisory for an engine, or the date of a report to Tavola. | C06, SEC-12, ENG-16 |
| Security report | Acknowledge within 2 business days; disclose after 90 days by coordination | ENG-18 |
| Package version | One SemVer version for all artefacts, separate from the format version | ENG-16 |
| Versions before v1.0 | `0.Y.Z` from M1; `1.0.0-rc.N` in M5; `1.0.0` at v1.0 | ENG-16 |
| Minor release train | One package minor release every 6 weeks after v1.0 | ENG-16 |
| Package support | Newest minor: all fixes. Previous minor: security fixes for 3 months. Previous major: security fixes for 12 months. | ENG-16 |
| Format minor versions | At most two each year | PKG-17 |
| Format major support | Viewers MUST show the previous format major version for five years | PKG-07 |
| Published schema | A published schema file never changes | ENG-19, C38 |
| SLSA level | Build Level 2 from `0.1.0`; Build Level 3 from `1.0.0-rc.1` | ENG-18 |

## Decisions

| Id | Decision |
|---|---|
| [C06](conflict-log.md) | Reference engine versions; exact pins in each release |
| [C07](conflict-log.md) | Measured bundle chunk budgets |
| [C23](conflict-log.md) | SEC-17 is the ceiling; vocabularies are stricter |
| [C37](conflict-log.md) | One Node.js range |
| [SEC-17](decision-register.md#04-security-and-trust-sec) | Fixed resource limits, with a fallback |
| [ENG-01](decision-register.md#09-engineering-platform-eng) | Runtimes and their support |
| [ENG-05](decision-register.md#09-engineering-platform-eng) | Exact pins and the 7-day wait |
| [ENG-10](decision-register.md#09-engineering-platform-eng) | Test layers, coverage and mutation targets |
| [ENG-12](decision-register.md#09-engineering-platform-eng) | Size, speed and accessibility gates |
| [ENG-16](decision-register.md#09-engineering-platform-eng) | Package versions and advisories |
| [ENG-20](decision-register.md#09-engineering-platform-eng) | A platform gate for each milestone |

## Why this design

Each value has one home, so two files cannot give two values. Exact pins make each display and each build reproducible. The 7-day wait lets the public find a malicious release before Tavola takes it. A security fix skips the wait, so the safety claim holds. Budgets are byte-exact and checked in each pull request, so a regression fails the change that causes it. Time limits stay backstops, because speed depends on the device and counts do not.

## Read next

- [engineering](engineering.md): the process that applies these values.
- [roadmap](roadmap.md): the milestones that section 12.2 gates.
- [open-items](open-items.md): O16, O20 and O21 can change values here.
