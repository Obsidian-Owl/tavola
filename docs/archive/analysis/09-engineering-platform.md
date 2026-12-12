# WS9: Build Tavola in one monorepo on Node 26 and TypeScript 7, gate each merge with layered tests, and release only signed, attested builds from GitHub Actions

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../architecture/README.md). See [the archive index](../README.md).

Former status: integrated into [the architecture](../../architecture/README.md), revision 2. The README wins on each decision and change that it states. For detail, the sections that the README links are normative, except text marked **[Void]** or **[Changed]**.


Workstream WS9, "Engineering platform". ID prefix `ENG`. Date: 12 December 2026. Inputs: [the brief](00-brief.md), [the architecture](../../architecture/README.md) (§2.3, §4.4, §4.8, §8), [the decision register](../../architecture/decision-register.md), analyses [04](04-security-and-trust.md), [05](05-agent-authoring-validation-retrieval.md), [06](06-packaging-governance-implementation.md) and [08](08-browser-rendering-architecture.md), and [the review](../review.md) (REV-05, REV-11, REV-13). Evidence: registry queries to npm, PyPI, the Go and Node download indexes and endoflife.date; three web lookups; and nine local experiments (section 8.1).

**Fixed constraints.** CI and release use GitHub Actions. The code repository is `github.com/Obsidian-Owl/tavola` (public). Identifiers use GitHub addresses until the M1 domain decision (U10).

**Terms in this analysis**

| Term | Meaning |
|---|---|
| Binary | The native `tavola` executable: a Node.js single executable application (SEA) that holds the CLI, LSP, indexer, MCP server and PDF export. |
| Release folder | The renderer files that a host copies: `view.js`, its chunks, `tavola-viewer.html`, `tavola-csp.json` and `tavola-release.json` (BRW-04). |
| Merge queue | The GitHub feature that tests each pull request on top of the latest `main`, and merges it only when the tests pass. |
| Ruleset | A set of GitHub branch or tag protection rules. |
| Attestation | A Sigstore-signed statement about one artefact: SLSA build provenance or an SBOM. |
| Trusted publishing | npm and PyPI accept a short-lived OIDC token from one named GitHub workflow, in place of a stored token. |
| Required check | A status check that a ruleset requires before a merge. |
| Adapter | A small program that connects one implementation to the conformance harness, through JSON lines on standard input and output. |

## 1. Summary

| ID | Decision | Confidence | Reversibility |
|---|---|---|---|
| ENG-01 | Build on Node 26 LTS, TypeScript 7.0, Go 1.27 (floor 1.26) and Python 3.15 (floor 3.11). Target ES2022. Support each runtime line until its end of life. | High | Easy |
| ENG-02 | Keep `@tavola/core` to micromark with GFM, an in-house Tavola YAML parser and precompiled ajv validators. Add no other runtime dependency. | High | Easy |
| ENG-03 | Use vscode-languageserver 11, the MCP server package 2.5, `node:sqlite` with FTS5, vector scores in JavaScript, and puppeteer-core 26 with a pinned headless Chrome. | Medium | Easy |
| ENG-04 | Build the binary with `node --build-sea` on Node 26 for six targets. Ship it inside Python wheels. Let Go install it by a hash that the Go module holds. | Medium | Easy |
| ENG-05 | Admit a runtime dependency only through a written checklist. Pin all versions exactly. Wait 7 days for each new release, except for security fixes. | High | Easy |
| ENG-06 | Use pnpm 12 workspaces with catalogs, `tsc` 7 for types, esbuild 0.28 for bundles, oxlint 1.97 with type-aware rules for lint, and Biome 2.6 for format. | Medium | Easy |
| ENG-07 | Give Go and Python zero runtime dependencies. Use golangci-lint 2.16 and govulncheck for Go; uv, hatchling, ruff, mypy and pytest for Python. | High | Easy |
| ENG-08 | Pin all tools and define all tasks in one `mise.toml`. CI runs the same tasks through `mise-action`. | Medium | Easy |
| ENG-09 | Use the corrected repository layout of ENG-09, with one owner role for each top-level folder and a CODEOWNERS file. | High | Easy |
| ENG-10 | Test in eight layers. Use Vitest 5, Playwright Test 1.66, `go test` and pytest. Require 95% line coverage and an 80% mutation score for the core. | Medium | Easy |
| ENG-11 | Run fast-check and Hypothesis property tests in each pull request, and 12 Jazzer.js fuzz targets each night in a private fuzz repository. | Medium | Easy |
| ENG-12 | Enforce size budgets to the byte, speed by an A/B test against the merge base, and accessibility with axe-core, in each pull request. | Medium | Easy |
| ENG-13 | Run the conformance suite through five adapters. Run the example file in each pull request, and the corpus in the merge queue and each night. | High | Easy |
| ENG-14 | Use seven workflows, one aggregate required check `ci-ok`, a merge queue, and rulesets for `main` and release tags. | High | Easy |
| ENG-15 | Harden each workflow: SHA pins that GitHub enforces, `permissions: {}` by default, no `pull_request_target`, harden-runner, zizmor and actionlint as gates. | High | Easy |
| ENG-16 | Give all published artefacts one SemVer version, separate from the `MAJOR.MINOR` format version. Use Changesets, a 6-week minor train and a 7-day advisory path. | Medium | Hard |
| ENG-17 | Publish to npm and PyPI by trusted publishing, to Go by tag, and the binary and release folder as immutable GitHub release assets with signatures and SRI hashes. | High | Hard |
| ENG-18 | Attach SBOMs and SLSA provenance to each artefact. Reach SLSA Build Level 3 by M5. Prove reproducible builds each night. Run CodeQL, Scorecard and secret scanning. | Medium | Easy |
| ENG-19 | Publish the conformance suite as a versioned archive and a read-only mirror, the schemas on GitHub Pages, and the Agent Skill as an attested zip. | Medium | Hard |
| ENG-20 | Apply one quality gate at the end of each milestone M0 to v1.1. | Medium | Easy |

**Fixes to the known inconsistencies**

| Problem | Fix |
|---|---|
| README §4.6.5 and AGT-13 say the indexer is TypeScript; 06 PKG-18 and its WS5 row say Python. | The indexer is TypeScript, `@tavola/index` (ENG-03, ENG-09). Mark the 06 text [Void]. |
| The 06 layout has `export-pptx`, `core-wasm/`, Go `assets` and `extstore`, and Python `tavola-index`. | ENG-09 removes them. Javy stays research with no folder. |
| 05 §6.12 names the indexer package `@tavola/search` and requires Node 20. | Use `@tavola/index` (README) and Node 24 or later (ENG-01). |
| 08 §5.4 shows `tavola/publish-action@v1`, tag pins and `profile: enhanced`. | Use `Obsidian-Owl/tavola/publish-action` pinned by SHA, with `profile: static` (REV-11). |
| Schema `$id` forms differ: `urn:tavola:` (01, 02, 04), `docs.tavola.example` (05), `tavola.dev` (06). | One form, set at the M0 exit (ENG-19). |
| No toolchain, no named core libraries, no test architecture, no CI or release design. | ENG-01 to ENG-20. |

## 2. Requirements covered

| Requirement, user or principle | Decisions |
|---|---|
| P1 Safe by construction; "Safe to open from anyone"; Security and platform owners | ENG-02, ENG-05, ENG-11, ENG-15, ENG-17, ENG-18 |
| P3 Agents are first-class users; Writing agents; "Check before sharing" | ENG-03, ENG-13, ENG-19 |
| P5 Browser first; U1 "renders in browsers easily and securely" | ENG-06, ENG-12, ENG-17 (release folder with SRI) |
| Retrieval agents; "Searchable by meaning"; U7 indexer and MCP server | ENG-03 |
| Extension builders; outside implementers | ENG-13, ENG-19 |
| The team codes in TypeScript, Go and Python | ENG-01, ENG-04, ENG-07, ENG-08 |
| C06 and SEC-12: a HIGH or CRITICAL engine fix ships within 7 days | ENG-05, ENG-16 |
| U10 GitHub addresses until the domain decision | ENG-17, ENG-19 |
| REV-05 one native binary; REV-13 owner roles; O12 security response process | ENG-04, ENG-09, ENG-16 |
| README §8.3 roadmap and exit criteria | ENG-20 |

## 3. Architecture view

### 3.1 CI and release pipeline

```mermaid
flowchart LR
  PR["Pull request"] --> CI["ci.yml: lint, unit, build, conformance, browser in Chromium, perf"]
  PR --> SEC["security.yml: CodeQL, dependency review"]
  CI --> OK["ci-ok (required check)"]
  SEC --> OK
  OK --> MQ["Merge queue: ci.yml with three browser engines"]
  MQ --> MAIN["main"]
  MAIN --> VER["version.yml: Version packages pull request"]
  VER --> TAG["Release tag vX.Y.Z (release managers only)"]
  TAG --> BLD["release.yml: six binaries, packages, release folder"]
  BLD --> SIGN["Sign, notarise, SHA256SUMS, SBOM, provenance"]
  SIGN --> GHR["Immutable GitHub release"]
  SIGN --> NPM["npm (trusted publishing)"]
  SIGN --> PYPI["PyPI (trusted publishing)"]
  GHR --> GO["Go tag go/vX.Y.Z after the checksum pull request"]
  NIGHT["nightly.yml: corpus, mutation, Safari, reproduce"] -.-> MAIN
```

A pull request needs one green check, `ci-ok`, plus CodeQL and the dependency review. The merge queue runs the full browser matrix. A release starts only from a protected tag. No release job reads a cache or any input from a pull request.

### 3.2 Test pyramid

```mermaid
flowchart TB
  L8["8 Manual: screen readers, each release"]
  L7["7 Performance and size budgets: each pull request"]
  L6["6 Visual and accessibility: screenshots, axe-core"]
  L5["5 Browser: three engines, three profiles, leak matrix"]
  L4["4 Security: fuzz targets, sink lint, CodeQL"]
  L3["3 Conformance: JSON cases through five adapters"]
  L2["2 Property and differential: fast-check, Hypothesis"]
  L1["1 Unit: Vitest, go test, pytest"]
  L8 --> L7 --> L6 --> L5 --> L4 --> L3 --> L2 --> L1
```

| Layer | Count at v1 (target) | Time in a pull request | Where it runs |
|---|---|---|---|
| 1 Unit | 2,500 tests | 90 s | Each pull request |
| 2 Property and differential | 120 properties, 100 runs each; 10,000 runs each night | 60 s | Each pull request, nightly |
| 3 Conformance | 1,200 cases, the example file, 50 corpus files | 3 min | Each pull request (Node, binary); merge queue (all adapters) |
| 4 Security | 12 fuzz targets; lint and CodeQL | 4 min (CodeQL) | Pull request (lint, CodeQL); nightly (fuzz) |
| 5 Browser | Display, leak and sink cases in three profiles | 8 min for each engine | Chromium in a pull request; Firefox and WebKit in the merge queue; Safari nightly |
| 6 Visual and accessibility | 150 screenshots, axe-core on each viewer case | Inside layer 5 | With layer 5 |
| 7 Budgets | 5 size budgets, 9 speed benchmarks | 4 min | Each pull request and merge group |
| 8 Manual | NVDA, VoiceOver, TalkBack pass | 1 day | Each minor release |

## 4. Decisions

### ENG-01: Build on Node 26 LTS, TypeScript 7.0, Go 1.27 and Python 3.15, and support each line until its end of life

**Context.** The binary embeds exactly one Node version, so the Node choice fixes the runtime of the CLI, LSP, indexer and PDF export. Node 26 became Active LTS on 28 October 2026 and has support until 30 April 2029. Node 24 ends on 30 April 2028, and Node 22 on 30 April 2027. TypeScript 7.0.2, the native port, is the npm `latest`; typescript-eslint 8.75 supports only TypeScript below 6.1. Go 1.27.5 and 1.26.12 are the two supported Go lines, and Python 3.10 reached its end of life in October 2026.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Node 26, TypeScript 7.0, Go 1.26 floor, Python 3.11 floor | ✅ newest security fixes; `node:sqlite` built in | ✅ | ✅ | ✅ | ✅ `--build-sea` in one step; `tsc` 10 times faster | ✅ support to 2029 |
| B. Node 24, TypeScript 6.0 | ✅ | ✅ | ✅ | ✅ | ⚠️ SEA needs postject; slow `tsc` | ⚠️ ends April 2028, 4 months after v1 |
| C. Node 22, TypeScript 6.0 (WS8 tests ran on Node 22) | ⚠️ ends April 2027, before v1 | ✅ | ✅ | ✅ | ⚠️ | ❌ |

