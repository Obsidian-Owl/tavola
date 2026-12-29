# Implementation and conformance

> **Summary**
> - **What:** the one core, the runtimes and packages, the install path, the conformance classes and the governance of the specification.
> - **Who:** implementers of Tavola tools, maintainers, and outside teams that want to claim conformance.
> - **Decision:** one TypeScript core, `@tavola/core`, does all text work. Go and Python wrap one native `tavola` binary. A claim to one of seven conformance classes needs 100% of its required tests.

**Status:** current. **Read next:** [engineering](engineering.md), [conformance cases](../spec/conformance.md), [browser](browser.md).

## 1. Core, runtimes and suite

One core serves every runtime, and one conformance suite tests each of them.

```mermaid
flowchart TB
  accTitle: Packages and runtimes
  accDescr: The renderer and the Node tools use @tavola/core. The tavola binary holds the Node tools, and the Go and Python packages call it. The conformance suite tests each of them.
  SUITE["Conformance suite: JSON cases and the example file"]
  CORE["@tavola/core: TypeScript, no I/O"]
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

All text semantics live once, in `@tavola/core`. Two parsers can read one file in two ways. Then an attacker can pass a check and still deceive the reader. One parser removes that gap.

| Rule | Detail |
|---|---|
| Scope | The core is `@tavola/core` only. It splits and parses the file, builds the Tavola tree, validates, fixes, makes the agent view and writes canonical output. |
| No I/O | The core and `@tavola/assets` are pure [ECMAScript](pins.md#3-standards). They MUST NOT do I/O or generate code at run time (U65). A lint rule checks this ([engineering §3](engineering.md#3-languages-and-tools)). |
| Fetches | The renderer fetches declared data, never the core ([data policy §2](data-policy.md#2-who-fetches)). |
| Trust | The core belongs to trusted viewer code. [Security §1](security.md#1-trust-boundaries) gives the trust zones. |
| Parser interface | Code calls the parser through `parse(bytes, options)`, which gives the tree, its diagnostics and `assetBytes`. That map holds the verified bytes of each `ok` asset by path (U65). A faster parser MAY replace micromark if it passes 100% of the Parser cases. |
| Renderer interface | `render(element, source, options)` ([renderer interface §1](../spec/renderer-api.md#1-module-interface)). The browser mode sets the DOM id form. |
| Hashes | `@tavola/assets` holds an in-house SHA-256, so `parse` stays synchronous in every runtime (U65). |

## 3. Runtimes and packages

### 3.1 Packages

v1 ships the packages below. All of them share one version number ([engineering §8](engineering.md#8-releases)). The [pins](pins.md#4-runtimes) give the runtime versions.

| Package | Runtime | Purpose |
|---|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | Browser, Node | Parser, validator, fixes, canonical writer, asset section, JSON Schema checks, Tavola tree and diagnostic types, rule registry rows |
| `@tavola/view` | Browser | The renderer, its bundle chunks, `tavola-viewer.html` and `tavola-csp.json` |
| `@tavola/chart`, `@tavola/diagram`, `@tavola/exthost` | Browser | Chart compiler, Vega frame bundle and scene converter; Mermaid subset check, frame bundle and scene converter; extension host |
| `@tavola/export-pdf`, `@tavola/cli`, `@tavola/lsp`, `@tavola/index` | Node | PDF export, CLI and binary input, language server, reference indexer and MCP server |
| `@tavola/vscode` | VS Code | An LSP client with no logic of its own. Whether it ships in M2 is open item [O31](open-items.md). |
| Go module `github.com/Obsidian-Owl/tavola/go` | Go | A wrapper over the binary, with no runtime dependencies |
| Python package `tavola` | Python | A wrapper over the binary, with no runtime dependencies |

The Go and Python packages ship in v1 as wrappers, built in M1 (U14). A WebAssembly build of `@tavola/core` for Go and Python (Javy) is a research topic, not a v1 package. [C08](conflict-log.md) gives the speed results.

### 3.2 The binary

The native binary, `tavola`, is a Node single executable application. It holds the CLI, the LSP server, the indexer, the MCP server, the PDF export and the pre-render build. It holds no native addon.

| Entry | Rule |
|---|---|
| Build | `node --build-sea`, for the six targets in the [pins](pins.md#4-runtimes) |
| Protocol | `tavola serve --stdio` reads one JSON request on each line and writes one JSON response on each line. |
| Request | `{"id": 7, "op": "parse", "input": {"text": "…", "fileName": "a.tavola.md"}}`. The operations are `parse`, `validate` and `fix`. In place of `text`, `input` MAY hold `bytes`: the file in base64 (U66). |
| Response | `{"id": 7, "ok": true, "result": {…}}`, with the same `id`, in request order |
| Error | `{"id": 7, "ok": false, "error": {"code": "…", "message": "…"}}`. `id` is `null` when the line has no valid `id` (U66). |
| Error codes | `request.invalid`: a line that is not a request, including an unknown `op`. `request.too-large`: a line over its limit. `op.unsupported`: an operation that this version cannot run yet. `parse.timeout`: a parse past its time limit. `parse.failed`: any other fault. These are not rule ids. |
| Limits | Each parse runs in a Worker. At the parse time limit of [pins §10](pins.md#10-resource-limits), `serve` ends the Worker and answers `parse.timeout`. `check` ends it too, reports `limit.exceeded` for that file and goes on to the next. Pins §10 also gives the serve request line limit. |
| Process | A wrapper keeps one binary process open. A request line that is not a valid request gives an error response, and the process stays alive. |
| Version check | A wrapper requires the same `MAJOR.MINOR` from `tavola version --json` as its own version. |

This table lists every `tavola` command. The linked section is the home of the rules of each one.

| Command | Purpose | Rules |
|---|---|---|
| `tavola check` | Validate files and report diagnostics | [Validator §2](validator.md#2-where-the-validator-runs) |
| `tavola lsp` | Language server on standard I/O | [Validator §2](validator.md#2-where-the-validator-runs) |
| `tavola rules` | Print the rule registry | [Rules](../spec/rules.md#registry) |
| `tavola explain <rule>` | Print the long help for one rule | [Validator §2](validator.md#2-where-the-validator-runs) |
| `tavola ext install` | Check and install a local extension module | [Packaging §6.3](packaging.md#63-module-manifest-and-installation) |
| `tavola version` | Print the version; `--json` for the wrappers | This section |
| `tavola serve --stdio` | Answer JSON line requests from the wrappers | This section |
| `tavola git-textconv` | Show each asset as its header line in Git diffs | [Packaging §3](packaging.md#3-asset-section) |
| `tavola pack`, `tavola unpack` | Embed linked files; write assets into a new folder | [Packaging §3](packaging.md#3-asset-section) |
| `tavola convert` | Convert to and from Zipdown | [Packaging §3](packaging.md#3-asset-section) |
| `tavola build` | Validate a folder and pre-render each file | [Browser §4.1](browser.md#41-five-ways-in), [§4.6](browser.md#46-pre-rendered-mode) |
| `tavola pdf` | Export a file as tagged PDF | [Themes and PDF §5.1](themes-and-pdf.md#51-the-tavola-pdf-command) |
| `tavola browser install` | Download the pinned Chrome for Testing for PDF and pre-render | [Themes and PDF §5.1](themes-and-pdf.md#51-the-tavola-pdf-command) |
| `tavola conformance run` | Run the conformance suite through an adapter | [Conformance cases §4](../spec/conformance.md#4-adapters-and-results) |
| MCP server: the command is open item [O25](open-items.md) | Serve the six MCP tools on standard I/O | [Search and citations §6](search-and-citations.md#6-mcp-server) |

### 3.3 Install

| Runtime | Install | Binary | Integrity |
|---|---|---|---|
| Node | `npm install @tavola/cli`, or a library package such as `@tavola/core` | None. Node runs the packages. | npm provenance; check with `npm audit signatures` |
| Python | `pip install tavola` | Inside the wheel for the platform, at `tavola/_bin/tavola` | PyPI attestations. The project publishes no source distribution, because it has no use without the binary. |
| Go | Add the module, then run `go run github.com/Obsidian-Owl/tavola/go/cmd/tavola-install@vX.Y.Z`. | `tavola-install` downloads the release asset. `tavola.Open()` looks for `TAVOLA_BIN`, then `tavola` on `PATH`. | `tavola-install` checks the SHA-256 that the module source holds. `sum.golang.org` logs that source. |
| Any | Download `tavola-X.Y.Z-<target>.tar.gz` or `.zip` from the GitHub release. | The release asset | `SHA256SUMS`, then `gh attestation verify` |

The [pins](pins.md#4-runtimes) give the lowest supported Node, Go and Python versions. The browser renderer has its own install paths ([browser §4.1](browser.md#41-five-ways-in)).

The binary holds no Chrome. Run `tavola browser install` before the first `tavola pdf` or `tavola build` ([themes and PDF §5.1](themes-and-pdf.md#51-the-tavola-pdf-command)).

### 3.4 Validate a file from Python or Go

A Python or Go program can run the `tavola` binary and read its JSON report. `tavola check --format json` writes the report envelope of the [diagnostic object](../spec/diagnostic.md#field-rules) spec. [Validator §2](validator.md#2-where-the-validator-runs) gives the exit codes.

**In CI.** Install the binary as in §3.3, then run `tavola check --format sarif <path>`. A non-zero exit code fails the job.

```python
import json, subprocess