**Decision.** Option A.

| Item | Build version | Supported range | Policy |
|---|---|---|---|
| Node (CLI, LSP, indexer, MCP, PDF, binary) | 26.15.0 | `^24.11.0 \|\| >=26.0.0` in each npm `engines` field | Support each LTS line until its end of life. Move the binary to a new LTS line within 3 months after the line becomes Active LTS. |
| Browsers | Not applicable | Current and previous major of Chromium, Firefox and Safari (BRW-08) | Output ES2022. Add no polyfills. |
| TypeScript | 7.0.2 | Published declarations work with TypeScript 5.9 or later | A smoke project with TypeScript 6.0.3 type-checks against each package. |
| ECMAScript target | ES2022 | Not applicable | Raise the target only in a package major version. |
| Go | 1.27.5 | `go 1.26` in `go.mod` | Support the two newest Go releases, as Go does. |
| Python | 3.15.3 | `requires-python = ">=3.11"` | Support each CPython line until its end of life. Test the oldest and the newest line. |

**Consequences.** Positive: one runtime with built-in SQLite, and a 2029 end of support. Negative: TypeScript 7 has no stable JavaScript compiler API, so tools that need one (typescript-eslint, ts-morph) do not work. ENG-06 avoids them.

**Confidence:** High. **Reversibility:** Easy. **Change if:** a TypeScript 7 defect blocks declaration output; then build with TypeScript 6.0.3 until a fix.

### ENG-02: Keep the core to micromark, an in-house Tavola YAML parser and precompiled ajv validators

**Context.** `@tavola/core` runs in the browser, in Node and in the binary, so each byte counts against the 120 KB `view.js` budget (BRW-04). WS8 measured micromark 4.0.3 with GFM at 17 KB gzip and `yaml` 2.9.1 at 32 KB gzip. SYN-05 defines Tavola YAML: no anchors, aliases, tags or merge keys. The viewer runs with no `'unsafe-eval'`, so no schema validator may compile code at run time. In 05 §6.1, ajv 8.20.0 checked 392 YAML bodies in 21 ms.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. micromark and GFM; in-house Tavola YAML parser (8 KB target); ajv standalone code made at build time | ✅ no eval; the YAML parser cannot read aliases or tags | ✅ CommonMark 0.31.2 exact | ✅ exact positions | ✅ about 25 KB gzip for parse | ⚠️ one parser to write and fuzz | ✅ |
| B. micromark; `yaml` 2.9.1 with strict options; ajv standalone | ⚠️ alias and tag code ships, but is off | ✅ | ✅ | ⚠️ 32 KB more | ✅ | ✅ |
| C. markdown-it 15.0.3; js-yaml 5.6.0; @cfworker/json-schema 4.1.8 (interpreter) | ⚠️ HTML-first parser | ✅ | ⚠️ weaker positions | ✅ 4.26 MB/s | ✅ | ⚠️ |
| D. An in-house Markdown parser too | ✅ | ⚠️ new CommonMark bugs | ✅ | ✅ | ❌ 8 to 12 person-weeks | ⚠️ |

**Decision.** Option A.

- Runtime dependencies of `@tavola/core`: `micromark` 4.0.3 and `micromark-extension-gfm` 3.0.0, with their `micromark-util-*` packages (all MIT, unified collective). Nothing else.
- The tree builder reads micromark events directly. It does not use `mdast-util-from-markdown`.
- The Tavola YAML parser lives in `packages/core/src/yaml/`. It accepts the SYN-05 subset and rejects all other YAML with a diagnostic.
- `tools/schema-codegen` runs ajv 8.20.0 in `standalone` mode. It bundles the ajv run-time helpers into one generated module, so `@tavola/schemas` has zero runtime dependencies.
- `tools/unicode-gen` generates the SEC-16 tables (bidi controls, tag characters, invisible characters) from the Unicode Character Database. CI regenerates them and fails on a difference.
- SHA-256 comes from Web Crypto, `crypto.subtle.digest`, in every host.

**Consequences.** Positive: the core has two direct dependencies, both from one maintainer group, and no code generation at run time. Negative: the team owns a YAML parser. ENG-11 gives it a differential fuzz target against four other YAML parsers.

**Confidence:** High. **Reversibility:** Easy, behind `parse(bytes): Tree` (BRW-03). **Change if:** EXP-06 needs a Rust parser.

### ENG-03: Use small, maintained libraries for the LSP, MCP, search and PDF, and keep native addons out of the binary

**Context.** A native addon in the one-file binary must first go to disk, which adds a write path and a platform matrix. Node 26 has `node:sqlite` with SQLite 3.54.1, FTS5 and `loadExtension` (local test). In JavaScript, a cosine search over 100,000 vectors of 384 dimensions took 45.5 ms median and 77.8 ms p95, on one core. The MCP TypeScript SDK split into packages in 2026. `@modelcontextprotocol/server` 2.5.0 has 3 dependencies; `@modelcontextprotocol/sdk` 1.32.2 has 17, with express and hono.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. vscode-languageserver; MCP server 2.5; `node:sqlite`; vectors scored in JavaScript; puppeteer-core | ✅ no native addon; 3 MCP dependencies | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. As A, with better-sqlite3 13.2 and sqlite-vec 0.1.9 | ⚠️ two native libraries on disk | ✅ | ✅ | ✅ faster above 100,000 chunks | ⚠️ six platform builds | ⚠️ sqlite-vec is pre-1.0 |
| C. MCP SDK 1.32 and playwright-core 1.66 | ⚠️ 17 MCP dependencies; HTTP server code ships unused | ✅ | ✅ | ✅ | ⚠️ 4.25 MB browser driver bundle | ✅ |

**Decision.** Option A. The register below names each library.

| Need | Library and version | Licence | Reason | Rejected alternatives |
|---|---|---|---|---|
| LSP 3.17 server | `vscode-languageserver` 11.0.2, `vscode-languageserver-textdocument` 1.0.16 | MIT | Reference implementation; one dependency | An in-house JSON-RPC layer; Volar |
| MCP server over standard I/O | `@modelcontextprotocol/server` 2.5.0 | Apache-2.0 | Three dependencies: `core`, `zod` 4, `@opentelemetry/api` | SDK 1.32.2 (17 dependencies) |
| Full-text search | `node:sqlite` (Node 26) | MIT; SQLite is public domain | FTS5 built in; no addon | better-sqlite3 13.2.0 |
| Vector search | Float32 BLOB column; cosine in JavaScript; behind a `VectorStore` interface | Not applicable | 77.8 ms p95 at 100,000 chunks, within the 200 ms target | sqlite-vec 0.1.9 (keep for more than 100,000 chunks) |
| PDF and pre-render driver | `puppeteer-core` 26.1.0 | Apache-2.0 | 0.99 MB bundle; tagged PDF and outline options | playwright-core 1.66.0 (4.25 MB bundle); an in-house CDP client |
| Chromium for PDF and pre-render | Chrome for Testing `chrome-headless-shell`, version and SHA-256 in `tavola-release.json` | BSD-3-Clause | `tavola browser install` fetches it ahead of time; `--chrome PATH` uses a local Chrome | Chromium inside the binary (150 MB more) |
| Embedding runtime | Chosen with the model (O7, M1). Constraint: no native addon. | MIT for `onnxruntime-web` 1.31 | Wasm runs inside the SEA | `onnxruntime-node` (native addon) |
| CLI arguments | `node:util` `parseArgs` | MIT | Built in | commander, yargs |

**Consequences.** Positive: the binary holds only JavaScript and the Node runtime. Negative: the vector scan is linear, so the reference indexer stays at 100,000 chunks (AGT-13 already says so).

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** the O7 model needs a native runtime, or the corpus passes 100,000 chunks. Then load sqlite-vec from a hashed file in the cache folder.

### ENG-04: Build the binary as a Node 26 SEA for six targets; ship it in Python wheels; let Go install it by a pinned hash

**Context.** REV-05 chose one native binary, a Node SEA, for the Go and Python wrappers. A local test built a SEA with `node --build-sea` from an ES module. The module used `node:sqlite` FTS5 and answered JSON lines. The file was 152,977,024 bytes, and 47,954,174 bytes in a deflate zip, the wheel format. It started in 31.9 ms (median), answered a request in 0.05 ms, and two builds had the same SHA-256.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Node 26 SEA (`--build-sea`) | ✅ same V8 as the CLI tests | ✅ | ✅ same output as npm | ✅ 32 ms start | ✅ tested | ✅ Node project feature |
| B. `bun build --compile` | ⚠️ a second JavaScript engine (JavaScriptCore) | ✅ | ⚠️ engine differences in regular expressions and Unicode | ✅ | ⚠️ `node:sqlite` parity unknown | ⚠️ |
| C. `deno compile` | ✅ | ✅ | ⚠️ npm compatibility layer | ✅ | ⚠️ | ⚠️ |
| D. Javy WebAssembly on wazero and wasmtime | ✅ | ✅ | ✅ | ❌ 15.5 times slower parse (REV-05) | ⚠️ | ✅ |

**Decision.** Option A.

| Item | Rule |
|---|---|
| Targets | `linux-x64`, `linux-arm64` (glibc 2.28 or later), `darwin-arm64`, `darwin-x64`, `win32-x64`, `win32-arm64`. musl in 1.x. |
| Base | The official Node 26 binary. The build checks it against `SHASUMS256.txt` and the Node release key. |
| SEA configuration | `mainFormat: "module"`, `useCodeCache: false`, `useSnapshot: false`, `disableExperimentalSEAWarning: true`. These keep the build reproducible. |
| Post-processing | Do not run `strip`: it destroyed the SEA blob in the local test. |
| Protocol | `tavola serve --stdio`: one JSON request and one JSON response per line (06 §"Core interface and Wasm host protocol"). A wrapper keeps one process open. |
| Python | One wheel for each target, tagged `py3-none-<platform>`, with the binary at `tavola/_bin/tavola`. About 48 MB for each wheel. |
| Go | The module holds no binary. `tavola.Open()` looks for `TAVOLA_BIN`, then `tavola` on `PATH`. It requires the same `MAJOR.MINOR` from `tavola version --json`. |
| Go install | `go run github.com/Obsidian-Owl/tavola/go/cmd/tavola-install@vX.Y.Z` downloads the release asset. It checks the SHA-256 that the module source holds. `sum.golang.org` logs that source. |

**Consequences.** Positive: one engine, one output, in every host. Negative: the binary is 153 MB, and Go users need one extra install step. A Go module with an embedded binary for each platform fits the 500 MiB proxy limit. But each `go mod download` would move 153 MB, so ENG-04 rejects it.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** X-ENG-1 finds that macOS notarisation rejects the SEA with the V8 JIT entitlements.

### ENG-05: Admit runtime dependencies through a checklist, pin every version, and wait 7 days for each new release

**Context.** Worms in npm packages, such as the "Mini Shai-Hulud" update that 04 cites, spread through new releases within hours. A hash pin and a release age stop most of them. C06 and SEC-12 require a HIGH or CRITICAL engine fix within 7 days, so a fixed wait cannot apply to security fixes. In a local test, pnpm 12.29.0 accepted `minimumReleaseAge`, `trustPolicy`, `strictDepBuilds` and `blockExoticSubdeps`.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Checklist; exact pins; 7-day release age; Renovate; security bypass | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. Dependabot version updates with `cooldown` | ✅ | ✅ | ✅ | ✅ | ⚠️ weaker monorepo groups; no pnpm catalogs | ✅ |
| C. Vendor the source of each dependency | ✅ | ✅ | ✅ | ✅ | ❌ manual merges of upstream fixes | ⚠️ |
| D. Version ranges with a lockfile only | ⚠️ any new version can enter | ✅ | ✅ | ✅ | ✅ | ⚠️ |

**Decision.** Option A.

A runtime dependency is a package that ships in an npm `dependencies` field, the binary, a wheel or the release folder. To admit one:

1. Open an issue with the "Dependency admission" template. The core lead and the security lead approve it.
2. Check the licence. Allow MIT, ISC, 0BSD, BSD-2-Clause, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0 and MPL-2.0 (unmodified files only). Reject GPL, LGPL, AGPL and SSPL.
3. Show the need: the code would cost more than 200 lines, or it implements a standard.
4. Check health. Require a release in the last 12 months or a frozen specification, and an organisation or two maintainers. Require no open HIGH advisory, and an OpenSSF Scorecard of 5.0 or more where one exists.
5. Check weight: it fits the chunk budget; it adds 10 or fewer packages to a Node host, and none to `@tavola/core`.
6. Reject install scripts. pnpm `strictDepBuilds: true` fails the install if a script tries to run.
7. Record the package in `docs/dependencies.md` with its owner role. Review each entry each year.

Pins and updates:

- Exact versions through pnpm catalogs; `pnpm-lock.yaml`, `go.sum` and `uv.lock` in Git; `--frozen-lockfile` in CI; actions pinned by full SHA.
- pnpm: `minimumReleaseAge: 10080` (7 days), `trustPolicy: no-downgrade`, `blockExoticSubdeps: true`.
- Renovate (the hosted GitHub app) with `minimumReleaseAge: "7 days"`. A vulnerability update skips the wait and the schedule. Section 5.3 gives the configuration.
- Dependabot alerts stay on. Dependabot pull requests stay off, so that only one bot opens update pull requests.

**Consequences.** Positive: a malicious release must survive 7 days of public review before it can enter. Negative: normal updates arrive one week late.

**Confidence:** High. **Reversibility:** Easy. **Change if:** a fix outside the security path needs to ship in less than 7 days. Then a maintainer pins it by hand, and the security lead reviews it.

### ENG-06: Use pnpm workspaces, `tsc` 7, esbuild, oxlint with type-aware rules, and the Biome formatter

**Context.** The TypeScript workspace has 12 packages, a browser release folder, a binary input file and the Agent Skill script. The security rules in BRW-02 need lint rules that ban HTML sinks, and the core needs rules that ban I/O. A local test ran oxlint 1.97.0 with `--type-aware` (oxlint-tsgolint 7.0.2009, built on TypeScript 7) and `eslint-plugin-no-unsanitized` 4.1.5 as a JavaScript plugin. It reported `innerHTML`, `insertAdjacentHTML`, `new Function`, a floating promise, a `node:fs` import and a `fetch` call.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. pnpm 12; `tsc` 7; esbuild 0.28; oxlint 1.97 with tsgolint; Biome 2.6 format | ✅ sink and I/O rules tested | ✅ | ✅ | ✅ | ✅ fast; matches TypeScript 7 | ⚠️ oxlint JavaScript plugins are newer than ESLint |
| B. npm 11 workspaces; `tsc` 6; Rolldown 1.5 or Vite 8; ESLint 10 with typescript-eslint 8.75; Prettier 3.10 | ✅ | ✅ | ✅ | ✅ | ⚠️ no catalogs; type-aware lint blocks TypeScript 7 | ✅ |
| C. Bun for install, bundle and test | ⚠️ | ✅ | ✅ | ✅ | ⚠️ one tool, but a second engine | ⚠️ |

**Decision.** Option A.

| Concern | Tool and version | Rule |
|---|---|---|
| Package manager and workspaces | pnpm 12.29.0 | `packageManager` field; catalogs for shared versions; `workspace:*` for internal links |
| Types and declarations | TypeScript 7.0.2, `tsc -b` | Project references; `isolatedDeclarations`, `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax` (tested with `tsc` 7) |
| Library output | `tsc` | Unbundled ESM with `.d.ts` and source maps; an `exports` map; `"sideEffects": false`; no CommonJS build |
| Bundles | esbuild 0.28.2 | The release folder (ESM, `splitting`, `target: es2022`, metafile for budgets); the binary input; `scripts/tavola-check.mjs` in the skill |
| Lint | oxlint 1.97.0 with `oxlint-tsgolint` 7.0.2009 and `eslint-plugin-no-unsanitized` 4.1.5 | Section 5.6 gives the core and renderer rules |
| Format | Biome 2.6.10, formatter only | TypeScript, JavaScript, JSON and CSS. No formatter touches `*.md`. From M2, `tavola fmt --check` checks `*.tavola.md`. |
| Package checks | publint 0.3.25, `@arethetypeswrong/cli` 0.18.5, knip 6.55.0 | Each pull request |
| Licence of each path | REUSE 3.3 (`reuse lint`) | CC BY 4.0 for `spec/`, CC0 for `conformance/cases/`, Apache-2.0 for code (PKG-16) |

**Consequences.** Positive: one fast type checker and linter, with the security rules as code. Negative: no tool may need the TypeScript JavaScript API until TypeScript 7 publishes one.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** an oxlint plugin defect hides a sink rule; then run ESLint 10 with the same plugin on `packages/view` only.

### ENG-07: Give Go and Python zero runtime dependencies, and use the standard tools of each language

**Context.** After REV-05, each wrapper only starts the binary and moves JSON lines. Each wrapper has fewer than 1,000 lines. Its users install it into their own dependency tree, so each dependency is a cost to them. Ruff 0.17.7, mypy 2.4.1, pytest 9.2.0, uv 0.13.14 and golangci-lint 2.16.0 are the current releases.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Go standard library and golangci-lint; Python with uv, hatchling, ruff, mypy, pytest | ✅ zero runtime dependencies | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. Go with gRPC and protobuf; Python with Poetry, black, flake8 | ⚠️ more code to audit | ✅ | ✅ | ✅ | ⚠️ | ✅ |
| C. cgo bindings to libnode; a Python C extension | ⚠️ memory-unsafe glue | ✅ | ✅ | ✅ | ❌ | ⚠️ |

**Decision.** Option A.

| Concern | Go | Python |
|---|---|---|
| Layout | One module, `github.com/Obsidian-Owl/tavola/go`, in `go/` | One package, `tavola`, in `python/src/tavola/` |
| Runtime dependencies | None (`encoding/json`, `os/exec`) | None |
| Build | `go build`; `toolchain go1.27.5` | uv 0.13.14 workspace; hatchling 1.33.0 with a build hook that adds the binary and sets the platform tag |
| Format and lint | `gofmt`; golangci-lint 2.16.0 with `govet`, `staticcheck`, `errcheck`, `gosec`, `revive` | ruff 0.17.7: rules `E`, `F`, `I`, `B`, `UP`, `S`, `ANN`, `RUF`; `ruff format` |
| Types | Compiler | mypy 2.4.1 `--strict`; `py.typed` |
| Tests | `go test -race -shuffle=on`; native fuzz | pytest 9.2.0, Hypothesis 6.173.2, pytest-cov 7.1.0 |
| Vulnerabilities | govulncheck (golang.org/x/vuln 1.11.0) | pip-audit 2.10.1 on `uv.lock` |

**Consequences.** Positive: the wrappers add no third-party code to a user's tree. Negative: none known.

**Confidence:** High. **Reversibility:** Easy. **Change if:** mypy lags a new Python release by more than 3 months; then use ty 1.4 or pyright.

### ENG-08: Pin all tools and define all tasks in one `mise.toml`

**Context.** A contributor needs Node, pnpm, Go, Python, uv and five lint tools at exact versions. CI must run the same versions, or a pass in CI means nothing on a laptop. For TypeScript, pnpm already orders the packages by their dependency graph.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. mise 2026.12: tool pins and tasks in one file; `mise-action` in CI | ✅ checksum and provenance checks on downloads | ✅ | ✅ agents run one command | ✅ | ✅ one file | ✅ |
| B. Make with asdf | ✅ | ✅ | ✅ | ⚠️ Windows support is weak | ✅ | ✅ |
| C. just with separate setup actions | ✅ | ✅ | ✅ | ✅ | ⚠️ two places for versions | ✅ |
| D. Nx 24 or Turborepo 2.11 | ✅ | ✅ | ✅ | ✅ remote cache | ⚠️ weak Go and Python support | ⚠️ |

**Decision.** Option A. Section 5.5 gives the file. Each task calls `pnpm -r`, `go` or `uv`. Add Turborepo only if the pull request time misses its target in ENG-14.

**Consequences.** Positive: `mise run ci` on a laptop reproduces the CI result. Negative: one more tool to install; `mise` is a single binary.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** `mise-action` cannot meet the egress rule of ENG-15.

### ENG-09: Use one repository with a top folder for each language, an owner role for each folder, and CODEOWNERS

**Context.** The 06 layout put all code in `packages/ts`, `packages/go` and `packages/py`. Each language tool wants its own root: pnpm globs, the Go module path and the uv workspace. The 06 layout also has `export-pptx` (void by U2), `core-wasm/` (research after REV-05), and Go and Python packages that REV-05 removed. REV-13 asks for owner roles.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One repository; `packages/` for TypeScript, `go/`, `python/` | ✅ one review for a change across hosts | ✅ | ✅ | ✅ | ✅ each tool at its natural root | ✅ |
| B. The 06 layout, `packages/ts`, `packages/go`, `packages/py` | ✅ | ✅ | ✅ | ✅ | ⚠️ Go module path `.../packages/go` | ✅ |
| C. One repository for each language | ✅ | ✅ | ⚠️ version skew | ✅ | ❌ three CI systems | ✅ |

**Decision.** Option A, with this tree.

```text
tavola/
├── .github/            Workflows, CODEOWNERS, issue templates, rulesets as JSON         security lead
├── spec/               Specification as Tavola files; registry/; iana/                   specification editor
├── schemas/            JSON Schemas 2020-12, the one source for all hosts                specification editor
├── conformance/
│   ├── cases/AREA/     Extracted and hand-written JSON cases (CC0)                       core lead
│   ├── files/          Byte-exact inputs and assets                                       core lead
│   ├── browser/        Playwright specs: profiles, leak matrix, visual, axe-core         renderer lead
│   ├── corpus/         50 or more real documents                                          agent tools lead
│   └── results/        Generated results for each implementation                         core lead
├── examples/           quarterly-review.tavola.md, the must-pass case                    specification editor
├── packages/           TypeScript workspace
│   ├── core/  assets/  schemas/  cli/                                                     core lead
│   ├── view/  chart/  diagram/  exthost/  export-pdf/                                     renderer lead
│   └── lsp/  index/  vscode/                                                              agent tools lead
├── go/                 Go module: tavola, cmd/tavola-install, internal/proto            core lead
├── python/             Python package tavola (src layout), tests                         core lead
├── extensions/         Contract schemas, scene schema, two sample extensions (M4)        renderer lead
├── skill/tavola/       Agent Skill (05 §6.7)                                              agent tools lead
├── publish-action/     Composite action for M3 pre-render (BRW-08 `static`)              renderer lead
├── tools/              spec-extract, conformance harness, schema-codegen, unicode-gen,   core lead
│                       fuzz/, bench/, release/, lint-rules/
├── rfcs/               NNNN-title.md                                                      specification editor
├── governance/         GOVERNANCE.md, TRADEMARKS.md                                       specification editor
├── docs/               Architecture, guides, site source for GitHub Pages                specification editor
├── LICENSES/           Apache-2.0, CC-BY-4.0, CC0-1.0 (REUSE)                            specification editor
└── (root files)        README.md, SECURITY.md, CONTRIBUTING.md, CODE_OF_CONDUCT.md, LICENSE,
                        mise.toml, package.json, pnpm-workspace.yaml, pnpm-lock.yaml,
                        pyproject.toml, uv.lock, tsconfig.base.json, biome.json,
                        .oxlintrc.json, renovate.json, REUSE.toml
```

| Removed from the 06 layout | Reason |
|---|---|
| `packages/ts/export-pptx` | User decision U2 |
| `core-wasm/` | REV-05: Javy is research. Research code lives on a branch, not in `main`. |
| Go `assets`, `extstore` | REV-05 (the binary reads assets) and REV-11 (extension distribution in 1.x) |
| Python `tavola-index` | AGT-13 and README §4.6.5: the indexer is TypeScript |