run = subprocess.run(
    ["tavola", "check", "--format", "json", "q4-review.tavola.md"],
    capture_output=True, text=True,
)
report = json.loads(run.stdout)
for f in report["files"]:
    for d in f["diagnostics"]:
        print(d["severity"], d["rule"], d["message"])
```

```go
cmd := exec.Command("tavola", "check", "--format", "json", "q4-review.tavola.md")
out, _ := cmd.Output() // exit code 1 still gives the report in out
var report struct {
	Files []struct {
		Diagnostics []struct{ Rule, Severity, Message string }
	}
}
if err := json.Unmarshal(out, &report); err != nil {
	log.Fatal(err)
}
```

### 3.5 Export a PDF from Python or Go

The wrapper protocol has no PDF operation. A program runs `tavola pdf` as a command, after `tavola browser install` (§3.3). [Themes and PDF §5.1](themes-and-pdf.md#51-the-tavola-pdf-command) gives the options.

```python
import subprocess

subprocess.run(
    ["tavola", "pdf", "--view", "doc", "-o", "q4-review.pdf", "q4-review.tavola.md"],
    check=True,
)
```

A Go program runs the same arguments with `exec.Command`.

## 4. Conformance

### 4.1 Classes

| Class | What it does | Required tests |
|---|---|---|
| Parser | Bytes to version, Tavola tree and verified assets | Parser |
| Producer | Canonical save, pins, preservation of unknown content | Parser, Producer |
| Validator | Diagnostics and fixes | Parser, Validator |
| Viewer | Doc and deck views with fallback and safety rules | Parser, Viewer |
| Browser Viewer | A Viewer in three browser engines, in one of three Browser Viewer profiles | Parser, Viewer, Browser, leak matrix |
| Exporter | Tagged PDF | Parser, Exporter |
| Indexer | Search chunks, index text, anchors and the agent view | Parser, Indexer |

| Rule | Detail |
|---|---|
| Claim | A conformance claim MUST pass 100% of the required tests of its class, on the public results page. |
| Browser engines | A Browser Viewer runs in Chromium, Firefox and WebKit, in the current and previous major versions of each browser. |
| Browser Viewer profiles | One for each browser mode ([browser §8](browser.md#8-tests-for-each-browser-mode)). In v1, the Browser Viewer profile for pre-rendered mode tests only the `static` pre-render profile. |
| Extension host | A Viewer or Exporter claim states whether it includes the extension host. |
| Exporter | The Exporter class covers tagged PDF only. |
| Indexer | The Indexer class tests the search chunks ([search and citations §2](search-and-citations.md#2-search-profile)) and the agent view ([validator §8](validator.md#8-agent-view)). |
| Browser tests | They check observable output only: the display plan, the accessibility tree, the network log and CSP reports. |
| Browser failures | A browser test fails on any request outside the base URL, any CSP or Trusted Types violation, or a bundle chunk above its budget. |
| Static output | A pre-rendered page MUST contain no script. |
| Example file | [The example file](examples/quarterly-review.tavola.md) is a must-pass case for every class. It MUST validate with no error and no warning, with the doc profile and with the deck profile. |
| Example file in CI | CI runs the example file in each pull request, in the merge queue, each night and at each release (§4.2). |

### 4.2 Cases and the suite

The specification holds executable examples. A tool extracts each example into a JSON case. Hand-written cases add exact bytes, assets and attacks. The conformance case format gives the [example form](../spec/conformance.md#1-specification-example), the [case form](../spec/conformance.md#2-conformance-case) and a [case](../spec/conformance.md#3-browser-cases) for the Browser Viewer profile of pre-rendered mode.

| Rule | Detail |
|---|---|
| Case content | Input bytes, the expected Tavola tree and the expected diagnostics |
| Tree match | Trees match as subsets. |
| Diagnostic match | Diagnostics match on rule id, severity and start position. |
| Adapters | Each implementation supplies an adapter that speaks JSON lines on standard I/O. Five adapters run the suite: Node, binary, Go, Python and browser. |
| Results | The harness publishes the results of each implementation and version as one table. |

The suite runs in CI at four points ([engineering §7](engineering.md#7-ci-on-github-actions)). This table gives where each adapter runs.

| Run | Pull request | Merge queue | Night | Release |
|---|---|---|---|---|
| Node adapter (in process) | All cases | All cases | All cases | All cases |
| Binary adapter | All cases, `linux-x64` | All cases, `linux-x64` | Six targets | Six targets |
| Go and Python adapters | Parser cases | All cases | All cases | All cases |
| Browser adapter | Chromium | Chromium, Firefox, WebKit | Chromium, Firefox, WebKit, Safari | Chromium, Firefox, WebKit |
| Example file | Yes | Yes | Yes | Yes |
| Corpus | When `packages/core` changes | Yes | Yes | Yes |
| Requirement coverage | Yes | Yes | No | Yes |

### 4.3 Language policy

| Rule | Detail |
|---|---|
| Keywords | Normative text uses the BCP 14 keywords, in capitals only. |
| Requirement ids | Each normative requirement has an id of the form `R-<AREA>-<NNN>`, for example `R-PKG-003`. |
| Coverage | CI fails when a requirement has no case and no row in the gap list ([conformance §2](../spec/conformance.md#2-conformance-case)). |
| Style | The specification uses ASD-STE100 ([documentation standard §5](../STANDARD.md#5-rules-for-sentences-asd-ste100)). |

### 4.4 Published addresses

| Entry | Where | Rule |
|---|---|---|
| Conformance suite | Release asset `tavola-conformance-1.0.N.tar.gz`; read-only mirror `Obsidian-Owl/tavola-conformance` | `N` counts suite revisions for format 1.0. CC0. |
| Schemas | `https://tavola.page/schemas/1.0/<name>.schema.json`, on GitHub Pages | The domain is `tavola.page` (U63). Drafts move to it at the M0 exit. Until then, drafts use `https://obsidian-owl.github.io/tavola/schemas/1.0/`. A published file never changes. |
| Rule pages | `https://obsidian-owl.github.io/tavola/rules/<rule-id>` until the domain decision | One page for each rule id ([validator §3](validator.md#3-diagnostics)) |
| Agent Skill | Release asset `tavola-skill-X.Y.Z.zip`, with provenance | The release fails if the Skill main files, `SKILL.md` and `references/vocabulary-card.md`, pass their token budget ([pins](pins.md#10-resource-limits)). |
| Results page | `https://obsidian-owl.github.io/tavola/conformance/` until the domain decision | One row for each implementation and version |
| Fragment grammar | `https://tavola.page/spec/1.0/fragment` (U60). Until the M0 exit, drafts use `https://obsidian-owl.github.io/tavola/spec/1.0/fragment`. | The `conformsTo` value of a [citation](../spec/citation.md#example) |

## 5. Governance

### 5.1 Change process

The specification moves by staged RFCs. The [pins](pins.md#13-release-rules) give the number of minor format versions each year.

| Stage | Name | What the RFC holds |
|---|---|---|
| 0 | Idea | A short statement of the problem |
| 1 | Proposal | A design that solves the problem |
| 2 | Draft | Specification text and tests |
| 3 | Candidate | An implementation and an outside review |
| 4 | Accepted | The final text |

- The editors decide by lazy consensus after a 14-day last call. A technical committee settles disputes by a two-thirds vote.
- The project rejects a change whose only reason is an export target.
- After v1, the project moves to a Joint Development Foundation project. The move does not gate v1. It needs two organisations with independent Parsers and three organisations that write RFCs.

### 5.2 Licences and name

This table is the one home of the licences. Other files link it.

| Entry | Licence or rule |
|---|---|
| Specification text | CC BY 4.0. Contributors sign the OWF CLA 1.0. |
| Code | Apache-2.0, with DCO sign-off |
| Files from another project, such as Spec Kit in `.specify/` and the `speckit-*` skills | The upstream licence and notice; Spec Kit is MIT |
| Every other file, such as the design docs | Apache-2.0 |
| Schemas and their examples, extension schemas, cases and corpus | CC0 1.0 |
| Patents | An OWFa 1.0 commitment for each final version |
| Name | Register "Tavola" as a trademark after a clearance search in M0. "Tavola-compatible" needs 100% results in the claimed class. |

`LICENSES/` holds each licence text, as REUSE 3.3 sets out. `REUSE.toml` maps each folder to its licence. The root `LICENSE` file repeats the Apache-2.0 text, so that GitHub shows it. The tree types that `@tavola/schemas` builds from `docs/spec/tree-types.md` keep its CC BY 4.0 licence. So do the rule registry rows that it builds from `docs/spec/rules.md`.

### 5.3 Roles

Five roles maintain the code, the specification and the docs. Each top-level folder of the repository has one owner role ([engineering §2](engineering.md#2-repository-layout)).

| Role | Maintains |
|---|---|
| Specification editor | Specification text, schemas, the example file, RFCs, governance texts, the docs |
| Core lead | `@tavola/core`, assets, schemas code, CLI, the binary, the Go and Python wrappers, the conformance harness |
| Renderer lead | `@tavola/view`, chart, diagram, extension host, PDF export, the publish action, browser tests |
| Security lead | Workflows, trusted viewer code, the security response process. The security lead meets the 7-day advisory rule. |
| Agent tools lead | LSP, indexer, MCP server, the VS Code client, the Agent Skill, the corpus |

## Decisions

The [decision register](decision-register.md) holds each record.

| Id | Title |
|---|---|
| [PKG-14](decision-register.md#06-packaging-governance-and-implementation-pkg) | Executable examples extracted into a JSON suite |
| [PKG-15](decision-register.md#06-packaging-governance-and-implementation-pkg) | Seven conformance classes and a language policy |
| [PKG-16](decision-register.md#06-packaging-governance-and-implementation-pkg) | Open licences and a trademark policy |
| [PKG-17](decision-register.md#06-packaging-governance-and-implementation-pkg) | Staged RFCs; a foundation after v1 |
| [PKG-18](decision-register.md#06-packaging-governance-and-implementation-pkg) | One TypeScript core; wrappers call one binary |
| [PKG-20](decision-register.md#06-packaging-governance-and-implementation-pkg) | One monorepo with a suite mirror |
| [BRW-03](decision-register.md#08-browser-rendering-architecture-brw) | TypeScript core behind a parser interface |
| [BRW-08](decision-register.md#08-browser-rendering-architecture-brw) | Three Browser Viewer profiles, three browser engines |
| [ENG-04](decision-register.md#09-engineering-platform-eng) | Single executable binary for six targets |
| [ENG-07](decision-register.md#09-engineering-platform-eng) | Wrappers with zero runtime dependencies |
| [ENG-13](decision-register.md#09-engineering-platform-eng) | Conformance suite through five adapters |
| [ENG-19](decision-register.md#09-engineering-platform-eng) | Stable addresses for published artefacts |
| [PPT-05](decision-register.md#07-powerpoint-decision-record-ppt) | No feature only for an export target |
| [U14](decision-register.md#owner-decisions-u) | Go and Python wrappers ship in v1 |

## Why this design

- **One core.** Each file has one meaning in every runtime, so a check and a display cannot disagree.
- **One binary for Go and Python.** V8 parsed a 50 KiB file 15 times faster than QuickJS on WebAssembly ([C08](conflict-log.md)). One binary also gives one output in every runtime.
- **Classes, not one claim.** A partial product, such as a validator, can claim conformance for what it does.
- **Observable browser tests.** Tests that check the display plan and the network log hold for every browser mode.

## Read next

- [Engineering](engineering.md): repository, tests, CI and releases.
- [Conformance case format](../spec/conformance.md).
- [Renderer interface](../spec/renderer-api.md): `render`, its options and the view object.
- [Roadmap](roadmap.md): when each class enters CI.