`packages/vscode` is a thin LSP client for VS Code and Open VSX. It ships in M2 only if the agent tools lead confirms the scope. Section 5.4 gives the CODEOWNERS file.

**Consequences.** Positive: each folder has one accountable role, and GitHub asks that role for review. Negative: five teams to keep staffed.

**Confidence:** High. **Reversibility:** Easy. **Change if:** CI for each pull request takes more than 30 minutes (PKG-20).

### ENG-10: Test in eight layers, with one framework for each language and coverage and mutation targets for the core

**Context.** The conformance design in 06 and 08 is strong, but it says nothing about unit tests, coverage or mutation scores. The core holds every safety decision of the text layer. A line covered by a test is not a line checked by a test, so coverage alone is weak. Stryker 10.1.1 runs mutation tests on Vitest.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Vitest 5 for unit and DOM units; Playwright Test 1.66 for browser layers; coverage and mutation targets | ✅ | ✅ | ✅ | ✅ | ✅ one runner for Node and browser units | ✅ |
| B. Node test runner and c8; Playwright | ✅ | ✅ | ✅ | ✅ | ⚠️ no browser mode; weaker watch mode | ✅ |
| C. Jest and Cypress | ✅ | ✅ | ✅ | ✅ | ⚠️ slow ESM support; Cypress has no WebKit | ⚠️ |

**Decision.** Option A.

| Layer | TypeScript | Go | Python |
|---|---|---|---|
| Unit | Vitest 5.1.2; browser mode with `@vitest/browser-playwright` for DOM units in `@tavola/view` | `testing`, `-race` | pytest 9.2.0 |
| Property | fast-check 4.11.0 | Fuzz seeds as unit tests | Hypothesis 6.173.2 |
| Conformance | `tools/conformance` harness | Adapter `go/cmd/tavola-conformance-adapter` | Adapter `python -m tavola.conformance_adapter` |
| Browser, visual, accessibility | Playwright Test 1.66.0; `@axe-core/playwright` 4.14.1 | Not applicable | Not applicable |
| Fuzz | Jazzer.js 4.0.0 | `go test -fuzz` | Hypothesis |
| Mutation | Stryker 10.1.1, Vitest runner | Not applicable | Not applicable |
| Benchmarks | tinybench 6.2.5 | `testing.B` | Not applicable |
| Coverage | `@vitest/coverage-v8` | `go test -cover` | coverage 7.18.0 |

| Package | Lines | Branches | Mutation score (M2, then M5) |
|---|---|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | 95% | 90% | 80%, then 85% |
| `@tavola/view`, `chart`, `diagram`, `exthost` | 85% | 80% | Not measured |
| `cli`, `lsp`, `index`, `export-pdf` | 80% | 75% | Not measured |
| Go wrapper | 85% | Not measured | Not measured |
| Python wrapper | 90% | 85% | Not measured |

Rules:

- A pull request may not lower the coverage of a package by more than 0.5 percentage points.
- Stryker runs in incremental mode on the changed core files in each pull request, with a 10-minute limit. A full run happens each Sunday.
- Tests are hermetic. A setup file fails any test that opens a socket or calls `fetch`.
- The conformance suite holds the expected trees. Only CLI text output may use Vitest snapshots.

**Consequences.** Positive: the core tests must detect changes, not only run code. Negative: mutation tests cost about 40 runner minutes each week.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** the M2 mutation score stays below 70% after two weeks of work; then target the safety stages only.

### ENG-11: Run property tests in each pull request and Jazzer.js fuzz targets each night, in a private fuzz repository

**Context.** The core parses hostile bytes in every host. Each Tavola grammar is a fuzz target: the split, the YAML subset, the asset section, the signature line and the fragments. EXP-18 asks whether generic YAML tools read Tavola YAML with the same values. Artefacts and logs of a public repository are public, so a crash input in a public run discloses the defect.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. fast-check in each pull request; Jazzer.js each night in a private repository; OSS-Fuzz after v1 | ✅ crash inputs stay private | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. ClusterFuzzLite or OSS-Fuzz from M1 | ✅ | ✅ | ✅ | ✅ | ⚠️ OSS-Fuzz admits projects with users | ✅ |
| C. fast-check only | ⚠️ no coverage guidance | ✅ | ✅ | ✅ | ✅ | ⚠️ |

**Decision.** Option A.

| # | Target | Invariant or oracle | Engine |
|---|---|---|---|
| F1 | `split(bytes)` | No exception; ranges cover the file in order | Jazzer.js, fast-check |
| F2 | `parse(bytes)` | No exception; linear time; tree positions inside the file | Jazzer.js, fast-check |
| F3 | Tavola YAML subset | Same JSON value as `yaml` 2.9.1, ruamel.yaml, goccy/go-yaml and PyYAML for each canonical input (EXP-18) | fast-check, Hypothesis, Go fuzz |
| F4 | Asset section and base64 | A bad line never yields an asset; hashes match | Jazzer.js |
| F5 | Fence repair (AGT-06) | The result parses with no open fence and no new diagnostic | fast-check |
| F6 | Canonical writer | `parse(write(tree))` equals `tree` | fast-check |
| F7 | CSV dataset parser | No exception; row count limit holds (SEC-17) | Jazzer.js |
| F8 | Link and URL classifier (SEC-05) | No `javascript:` or `data:` link survives | Jazzer.js |
| F9 | Scene checker for Mermaid and Vega output | No element or attribute outside the allowlist | Jazzer.js |
| F10 | Signature line grammar (REV-03) | Accept only the strict grammar | Jazzer.js |
| F11 | Fragment and citation parser (`:~:text=`, `:~:tavola-row=`) | No exception; round trip | fast-check |
| F12 | Standard I/O protocol of the binary | A bad line yields an error response; the process stays alive | Go fuzz |

- Differential: micromark against commonmark.js 0.31.2 on the 652 CommonMark examples and the GFM examples, by HTML output.
- Pull requests: 100 runs of each property, with a fixed seed in the log.
- Night: three targets for 20 minutes each, in rotation, in the private repository `Obsidian-Owl/tavola-fuzz`. It pulls `main` and keeps the grown corpus.
- A crash opens a private issue there and a draft security advisory. The security lead moves the minimal input into `conformance/cases/` after the fix.
- After v1, apply to OSS-Fuzz, which runs JavaScript through Jazzer.js.

**Consequences.** Positive: each grammar has a fuzz target before M2. Negative: the private repository uses about 1,800 runner minutes each month, near the 2,000-minute free limit for organisations.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** the free minutes run out; then fuzz on one self-hosted runner.

### ENG-12: Enforce size budgets to the byte, speed by an A/B test, and accessibility with axe-core, in each pull request

**Context.** BRW-04 sets chunk budgets, and BRW-08 fails a pull request at 1 KB over. README §2.4 and 05 §6.1 set speed targets on a 2024 laptop. A GitHub runner is not that laptop, and the noise of a shared runner is about 5% to 10%. Absolute timings on CI are thus unreliable, but a comparison inside one job is fair.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Sizes from the esbuild metafile; A/B speed against the merge base in one job; absolute budgets each night with a calibration factor | ✅ | ✅ | ✅ | ✅ catches each regression | ✅ | ✅ |
| B. CodSpeed (instruction counts) | ✅ | ✅ | ✅ | ✅ stable numbers | ⚠️ an outside service with repository access | ⚠️ |
| C. Absolute timings in each pull request | ✅ | ✅ | ✅ | ⚠️ false failures | ✅ | ⚠️ |

**Decision.** Option A.

| Budget | Limit | Source | When |
|---|---|---|---|
| `view.js` gzip | 120 KB; warn above 90 KB | BRW-04 | Each pull request |
| `chart.js`, `diagram.js` gzip | 300 KB each | BRW-04 | Each pull request |
| `exthost.js` gzip | 40 KB | BRW-04 | Each pull request |
| `tavola-viewer.html` gzip | 900 KB | BRW-04 | Each pull request |
| Speed regression | Median of 30 samples no more than 10% slower than the merge base; one automatic rerun | ENG-12 | Each pull request and merge group |
| CLI check, one 20 KB file | 50 ms | 05 §6.1 | Nightly, calibrated |
| Core parse, 50 KB file | 150 ms on the reference laptop | README §2.4 | Nightly, calibrated |
| LSP after an edit, 1 MB file | 100 ms at p95 | 05 §6.1 | Nightly |
| Indexer query, 100,000 chunks | 200 ms at p95 | 05 §6.12 | Nightly |
| First render, 50 KB prose and 50 KB tables | 150 ms; 400 ms with 4 times CPU throttle (phone profile) | PKG-19, BRW-08 | Merge queue, Chromium |
| Binary cold start | 100 ms (measured 32 ms) | ENG-04 | Nightly |
| Accessibility | axe-core: zero serious or critical issues | README §2.4 | Each pull request, each viewer case |
| Visual | Pixel difference under 0.5% for each engine | BRW-08 | Merge queue |

- The calibration factor is the ratio of the reference laptop to `ubuntu-24.04` on the EXP-06 benchmark. The specification editor records it in M0.
- Visual tests run in the Playwright container image `mcr.microsoft.com/playwright:v1.66.0-noble`, pinned by digest, so that fonts stay fixed.

**Consequences.** Positive: a regression fails the pull request that causes it. Negative: the absolute budgets show up one night late.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** X-ENG-8 finds a false failure rate above 2%.

### ENG-13: Run the conformance suite through five adapters, the example file in each pull request, and the corpus in the merge queue

**Context.** A conformance claim needs 100% of the required tests (PKG-15). The example file is a must-pass case for every class (REV-04). The binary is the only path that Go and Python use, so the suite must run through it, not only through Node. Outside implementers need a way in that needs no TypeScript.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One harness; adapters speak JSON lines on standard I/O; Node in process for speed | ✅ every host tested | ✅ | ✅ | ✅ | ✅ one protocol, the binary protocol | ✅ any language can join |
| B. One test suite for each host, in its own framework | ✅ | ✅ | ⚠️ drift | ✅ | ❌ | ⚠️ |
| C. Node only; trust the binary | ❌ untested path for Go and Python | ✅ | ⚠️ | ✅ | ✅ | ⚠️ |

**Decision.** Option A. `tavola conformance run --adapter "<command>" --classes parser,validator` runs the cases.

| Run | Pull request | Merge queue | Nightly | Release |
|---|---|---|---|---|
| Node adapter (in process) | All cases | All cases | All cases | All cases |
| Binary adapter, `linux-x64` | All cases | All cases | All six targets | All six targets |
| Go and Python adapters | Parser cases | All cases | All cases | All cases |
| Browser adapter (Playwright) | Chromium | Chromium, Firefox, WebKit | Plus Safari on `macos-15` | Three engines |
| Example file | Yes | Yes | Yes | Yes |
| Corpus (50 or more files) | Only when `packages/core` changes | Yes | Yes | Yes |
| Requirement coverage (each BCP 14 requirement has a case) | Yes | Yes | Not applicable | Yes |

The harness writes `conformance/results/<implementation>/<version>.json`. The Pages site shows them as one table (PKG-14).

**Consequences.** Positive: Go and Python results come from the same cases as the browser results. Negative: the merge queue runs the suite five times, about 6 minutes in parallel jobs.

**Confidence:** High. **Reversibility:** Easy. **Change if:** an outside implementer cannot write an adapter in one day.

### ENG-14: Use seven workflows, one aggregate required check, a merge queue and rulesets

**Context.** GitHub rulesets name required checks by job name, and a matrix job has one name for each matrix cell. An aggregate job keeps the ruleset stable when the matrix changes. The merge queue tests each change on top of the latest `main`. Thus two green pull requests that conflict cannot both reach `main`. GitHub offers `ubuntu-24.04`, `ubuntu-24.04-arm`, `macos-15`, `macos-15-intel`, `windows-2025` and `windows-11-arm` runners to public repositories.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Rulesets; merge queue; one aggregate check; full matrix only in the queue | ✅ | ✅ | ✅ | ✅ fast pull request feedback | ✅ | ✅ |
| B. Classic branch protection; each job required; full matrix on each pull request | ✅ | ✅ | ✅ | ⚠️ 25 minutes for each push | ⚠️ ruleset edits for each matrix change | ⚠️ |
| C. No merge queue | ⚠️ `main` can break between merges | ✅ | ✅ | ✅ | ✅ | ⚠️ |

**Decision.** Option A.

| Workflow | Triggers | Jobs, in order |
|---|---|---|
| `ci.yml` | `pull_request`, `merge_group`, `push` to `main` | `lint`, `unit` (6 cells), `build` → `conformance`, `browser`, `perf` → `ci-ok` (section 5.1) |
| `security.yml` | `pull_request`, `push` to `main`, weekly | CodeQL for `javascript-typescript`, `go`, `python` and `actions`, with `security-extended`; `dependency-review` on pull requests |
| `nightly.yml` | Schedule 02:17 UTC | Binaries for six targets; wrappers on each OS; corpus; full mutation (Sunday); Safari run; reproducibility check; OSV-Scanner; absolute budgets |
| `scorecard.yml` | `push` to `main`, weekly, `branch_protection_rule` | OpenSSF Scorecard 2.6.0, results to code scanning |
| `version.yml` | `push` to `main` | Changesets opens or updates the "Version packages" pull request, with a GitHub App token |
| `release.yml` | Push of a tag `v*` | Section 5.2 |
| `pages.yml` | `push` to `main` (paths `docs/`, `schemas/`, `conformance/results/`) | Build and deploy GitHub Pages |

| Ruleset on `main` | Setting |
|---|---|
| Pull request | Required; 1 approval; code owner review required; dismiss stale approvals; approval of the last push by another person; all conversations resolved |
| Required checks | `ci-ok`; `CodeQL` analyse jobs; `dependency-review` |
| Merge queue | Required; squash merge; up to 5 pull requests in a group; 5 minutes maximum wait; 45-minute check timeout |
| History | Linear; signed commits; no force push; no deletion |
| Bypass | None. Release managers have no bypass. |
| Tag ruleset `v*`, `go/v*` | Only the release managers team may create; no update; no deletion |
| Repository | Immutable releases on; secret scanning and push protection on; private vulnerability reporting on |

| Target | Value |
|---|---|
| Pull request, push to `ci-ok` | p90 12 minutes or less |
| Merge queue group | p90 25 minutes or less |
| Nightly | 90 minutes or less |
| Release, tag to npm | 45 minutes or less, plus the notarisation wait |

Caches: `mise-action` caches the tools, and pnpm caches its store by the hash of `pnpm-lock.yaml`. GitHub scopes a cache that a pull request writes to that pull request. `release.yml` and `nightly.yml` use no cache.

**Consequences.** Positive: one stable required check, and `main` stays green. Negative: Firefox and WebKit failures show up in the queue, not in the pull request. A label `full-matrix` runs them early.

**Confidence:** High. **Reversibility:** Easy. **Change if:** the queue fails more than 10% of groups for engine-only defects.

### ENG-15: Harden each workflow, and make the controls checks that fail

**Context.** An attacker who controls a workflow can publish to npm and PyPI, so the workflows are part of the trusted base. Two common attacks are a moved tag on a third-party action and `pull_request_target` with fork code. Others are script injection through `${{ }}` expressions, cache poisoning and stolen long-lived tokens. REV-07 already bans `pull_request_target` for the publish action. GitHub can enforce full-SHA pins for actions at the organisation level.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Controls as gates: SHA pins enforced, zizmor and actionlint required, harden-runner, OIDC only | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| B. The same controls as written guidance only | ⚠️ drift | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| C. Self-hosted runners for every job | ⚠️ persistent hosts | ✅ | ✅ | ✅ | ❌ | ⚠️ |

**Decision.** Option A.

| Control | Enforced by |
|---|---|
| Each `uses:` has a full commit SHA and a version comment | Organisation actions policy "require SHA"; zizmor `unpinned-uses` |
| Allowed actions: GitHub-owned and a named list only | Organisation actions policy |
| `permissions: {}` at the top; least privilege in each job | zizmor `excessive-permissions` |
| `persist-credentials: false` on each checkout | zizmor `artipacked` |
| No `pull_request_target` and no `workflow_run` from forks | zizmor `dangerous-triggers` |
| No `${{ }}` expression inside `run:`; values pass through `env:` | zizmor `template-injection` |
| Fork pull requests: approval before the first run; no secrets; read-only token | Repository settings |
| No long-lived publish tokens; npm and PyPI by OIDC | Trusted publisher settings; no `NPM_TOKEN` secret exists |
| Code signature secrets only in environment `release-signing`, which needs 2 approvals from release managers | Environment protection |
| Egress control: `audit` in M0; `block` with an allow-list from M1 | `step-security/harden-runner` 2.24.0 |
| No cache in release workflows | zizmor `cache-poisoning` |
| `.github/` changes need the security lead | CODEOWNERS |
| Workflow lint | actionlint 1.7.12 and zizmor 1.33.1 in the `lint` job |
| The bot that opens version pull requests | A GitHub App with `contents` and `pull_requests` write on this repository only |

The two workflows in sections 5.1 and 5.2 pass actionlint 1.7.12 and zizmor 1.33.1 with the `pedantic` persona and no findings.

**Consequences.** Positive: each control fails a pull request when someone removes it. Negative: each action update needs a SHA; Renovate writes it.

**Confidence:** High. **Reversibility:** Easy. **Change if:** GitHub immutable actions make SHA pins redundant.

### ENG-16: Give all artefacts one SemVer version, use Changesets, run a 6-week minor train, and fix advisories within 7 days

**Context.** The format has a `MAJOR.MINOR` version in the file (PKG-07), and at most two format minors each year (PKG-17). Packages change more often than the format. The Go and Python wrappers must match the binary they start, and the binary holds the CLI, LSP and indexer. C06 gives 7 days for a HIGH or CRITICAL engine fix, and O12 asks for the response process.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. One lockstep version for all artefacts; Changesets 3.2 `fixed` group; 6-week trains | ✅ one version to patch | ✅ | ✅ wrappers match the binary | ✅ one number for users | ✅ | ✅ |
| B. Independent package versions with Changesets | ✅ | ✅ | ⚠️ a version matrix for wrappers | ⚠️ | ⚠️ | ✅ |
| C. release-please 17 from conventional commits | ✅ | ✅ | ✅ | ⚠️ changelog from commit titles | ✅ | ✅ |

**Decision.** Option A.

| Rule | Detail |
|---|---|
| Format version | `MAJOR.MINOR`, in the file and in `@tavola/core` `formatVersions` |
| Package version | SemVer 2.0.0, `X.Y.Z`, the same for npm `@tavola/*`, PyPI `tavola`, the Go module (tag `go/vX.Y.Z`), the binary, the release folder and the Agent Skill |
| Major | An API change that breaks callers, or the end of support for a format major |
| Minor | A new feature, or support for a new format minor |
| Patch | Fixes only |
| Before v1 | `0.Y.Z` from M1; `1.0.0-rc.N` in M5; `1.0.0` at v1 |
| Pre-release mapping | npm `1.0.0-rc.1` with dist-tag `next`; PyPI `1.0.0rc1`; Go `go/v1.0.0-rc.1` |
| Changelog | Each pull request adds a Changesets file, or carries the label `no-changeset`. A check enforces it. The release writes `CHANGELOG.md` and the release notes. |
| Trains | A minor release every 6 weeks after v1. Patch releases when needed. |
| Support | The newest minor gets all fixes. The previous minor gets security fixes for 3 months. The previous major gets security fixes for 12 months. |

Advisory path for a HIGH or CRITICAL issue:

| Day | Step | Owner |
|---|---|---|
| 0 | A report arrives by private vulnerability reporting, or an OSV alert names an engine | Security lead |
| 0 to 2 | Triage with CVSS 4.0; open a draft GitHub security advisory; request a CVE through GitHub | Security lead |
| 2 to 5 | Fix in the temporary private fork of the advisory; add a conformance case or a leak test | Owner of the folder |
| 5 to 6 | Merge to `main` and to `release/X.Y`; tag `vX.Y.Z+1`; two release managers approve | Release managers |
| 7 | Publish the advisory; update `tavola-csp.json` hashes; list the fix in the release notes | Security lead |

**Consequences.** Positive: a user compares one number across npm, PyPI, Go and the binary. Negative: a fix in one wrapper bumps every artefact.

**Confidence:** Medium. **Reversibility:** Hard, after the first public release. **Change if:** a host needs a release cadence that the train blocks.

### ENG-17: Publish by trusted publishing and tags, and ship the binary and release folder as signed, immutable assets

**Context.** npm and PyPI accept OIDC tokens from GitHub workflows, and both record a Sigstore attestation of the build. Node 26 bundles npm 11.21.3, which supports trusted publishing. Go has no registry: the module proxy and `sum.golang.org` serve and log the tagged source. Gatekeeper on macOS and SmartScreen on Windows warn about an unsigned executable. For Windows, Azure Artifact Signing admits only some organisations, and the rules changed during 2026 (web lookup).

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Trusted publishing; immutable GitHub releases; Developer ID and notarisation; Windows code signature through SignPath Foundation | ✅ no stored tokens | ✅ | ✅ | ✅ no OS warnings | ✅ free for open source | ✅ |
| B. As A, with Azure Artifact Signing for Windows | ✅ | ✅ | ✅ | ✅ | ⚠️ eligibility unclear | ✅ |
| C. Tokens in secrets; unsigned binaries with checksums only | ❌ stolen tokens publish | ✅ | ✅ | ❌ OS warnings | ✅ | ⚠️ |

**Decision.** Option A, with B as the fallback for Windows.

| Artefact | Channel | Identity and integrity |
|---|---|---|
| `@tavola/*` npm packages | npm, environment `npm` | Trusted publishing from `release.yml`; npm adds provenance; users check with `npm audit signatures` |
| `tavola` wheels (six) | PyPI, environment `pypi` | Trusted publishing; PEP 740 attestations from `pypa/gh-action-pypi-publish`. No sdist, because a wheel without the binary has no use. |
| Go module | Tag `go/vX.Y.Z` | `sum.golang.org`. The tag follows a bot pull request that writes the binary hashes into `go/internal/release/checksums.go`. |
| Binary | GitHub release assets `tavola-X.Y.Z-<target>.tar.gz` or `.zip` | `SHA256SUMS`; SLSA provenance; macOS: Developer ID, hardened runtime, `allow-jit` and `allow-unsigned-executable-memory` entitlements, notarisation by `notarytool`; Windows: Authenticode through SignPath Foundation |
| Release folder | GitHub release asset `tavola-renderer-X.Y.Z.tar.gz`, and inside `@tavola/view` | `tavola-release.json` lists the SHA-384 SRI value of each file (section 5.7) |
| Viewer web app (M3) | GitHub Pages under `obsidian-owl.github.io/tavola/viewer/` until the domain decision | Same files as the release folder |
| VS Code client (M2, if in scope) | VS Code Marketplace and Open VSX | Publisher tokens in environment `editors` only |

- A host copies the release folder to its own origin (BRW-04). The `<script>` tag carries `integrity`. An import map `integrity` key covers the chunks in browsers that support the key.
- Homebrew, winget and a container image follow in 1.x.

**Consequences.** Positive: no stored publish token exists to steal, and each artefact has a public, verifiable build record. Negative: an Apple Developer ID costs USD 99 a year and needs a legal entity.

**Confidence:** High. **Reversibility:** Hard, because package names and identities persist. **Change if:** SignPath Foundation rejects the project; then use option B or an OV certificate in a cloud HSM.

### ENG-18: Attach SBOMs and provenance, reach SLSA Build Level 3, prove reproducible builds, and scan with CodeQL and Scorecard

**Context.** GitHub artifact attestations give SLSA v1.0 Build Level 2. A build inside a reusable workflow meets Build Level 3 (GitHub documentation). In local tests, the unsigned SEA and the esbuild output had the same SHA-256 in two builds. Platform signatures change the macOS and Windows bytes, so a reproducibility check compares unsigned bytes.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Syft SBOMs; attestations; SLSA L2 at M1 and L3 at M5; nightly rebuild check; CodeQL; Scorecard | ✅ | ✅ | ✅ | ✅ | ✅ all free for public repositories | ✅ |
| B. SBOM from the GitHub dependency graph only; SLSA L2 only | ⚠️ no SBOM for the binary | ✅ | ✅ | ✅ | ✅ | ⚠️ |
| C. slsa-github-generator for L3 from M1 | ✅ | ✅ | ✅ | ✅ | ⚠️ more setup in M1 | ✅ |

**Decision.** Option A.

| Control | Rule |
|---|---|
| SBOM | Syft 1.57.2 writes SPDX 2.3 JSON and CycloneDX 1.6 JSON for each binary, wheel and release folder. `actions/attest-sbom` signs them. |
| Provenance | `actions/attest-build-provenance` 4.2.2 for each file in `SHA256SUMS` and each wheel. Users check with `gh attestation verify --repo Obsidian-Owl/tavola`. |
| SLSA | Build Level 2 from the first release (M1). Build Level 3 from `1.0.0-rc.1`: the build moves into the reusable workflow `build-release.yml`. |
| Reproducible builds | `SOURCE_DATE_EPOCH` from the tag commit; tar with sorted names, fixed owner and `gzip -n`; fixed zip times in wheels; SEA flags of ENG-04. The nightly job rebuilds the newest release on a new runner and compares the unsigned SHA-256 values. |
| SAST | CodeQL with `security-extended` for four languages; oxlint security rules; `gosec`; ruff `S` rules; zizmor |
| Vulnerability scans | Dependabot alerts; OSV-Scanner 2.7.1 each night on the three lockfiles; govulncheck; pip-audit |
| Secrets | Secret scanning with push protection |
| Scorecard | OpenSSF Scorecard 2.6.0 weekly. Target 7.5 at M4 and 8.0 at M5. OpenSSF Best Practices "passing" by M5. |
| Security policy | `SECURITY.md`: scope, private vulnerability reporting, acknowledgement in 2 business days, the 7-day fix for HIGH and CRITICAL, 90-day coordinated disclosure, supported versions (ENG-16) |

**Consequences.** Positive: a user can check each artefact against its source and build. Negative: the L3 move in M5 changes the attested workflow path, so verify commands change once.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** X-ENG-6 shows that the SEA differs across runners; then record the Node binary hash and compare only the blob.

### ENG-19: Publish the suite as an archive and a mirror, the schemas on GitHub Pages, and the Agent Skill as an attested zip

**Context.** Outside implementers want the suite without the code (PKG-20). A schema `$id` is hard to change after M1 (REV-13). U10 requires GitHub addresses until the domain decision. GitHub Pages redirects `*.github.io` paths to a custom domain after the owner sets one. The Agent Skill has a token budget of 4,500 for its core, and its script needs Node.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Suite archive and read-only mirror; schemas on Pages; skill zip as a release asset | ✅ attested | ✅ | ✅ schemas resolve | ✅ | ✅ | ✅ addresses survive the domain move |
| B. `raw.githubusercontent.com` addresses for schemas | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ no redirect to a domain later |
| C. npm packages only | ✅ | ✅ | ⚠️ non-JavaScript users need npm | ✅ | ✅ | ⚠️ |

**Decision.** Option A.

| Item | Where | Version and rule |
|---|---|---|
| Conformance suite | Release asset `tavola-conformance-1.0.N.tar.gz`; read-only mirror `Obsidian-Owl/tavola-conformance`, tag `1.0.N` | `N` counts suite revisions for format 1.0. CC0. The release bot updates the mirror. |
| Harness | `@tavola/cli` (`tavola conformance run`) and the binary | Package version |
| Schemas | `https://obsidian-owl.github.io/tavola/schemas/1.0/<name>.schema.json` until the domain decision; then the domain, with the Pages redirect | A published file never changes. CI fails on an edit to a published path. Also in `@tavola/schemas` and in each release. |
| Rule pages | `https://obsidian-owl.github.io/tavola/rules/<rule-id>` | One page for each AGT-03 rule |
| Agent Skill | Release asset `tavola-skill-X.Y.Z.zip`, with provenance; source in `skill/tavola/` | The release fails if the core passes 4,500 tokens with the tokenizers of two model families (05 §6.7). The script needs Node 24 or later. |
| Results page | `https://obsidian-owl.github.io/tavola/conformance/` | One row for each implementation and version |

**Consequences.** Positive: every published address resolves from day one. Negative: `$id` values change once, at the M0 exit, before any schema has users.

**Confidence:** Medium. **Reversibility:** Hard for the schema addresses. **Change if:** the specification editor fixes the domain before M0 work starts; then use the domain from the start.

### ENG-20: Apply one quality gate at the end of each milestone

**Context.** README §8.3 gives exit criteria for the format and the product, but none for the platform. Platform debt is cheap in M0 and expensive in M5. Section 7 maps each gate to its milestone.

| Option | C1 | C2 | C3 | C4 | C5 | C6 |
|---|---|---|---|---|---|---|
| A. Rising gates for each milestone | ✅ | ✅ | ✅ | ✅ | ✅ cost spread over time | ✅ |
| B. One full gate at M5 | ⚠️ late | ✅ | ✅ | ✅ | ❌ rework at the end | ⚠️ |

**Decision.** Option A, with the table in section 7.

**Confidence:** Medium. **Reversibility:** Easy. **Change if:** a milestone moves; the gate moves with it.

## 5. Specification sketch

### 5.1 CI workflow

The file `.github/workflows/ci.yml`. It passes actionlint 1.7.12 and zizmor 1.33.1 (`pedantic`) with no findings.

```yaml
# CI for each pull request, each merge queue group and each push to main.
name: ci

on:
  pull_request:
  merge_group:
  push:
    branches: [main]

permissions: {}

concurrency:
  group: ci-${{ github.event_name }}-${{ github.ref }}
  cancel-in-progress: ${{ github.event_name == 'pull_request' }}

env:
  FORCE_COLOR: "1"
  PNPM_CONFIG_FROZEN_LOCKFILE: "true"

jobs:
  lint:
    name: lint
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    permissions:
      contents: read
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
      - run: pnpm install
      - run: mise run lint

  unit:
    name: unit (${{ matrix.lang }} ${{ matrix.version }})
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    permissions:
      contents: read
    strategy:
      fail-fast: false
      matrix:
        include:
          - { lang: ts, version: "24" }
          - { lang: ts, version: "26" }
          - { lang: go, version: "1.26" }
          - { lang: go, version: "1.27" }
          - { lang: py, version: "3.11" }
          - { lang: py, version: "3.15" }
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
      - run: pnpm install
      - name: Unit, property and coverage tests
        run: mise run "test:unit:${MATRIX_LANG}" -- --runtime-version "${MATRIX_VERSION}"
        env:
          MATRIX_LANG: ${{ matrix.lang }}
          MATRIX_VERSION: ${{ matrix.version }}

  build:
    name: build
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    permissions:
      contents: read
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
      - run: pnpm install
      - name: Build packages, the renderer release folder and the linux-x64 binary
        run: mise run build
      - name: Check the chunk size budgets (BRW-04)
        run: mise run budget:size
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: dist
          path: dist/
          retention-days: 7
          if-no-files-found: error

  conformance:
    name: conformance
    needs: build
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    permissions:
      contents: read
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
      - run: pnpm install
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: dist
          path: dist/
      - name: Suite on Node, the binary, Go and Python; example file; requirement coverage
        run: mise run conformance -- --adapters node,binary,go,python --require-coverage

  browser:
    name: browser (${{ matrix.engine }})
    needs: build
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    permissions:
      contents: read
    strategy:
      fail-fast: false
      matrix:
        engine: ${{ fromJSON(github.event_name == 'pull_request' && '["chromium"]' || '["chromium","firefox","webkit"]') }}
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
      - run: pnpm install
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: dist
          path: dist/
      - run: pnpm exec playwright install --with-deps --only-shell "${ENGINE}"
        env:
          ENGINE: ${{ matrix.engine }}
      - name: Browser Viewer profiles, leak matrix, axe-core and visual checks
        run: mise run test:browser -- --project "${ENGINE}"
        env:
          ENGINE: ${{ matrix.engine }}
      - if: failure()
        uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: browser-report-${{ matrix.engine }}
          path: test-results/
          retention-days: 7

  perf:
    name: perf
    needs: build
    if: github.event_name != 'push'
    runs-on: ubuntu-24.04
    timeout-minutes: 15
    permissions:
      contents: read
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
          fetch-depth: 0
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
      - run: pnpm install
      - name: A/B benchmark against the merge base on the same runner
        run: mise run budget:speed -- --base "${BASE_SHA}" --max-regression 10
        env:
          BASE_SHA: ${{ github.event.pull_request.base.sha || github.event.merge_group.base_sha }}

  ci-ok:
    name: ci-ok
    if: always()
    needs: [lint, unit, build, conformance, browser, perf]
    runs-on: ubuntu-24.04
    timeout-minutes: 2
    permissions: {}
    steps:
      - name: Fail if a needed job failed or was cancelled
        run: |
          if [ "${RESULTS}" != "" ]; then
            echo "Failed jobs: ${RESULTS}"
            exit 1
          fi
        env:
          RESULTS: ${{ contains(needs.*.result, 'failure') && 'failure' || contains(needs.*.result, 'cancelled') && 'cancelled' || '' }}
```

### 5.2 Release workflow

The file `.github/workflows/release.yml`. It passes the same two checks. `tools/release/sign.sh` holds the `codesign`, `notarytool` and SignPath calls.

```yaml
# Release: runs only on a protected release tag. No cache, no pull request input.
name: release

on:
  push:
    tags: ["v[0-9]+.[0-9]+.[0-9]+", "v[0-9]+.[0-9]+.[0-9]+-*"]

permissions: {}

concurrency:
  group: release
  cancel-in-progress: false

jobs:
  binary:
    name: binary (${{ matrix.target }})
    runs-on: ${{ matrix.runner }}
    timeout-minutes: 20
    permissions:
      contents: read
    strategy:
      fail-fast: true
      matrix:
        include:
          - { target: linux-x64, runner: ubuntu-24.04 }
          - { target: linux-arm64, runner: ubuntu-24.04-arm }
          - { target: darwin-arm64, runner: macos-15 }
          - { target: darwin-x64, runner: macos-15-intel }
          - { target: win32-x64, runner: windows-2025 }
          - { target: win32-arm64, runner: windows-11-arm }
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
        with:
          cache: false
      - run: pnpm install --frozen-lockfile
      - name: Build the unsigned single executable application
        shell: bash
        run: mise run release:binary -- --target "${TARGET}"
        env:
          TARGET: ${{ matrix.target }}
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: binary-${{ matrix.target }}
          path: dist/bin/
          if-no-files-found: error

  web:
    name: packages, renderer folder, suite, schemas and skill
    runs-on: ubuntu-24.04
    timeout-minutes: 20
    permissions:
      contents: read
    steps:
      - uses: step-security/harden-runner@a0aec960f8e7f7f2a0335a089fb53d28a4bedeab # v2.24.0
        with:
          egress-policy: audit
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: jdx/mise-action@138657d3802327733c2c415677eb495ff96a46ca # v5.6.0
        with:
          cache: false
      - run: pnpm install --frozen-lockfile
      - name: Pack npm tarballs, the renderer folder with SRI hashes, the suite archive and the skill
        run: mise run release:web
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: web
          path: dist/release/
          if-no-files-found: error

  sign-and-attest:
    name: sign, attest and draft the GitHub release
    needs: [binary, web]
    runs-on: macos-15
    timeout-minutes: 30
    environment: release-signing
    permissions:
      contents: write # create the draft release
      id-token: write # OIDC token for Sigstore
      attestations: write # store the provenance attestation
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          path: dist/in/
      - name: Sign and notarise the macOS binaries; submit the Windows binaries to the signing service
        run: ./tools/release/sign.sh dist/in dist/out
        env:
          APPLE_DEVELOPER_ID_P12: ${{ secrets.APPLE_DEVELOPER_ID_P12 }}
          APPLE_DEVELOPER_ID_PASSWORD: ${{ secrets.APPLE_DEVELOPER_ID_PASSWORD }}
          APPLE_NOTARY_KEY: ${{ secrets.APPLE_NOTARY_KEY }}
          SIGNPATH_API_TOKEN: ${{ secrets.SIGNPATH_API_TOKEN }}
      - name: Write SHA256SUMS and the SBOMs
        run: ./tools/release/checksums-and-sbom.sh dist/out
      - uses: actions/attest-build-provenance@4d101475d8b20a2381f78447822ac1eab6504dd8 # v4.2.2
        with:
          subject-checksums: dist/out/SHA256SUMS
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: signed
          path: dist/out/
          if-no-files-found: error
      - name: Create the draft release with every file
        run: gh release create "${GITHUB_REF_NAME}" dist/out/* --draft --verify-tag --title "${GITHUB_REF_NAME}" --notes-file dist/out/RELEASE_NOTES.md
        env:
          GH_TOKEN: ${{ github.token }}

  wheels:
    name: Python wheels around the signed binaries
    needs: sign-and-attest
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    permissions:
      contents: read
      id-token: write # OIDC token for Sigstore
      attestations: write # store the provenance attestation
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          persist-credentials: false
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: signed
          path: dist/out/
      - uses: astral-sh/setup-uv@36300bab3f61b84e19f32b6bd26b7897f3c7e951 # v10.4.2
        with:
          enable-cache: false
      - name: Build one platform wheel for each binary
        run: uv run --no-project python tools/release/wheels.py dist/out dist/wheels
      - uses: actions/attest-build-provenance@4d101475d8b20a2381f78447822ac1eab6504dd8 # v4.2.2
        with:
          subject-path: dist/wheels/*.whl
      - uses: actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2
        with:
          name: wheels
          path: dist/wheels/
          if-no-files-found: error

  npm:
    name: publish npm
    needs: sign-and-attest
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    environment: npm
    permissions:
      contents: read
      id-token: write # OIDC token for npm trusted publishing
    steps:
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: web
          path: dist/release/
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: "26.15.0"
          registry-url: "https://registry.npmjs.org"
          package-manager-cache: false
      - name: Publish with trusted publishing; npm adds provenance
        shell: bash
        run: |
          tag=latest
          case "${GITHUB_REF_NAME}" in *-*) tag=next ;; esac
          for t in dist/release/npm/*.tgz; do
            npm publish "$t" --access public --tag "$tag"
          done

  pypi:
    name: publish PyPI
    needs: wheels
    runs-on: ubuntu-24.04
    timeout-minutes: 10
    environment: pypi
    permissions:
      contents: read
      id-token: write # OIDC token for PyPI trusted publishing
    steps:
      - uses: actions/download-artifact@9000827ccba6bdab643e8b6fd33ac0654aef8333 # v8.0.2
        with:
          name: wheels
          path: dist/wheels/
      - uses: pypa/gh-action-pypi-publish@7245906fb61fa33a13554f9d5fb856fe61758086 # v1.14.3
        with:
          packages-dir: dist/wheels/
```

A release manager publishes the draft release after both registries succeed. Immutable releases then lock its assets and its tag.

### 5.3 Renovate configuration

The file `renovate.json`. It passes `renovate-config-validator`.

```json
{
  "$schema": "https://docs.renovatebot.com/renovate-schema.json",
  "extends": [
    "config:recommended",
    "helpers:pinGitHubActionDigests",
    ":semanticCommits",
    ":maintainLockFilesWeekly"
  ],
  "timezone": "Australia/Sydney",
  "schedule": ["before 6am on monday"],
  "minimumReleaseAge": "7 days",
  "internalChecksFilter": "strict",
  "prConcurrentLimit": 10,
  "rangeStrategy": "pin",
  "labels": ["dependencies"],
  "vulnerabilityAlerts": {
    "enabled": true,
    "minimumReleaseAge": null,
    "schedule": ["at any time"],
    "labels": ["security"]
  },
  "packageRules": [
    {
      "description": "Engines inside the renderer: one pull request, security lead review, never automerge",
      "matchPackageNames": ["mermaid", "vega", "vega-lite", "vega-interpreter"],
      "groupName": "renderer engines",
      "automerge": false,
      "reviewers": ["team:security"],
      "addLabels": ["engines"]
    },
    {
      "description": "Core runtime dependencies: never automerge",
      "matchPackageNames": [
        "micromark",
        "micromark-extension-gfm",
        "vscode-languageserver",
        "@modelcontextprotocol/server",
        "puppeteer-core"
      ],
      "automerge": false,
      "addLabels": ["core-dependency"]
    },
    {
      "description": "Dev tools: patch and minor updates merge through the merge queue when CI passes",
      "matchDepTypes": ["devDependencies"],
      "matchUpdateTypes": ["patch", "minor"],
      "automerge": true,
      "automergeType": "pr",
      "platformAutomerge": true
    },
    {
      "description": "GitHub Actions: group digest and version updates, automerge after CI",
      "matchManagers": ["github-actions"],
      "groupName": "github actions",
      "automerge": true,
      "platformAutomerge": true
    },
    {
      "description": "Toolchains: Node, Go, Python, pnpm and uv move together by hand",
      "matchManagers": ["mise"],
      "groupName": "toolchains",
      "automerge": false
    },
    {
      "description": "Go wrapper module",
      "matchManagers": ["gomod"],
      "postUpdateOptions": ["gomodTidy"]
    }
  ]
}
```

### 5.4 CODEOWNERS

The file `.github/CODEOWNERS`. GitHub applies the last pattern that matches.

```text
# Default: the maintainers review everything that no line below names.
*                                   @Obsidian-Owl/tavola-maintainers

# Specification editor
/spec/                              @Obsidian-Owl/tavola-spec
/schemas/                           @Obsidian-Owl/tavola-spec
/examples/                          @Obsidian-Owl/tavola-spec
/rfcs/                              @Obsidian-Owl/tavola-spec
/governance/                        @Obsidian-Owl/tavola-spec
/docs/                              @Obsidian-Owl/tavola-spec
/LICENSES/                          @Obsidian-Owl/tavola-spec

# Core lead
/packages/core/                     @Obsidian-Owl/tavola-core
/packages/assets/                   @Obsidian-Owl/tavola-core
/packages/schemas/                  @Obsidian-Owl/tavola-core
/packages/cli/                      @Obsidian-Owl/tavola-core
/conformance/                       @Obsidian-Owl/tavola-core
/go/                                @Obsidian-Owl/tavola-core
/python/                            @Obsidian-Owl/tavola-core
/tools/                             @Obsidian-Owl/tavola-core

# Renderer lead
/packages/view/                     @Obsidian-Owl/tavola-renderer
/packages/chart/                    @Obsidian-Owl/tavola-renderer
/packages/diagram/                  @Obsidian-Owl/tavola-renderer
/packages/export-pdf/               @Obsidian-Owl/tavola-renderer
/conformance/browser/               @Obsidian-Owl/tavola-renderer
/extensions/                        @Obsidian-Owl/tavola-renderer
/publish-action/                    @Obsidian-Owl/tavola-renderer

# Agent tools lead
/packages/lsp/                      @Obsidian-Owl/tavola-agent-tools
/packages/index/                    @Obsidian-Owl/tavola-agent-tools
/packages/vscode/                   @Obsidian-Owl/tavola-agent-tools
/skill/                             @Obsidian-Owl/tavola-agent-tools
/conformance/corpus/                @Obsidian-Owl/tavola-agent-tools

# Security lead: the trusted base. These lines come last, so they win.
/.github/                           @Obsidian-Owl/tavola-security
/SECURITY.md                        @Obsidian-Owl/tavola-security
/packages/exthost/                  @Obsidian-Owl/tavola-security @Obsidian-Owl/tavola-renderer
/packages/view/src/frames/          @Obsidian-Owl/tavola-security @Obsidian-Owl/tavola-renderer
/packages/core/src/safety/          @Obsidian-Owl/tavola-security @Obsidian-Owl/tavola-core
/tools/release/                     @Obsidian-Owl/tavola-security
/tools/fuzz/                        @Obsidian-Owl/tavola-security
/tools/lint-rules/                  @Obsidian-Owl/tavola-security
/pnpm-workspace.yaml                @Obsidian-Owl/tavola-security
/renovate.json                      @Obsidian-Owl/tavola-security
/mise.toml                          @Obsidian-Owl/tavola-security
```

### 5.5 Tool pins, tasks and workspace settings

The file `mise.toml`.

```toml
[tools]
node = "26.15.0"
pnpm = "12.29.0"
go = "1.27.5"
python = "3.15.3"
uv = "0.13.14"
golangci-lint = "2.16.0"
actionlint = "1.7.12"
"pipx:zizmor" = "1.33.1"
"pipx:reuse" = "6.3.0"

[tasks.lint]
description = "All lint, format, type and workflow checks"
run = [
  "pnpm exec oxlint --type-aware",
  "pnpm exec biome format .",
  "pnpm exec tsc -b",
  "pnpm exec publint run --recursive",
  "pnpm exec knip",
  "cd go && golangci-lint run ./...",
  "uv run ruff check python && uv run ruff format --check python",
  "uv run mypy --strict python/src",
  "actionlint",
  "zizmor --persona=pedantic .github/workflows",
  "reuse lint",
]

[tasks.build]
run = "pnpm -r build && node tools/release/build-folder.mjs && node tools/release/build-sea.mjs --target linux-x64"

[tasks."test:unit:ts"]
run = "pnpm -r exec vitest run --coverage"

[tasks."test:unit:go"]
dir = "go"
run = "go test -race -shuffle=on -cover ./..."

[tasks."test:unit:py"]
run = "uv run pytest python --cov=tavola"

[tasks.conformance]
run = "node tools/conformance/run.mjs"

[tasks."test:browser"]
run = "pnpm exec playwright test --config conformance/browser/playwright.config.ts"

[tasks."budget:size"]
run = "node tools/bench/size.mjs"

[tasks."budget:speed"]
run = "node tools/bench/ab.mjs"

[tasks."release:binary"]
run = "node tools/release/build-sea.mjs"

[tasks."release:web"]
run = "node tools/release/pack-web.mjs"
```

The file `pnpm-workspace.yaml`. pnpm 12.29.0 accepted these settings in a local test.

```yaml
packages:
  - "packages/*"
  - "tools/*"
  - "conformance/browser"
catalog:
  micromark: 4.0.3
  micromark-extension-gfm: 3.0.0
  vscode-languageserver: 11.0.2
  "@modelcontextprotocol/server": 2.5.0
  puppeteer-core: 26.1.0
  mermaid: 12.4.1
  vega: 6.4.2
  vega-lite: 6.5.0
  vega-interpreter: 2.3.2
  typescript: 7.0.2
  vitest: 5.1.2
  "@playwright/test": 1.66.0
  fast-check: 4.11.0
  esbuild: 0.28.2
  oxlint: 1.97.0
  "@biomejs/biome": 2.6.10
minimumReleaseAge: 10080
trustPolicy: no-downgrade
strictDepBuilds: true
blockExoticSubdeps: true
onlyBuiltDependencies: []
```

### 5.6 Lint rules for the core and the renderer

The file `packages/core/.oxlintrc.json`. The rules ran in a local test with oxlint 1.97.0.

```json
{
  "jsPlugins": ["eslint-plugin-no-unsanitized"],
  "rules": {
    "no-eval": "error",
    "no-new-func": "error",
    "no-restricted-imports": ["error", { "patterns": [{ "group": ["node:*", "fs", "path", "child_process"], "message": "The core has no I/O (PKG-18)." }] }],
    "no-restricted-globals": ["error", "fetch", "XMLHttpRequest", "WebSocket", "EventSource", "eval", "importScripts"],
    "no-restricted-properties": ["error", { "property": "innerHTML" }, { "property": "outerHTML" }, { "property": "srcdoc" }],
    "no-unsanitized/property": "error",
    "no-unsanitized/method": "error",
    "typescript/no-floating-promises": "error",
    "typescript/no-implied-eval": "error"
  }
}
```

`packages/view` uses the same rules, except `fetch` (the web component fetches `src`, BRW-07). One file, `src/frames/trusted-types.ts`, may set `srcdoc`. An inline comment allows it there, and CODEOWNERS gives that folder to the security lead.

The file `tsconfig.base.json`. `tsc` 7.0.2 built a test package with it.

```json
{
  "compilerOptions": {
    "target": "es2022",
    "lib": ["es2022", "dom"],
    "module": "nodenext",
    "moduleResolution": "nodenext",
    "strict": true,
    "exactOptionalPropertyTypes": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "verbatimModuleSyntax": true,
    "isolatedDeclarations": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "composite": true
  }
}
```

### 5.7 Release folder manifest and host snippet

`tavola-release.json` in the release folder. The hash values are examples with the correct form: base64 of 48 bytes.

```json
{
  "release": "1.0.0",
  "formatVersions": ["1.0"],
  "engines": { "mermaid": "12.4.1", "vega": "6.4.2", "vega-lite": "6.5.0", "vega-interpreter": "2.3.2" },
  "chrome": { "channel": "chrome-headless-shell", "version": "158.0.8127.88" },
  "files": {
    "view.js": "sha384-CC0werpgePvIROzIS1EJV6Rlc/oDKv6FFKBZ/Tzq3zg53OSIQTje4ca7t+juaB7x",
    "chart.js": "sha384-Wbts8Jhst0ktHu1Rde9y7Fux68lSbUZHWmdPtefiaeUwqwkCxYDdPunrkBrRpitk",
    "diagram.js": "sha384-dn4sQKQPYxC/G8N742lyE1+CgUuD84rzfE/vtK4OMmoq/cJtgmDG1tyju2SUQGqI",
    "exthost.js": "sha384-sWgmgsptPU2EwGP54RpmIRtuT5FvpKpUwo6YJZ/3rdWpy1Y3DbdqgGfSQOoAg7rg",
    "tavola-viewer.html": "sha384-0oMPUOaaIvYRnUal8OYtyjNO4awYB7Y8q6eBTQDYd67cugB8aK2+H7qdl2iQ9Q/e"
  }
}
```

A host page, after it copies the folder to `/_tavola/1.0.0/`:

```html
<script type="importmap">
{
  "imports": {},
  "integrity": {
    "/_tavola/1.0.0/chart.js": "sha384-Wbts8Jhst0ktHu1Rde9y7Fux68lSbUZHWmdPtefiaeUwqwkCxYDdPunrkBrRpitk",
    "/_tavola/1.0.0/diagram.js": "sha384-dn4sQKQPYxC/G8N742lyE1+CgUuD84rzfE/vtK4OMmoq/cJtgmDG1tyju2SUQGqI",
    "/_tavola/1.0.0/exthost.js": "sha384-sWgmgsptPU2EwGP54RpmIRtuT5FvpKpUwo6YJZ/3rdWpy1Y3DbdqgGfSQOoAg7rg"
  }
}
</script>
<script type="module" src="/_tavola/1.0.0/view.js"
        integrity="sha384-CC0werpgePvIROzIS1EJV6Rlc/oDKv6FFKBZ/Tzq3zg53OSIQTje4ca7t+juaB7x"></script>
<tavola-view src="/reports/q4.tavola.md"></tavola-view>
```

`tavola build` and the publish action write these two elements. A host must not edit them by hand.

### 5.8 Verification commands for users

```sh
# npm: check the registry signatures and provenance of the installed tree
npm audit signatures

# Binary: check the checksum, then the build provenance
sha256sum --check --ignore-missing SHA256SUMS
gh attestation verify tavola-1.0.0-linux-x64.tar.gz --repo Obsidian-Owl/tavola

# Python wheel: PyPI shows the PEP 740 attestation; the wheel file can be checked the same way
gh attestation verify tavola-1.0.0-py3-none-manylinux_2_28_x86_64.whl --repo Obsidian-Owl/tavola
```

## 6. Interfaces and assumptions

| Owner | What WS9 assumes or asks |
|---|---|
| README §4.8.1 (core lead) | Keep the indexer in TypeScript. Name the package `@tavola/index`. Add `@tavola/vscode` only if the agent tools lead accepts it. Link this analysis for the toolchain. |
| README §4.6.5, AGT-13 (agent tools lead) | **Change request:** in v1, score vectors in JavaScript over `node:sqlite` and keep sqlite-vec behind a `VectorStore` interface. Reason: no native file in the binary; measured 77.8 ms p95 at 100,000 chunks. Change the 05 §6.12 schema: a plain table replaces `vec0`. |
| 05 §6.7 and §6.12 (agent tools lead) | Change "Node.js 20 or later" to "Node.js 24 or later". Change `@tavola/search` to `@tavola/index`. |
| 06 PKG-18, PKG-20 (core lead) | Mark [Void] the Python `tavola-index` row, the WS5 row "The reference indexer is Python", Go `assets` and `extstore`, `core-wasm/`, and the old layout. ENG-09 replaces the layout. |
| 08 §5.4 (renderer lead) | Change the publish action example: `Obsidian-Owl/tavola/publish-action` pinned by SHA, `profile: static`, actions pinned by SHA. |
| 04 §6 M1 snippet (security lead) | The names `tavola-render-1.0.0.js` and `<tavola-doc>` are stale. Section 5.7 gives the current snippet. |
| Schema `$id` (specification editor) | Choose one form at the M0 exit. WS9 proposes `https://<domain>/schemas/1.0/<name>.schema.json`, served by Pages. |
| PKG-13 (security lead) | Sigstore for extension trust stays in 1.x (REV-11). ENG-17 and ENG-18 use Sigstore only for Tavola's own releases. |
| O12 (security lead) | ENG-16 gives the advisory path, and ENG-18 the `SECURITY.md` content. |
| C06, SEC-12 | WS9 assumes that "7 days" counts from the advisory, not from the report to Tavola. |
| README §8.3 | Add the ENG-20 gates to the milestone exit criteria. |

## 7. v1 and later

**Quality gates (ENG-20)**

| Milestone | Platform gate |
|---|---|
| M0 | Repository, rulesets, merge queue and `ci-ok`. Lint, SHA pins, zizmor and actionlint required. harden-runner in `audit`. Secret scanning, push protection and private vulnerability reporting on. npm scope `@tavola` and PyPI `tavola` reserved by a trusted-publishing `0.0.0` release. EXP-06 benchmark harness and calibration factor. |
| M1 | Core coverage 95% lines and 90% branches; mutation score recorded. F1 to F4 fuzz targets run each night, with no open crash for 7 days. Parser cases pass on Node, Chromium, the binary, Go and Python. Six binary targets build. First pre-release `0.1.0` with provenance on npm, PyPI and the GitHub release (SLSA Build Level 2). harden-runner in `block`. SBOMs. `SECURITY.md` and the advisory path (O12). X-ENG-1, X-ENG-2, X-ENG-3 done. |
| M2 | Firefox and WebKit in the merge queue. Size budgets and axe-core gates. Core mutation score 80%. Signed and notarised macOS and Windows binaries. Nightly reproducibility check passes. LSP speed budget. `0.5.0`. |
| M3 | Visual baselines in three engines. Pre-render profile tests. PDF checks (EXP-10). First render budget in the merge queue. `0.7.0`. |
| M4 | All 12 fuzz targets. Indexer speed budget. All seven classes in CI. Scorecard 7.5 or more. `0.9.0`. |
| M5 | SLSA Build Level 3. Scorecard 8.0 or more. OpenSSF Best Practices "passing". Core mutation score 85%. No open HIGH from CodeQL or OSV. An outside implementer runs the published suite archive. `1.0.0-rc.1`. |
| v1.0 | `1.0.0`. Four weeks of release candidates with no HIGH issue. Unsigned artefacts reproduce 100%. |
| v1.1 | Policy conformance profile in CI. The managed viewer build is signed and attested. |

| In v1 | Later |
|---|---|
| Six binary targets; npm, PyPI, Go tag, GitHub releases | musl builds; Homebrew, winget and a container image |
| Jazzer.js in a private repository | OSS-Fuzz |
| Vector scores in JavaScript | sqlite-vec above 100,000 chunks |
| esbuild bundles | Rolldown, if its chunk control beats esbuild on the budgets |
| oxlint with type-aware rules | ESLint, only if a needed rule has no oxlint form |
| SLSA Build Level 3 at M5 | SLSA Source track |

## 8. Risks and validation experiments

| ID | Risk | Method | Success criterion | Effort |
|---|---|---|---|---|
| X-ENG-1 | macOS notarisation rejects a SEA with the V8 JIT entitlements | Sign the SEA with Developer ID and the hardened runtime; notarise with `notarytool`; download it with quarantine on macOS 15 and 26 | `spctl -a -vv` accepts it; `tavola version` runs with no warning | 2 days, M1 |
| X-ENG-2 | No Windows signature path for the project | Apply to SignPath Foundation; in parallel, check Azure Artifact Signing eligibility for the legal entity | One path signs a test binary that SmartScreen accepts | 1 week elapsed, M1 |
| X-ENG-3 | puppeteer-core inside the SEA cannot print a tagged PDF | Bundle puppeteer-core 26.1.0 into the binary; print the example file with `tagged` and `outline` | The PDF has a structure tree and an outline; veraPDF finds no PDF/UA-1 failure from Chromium | 2 days, M1 |
| X-ENG-4 | CI misses the 12-minute pull request target | Measure 50 pull requests in M2 | p90 12 minutes or less; else shard Playwright or add Turborepo | 1 day, M2 |
| X-ENG-5 | Visual tests are not stable | Run the visual suite 20 times in the pinned container | Flake rate under 0.5% | 2 days, M3 |
| X-ENG-6 | Builds differ across runners | Build the unsigned binary and the release folder on two runners on two days | Same SHA-256 values | 1 day, M2 |
| X-ENG-7 | Fuzz minutes exceed the free limit | Measure one month of the rotation | 2,000 minutes or fewer | 1 day, M1 |
| X-ENG-8 | The A/B speed test fails at random | Run the A/B job 100 times on a change that does nothing | False failure rate under 2% | 1 day, M1 |

Other risks:

- TypeScript 7 has no stable compiler API. A future tool may need it. Control: ENG-06 uses none; TypeScript 6.0.3 stays as a fallback.
- The binary is 153 MB. A user may refuse a 48 MB wheel. Control: the npm path needs no binary; a smaller Node build is a 1.x option.
- A GitHub Actions outage can delay a 7-day fix. Control: `tools/release/` scripts also run on a laptop, but publication still needs the trusted publisher workflow.

### 8.1 Experiments run for this analysis

Files: `/tmp/claude-0/s/101418833155/scratchpad/ws9/`. Machine: 4 vCPU Intel Xeon at 2.10 GHz, Linux.

| # | Test | Result |
|---|---|---|
| 1 | `node --build-sea` on Node 26.15.0, ES module main, `node:sqlite` FTS5 query over JSON lines | Works. 152,977,024 bytes; 47,954,174 bytes in a deflate zip; 31.9 ms cold start; 0.05 ms median and 0.156 ms p95 for each request |
| 2 | Two SEA builds from the same input | Same SHA-256 |
| 3 | `strip` on the SEA | Warning on `.note.node.sea`; the binary then gave no output |
| 4 | Brute-force cosine, 100,000 by 384, top 50, Node 26 | 45.5 ms median, 77.8 ms p95, one core |
| 5 | oxlint 1.97.0, oxlint-tsgolint 7.0.2009, TypeScript 7.0.2, `eslint-plugin-no-unsanitized` 4.1.5 | All six planted defects reported; restricted imports, globals and properties work |
| 6 | `tsc -b` 7.0.2 with the section 5.6 options | Builds `.js`, `.d.ts` and maps |
| 7 | esbuild 0.28.2 bundles of the PDF drivers | puppeteer-core 990,584 bytes minified (268,179 gzip); playwright-core 4,254,149 bytes (1,084,095 gzip) |
| 8 | pnpm 12.29.0 with the section 5.5 settings | Install succeeds; settings read back |
| 9 | actionlint 1.7.12, zizmor 1.33.1 (`pedantic`), `renovate-config-validator` | Sections 5.1 to 5.3 pass with no findings |

## 9. Open questions

1. Is `Obsidian-Owl` a legal entity that can hold an Apple Developer ID and pass Windows signature identity checks? The user or the specification editor must answer before M1.
2. Which GitHub plan does the organisation use? A Free plan limits the private fuzz repository to 2,000 runner minutes each month.
