# Engineering platform

> **Summary**
> - **What:** the repository layout, languages and tools, tests, pull request gates, CI, releases and supply chain.
> - **Who:** maintainers and contributors who build, test and release Tavola tools.
> - **Decision:** one repository with one owner role for each top-level folder. Tests run in eight layers, and one required check, `ci-ok`, gates each merge through a merge queue. GitHub Actions releases only signed, attested builds from a protected tag.

**Status:** current. **Read next:** [implementation](implementation.md), [pins](pins.md), [roadmap](roadmap.md).

## 1. Overview

```mermaid
flowchart LR
  PR["Pull request"] --> CI["ci.yml: lint, unit, build, conformance, browser, perf"]
  PR --> SEC["security.yml: CodeQL, dependency review"]
  CI --> OK["ci-ok: required check"]
  SEC --> OK
  OK --> MQ["Merge queue: three browser engines"]
  MQ --> MAIN["main"]
  MAIN --> VER["version.yml: Version packages pull request"]
  VER --> TAG["Release tag vX.Y.Z"]
  TAG --> BLD["release.yml: six binaries, packages, release folder"]
  BLD --> SIGN["Signatures, SHA256SUMS, SBOM, provenance"]
  SIGN --> OUT["GitHub release, npm, PyPI, Go tag"]
  NIGHT["nightly.yml: corpus, mutation, Safari, rebuild check"] -.-> MAIN
```

A release starts only from a protected tag. No release job reads a cache or any input from a pull request. The [pins](pins.md) give every tool and runtime version.

## 2. Repository layout

The code repository is `github.com/Obsidian-Owl/tavola`. CODEOWNERS gives each top-level folder one owner role ([implementation](implementation.md)). The `.github/` lines come last, so the security lead wins there.

| Folder | Content | Owner role |
|---|---|---|
| `.github/` | Workflows, CODEOWNERS, issue templates, rulesets as JSON | Security lead |
| `spec/` | Specification as Tavola files, `registry/`, `iana/` | Specification editor |
| `schemas/` | JSON Schemas 2020-12, the one source for all runtimes | Specification editor |
| `conformance/cases/`, `files/`, `results/` | JSON cases (CC0), exact input bytes, results for each implementation | Core lead |
| `conformance/browser/` | Playwright specs: profiles, leak matrix, visual tests, axe-core | Renderer lead |
| `conformance/corpus/` | 50 or more real documents | Agent tools lead |
| `examples/` | `quarterly-review.tavola.md`, the must-pass case | Specification editor |
| `packages/core`, `assets`, `schemas`, `cli` | TypeScript workspace: core packages and CLI | Core lead |
| `packages/view`, `chart`, `diagram`, `exthost`, `export-pdf` | TypeScript workspace: renderer packages | Renderer lead |
| `packages/lsp`, `index`, `vscode` | TypeScript workspace: agent tools | Agent tools lead |
| `go/` | Go module: `tavola`, `cmd/tavola-install`, `internal/proto` | Core lead |
| `python/` | Python package `tavola` (src layout) and tests | Core lead |
| `extensions/` | Contract schemas, scene schema, two sample extensions | Renderer lead |
| `skill/tavola/` | Agent Skill | Agent tools lead |
| `publish-action/` | Composite action for the `static` pre-render | Renderer lead |
| `tools/` | Specification extractor, conformance harness, code generators, fuzz, benchmarks, release scripts, lint rules | Core lead |
| `rfcs/`, `governance/`, `docs/`, `LICENSES/` | RFCs, governance, docs, licences | Specification editor |

The repository has no `export-pptx` package and no `core-wasm/` folder. Research code, such as Javy, lives on a branch, not in `main`.

## 3. Languages and tools

One `mise.toml` pins every tool and defines every task. CI runs the same tasks through `mise-action`, so `mise run ci` on a laptop gives the CI result.

| Concern | TypeScript | Go | Python |
|---|---|---|---|
| Runtime | Node; output ES2022 | Go | CPython |
| Workspace and build | pnpm workspaces with catalogs; `tsc -b`; esbuild for bundles | `go build` | uv workspace; hatchling with a hook that adds the binary |
| Lint | oxlint with type-aware rules and `eslint-plugin-no-unsanitized` | golangci-lint with `govet`, `staticcheck`, `errcheck`, `gosec`, `revive` | ruff |
| Format | Biome, formatter only | `gofmt` | `ruff format` |
| Types | TypeScript, `strict` and `isolatedDeclarations` | Compiler | mypy `--strict` |
| Package checks | publint, `@arethetypeswrong/cli`, knip | None | None |

| Library rule | Detail |
|---|---|
| Core dependencies | `@tavola/core` has two runtime dependencies: `micromark` and `micromark-extension-gfm`. |
| Tavola YAML | An in-house parser accepts the Tavola YAML subset and rejects all other YAML with a diagnostic. |
| Schemas | ajv compiles standalone validators at build time. `@tavola/schemas` has zero runtime dependencies. |
| Unicode tables | `tools/unicode-gen` makes the hidden-character tables from the Unicode Character Database. CI fails on a difference. |
| Node runtimes | `vscode-languageserver`, `@modelcontextprotocol/server`, `node:sqlite` with FTS5, `puppeteer-core` with Chrome for Testing `chrome-headless-shell` |
| Wrappers and binary | The Go and Python wrappers have zero runtime dependencies. The binary holds no native addon. |

The core lint rules ban I/O imports (`node:*`, `fs`, `path`, `child_process`), network globals such as `fetch`, `eval` and `new Function`, HTML sinks (`innerHTML`, `outerHTML`, `srcdoc`) and floating promises. `packages/view` uses the same rules, except `fetch`. Only `src/frames/trusted-types.ts` may set `srcdoc`, and the security lead owns it.

## 4. Dependencies

A runtime dependency is a package that ships in an npm `dependencies` field, the binary, a wheel or the release folder.

| Step | Admission rule |
|---|---|
| 1 | Open a "Dependency admission" issue. The core lead and the security lead approve it. |
| 2 | Allow MIT, ISC, 0BSD, BSD-2-Clause, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0 and MPL-2.0 (unmodified files only). Reject GPL, LGPL, AGPL and SSPL. |
| 3 | Show the need: the code would cost more than 200 lines, or it implements a standard. |
| 4 | Require a release in the last 12 months or a frozen specification, and an organisation or two maintainers. |
| 5 | Require no open HIGH advisory, and an OpenSSF Scorecard of 5.0 or more where one exists. |
| 6 | It fits the bundle chunk budget. It adds 10 or fewer packages to a Node runtime, and none to `@tavola/core`. |
| 7 | It has no install script. Record it in `docs/dependencies.md` with its owner role, and review it each year. |

| Pin and update rule | Detail |
|---|---|
| Exact pins | pnpm catalogs and three lockfiles in Git; `--frozen-lockfile` in CI |
| Release age | pnpm and Renovate wait 7 days for each new release. A security fix skips the wait. |
| pnpm settings | `minimumReleaseAge: 10080`, `trustPolicy: no-downgrade`, `blockExoticSubdeps: true`, `strictDepBuilds: true` |
| Update bot | Renovate opens update pull requests. Dependabot alerts stay on, and Dependabot pull requests stay off. |

## 5. Tests

### 5.1 Test layers

| Layer | TypeScript | Go | Python | When |
|---|---|---|---|---|
| 1 Unit | Vitest; browser mode for DOM units in `@tavola/view` | `go test -race -shuffle=on` | pytest | Each pull request |
| 2 Property and differential | fast-check; micromark against commonmark.js on the CommonMark and GFM examples | Fuzz seeds as unit tests | Hypothesis | Each pull request; more runs each night |
| 3 Conformance | `tools/conformance` harness ([implementation](implementation.md)) | Adapter `go/cmd/tavola-conformance-adapter` | Adapter `python -m tavola.conformance_adapter` | Each pull request; all adapters in the merge queue |
| 4 Security | Jazzer.js fuzz targets; sink lint; CodeQL | `go test -fuzz` | Hypothesis | Lint and CodeQL in each pull request; fuzz each night |
| 5 Browser | Playwright Test in three browser engines, three profiles, leak matrix | None | None | Chromium in each pull request; Firefox and WebKit in the merge queue; Safari each night |
| 6 Visual and accessibility | Playwright screenshots; `@axe-core/playwright` | None | None | With layer 5 |
| 7 Budgets | Size from the esbuild metafile; tinybench speed A/B test | `testing.B` | None | Each pull request and merge group |
| 8 Manual | NVDA, VoiceOver and TalkBack | None | None | Each minor release |

| Package | Lines | Branches | Mutation score |
|---|---|---|---|
| `@tavola/core`, `@tavola/assets`, `@tavola/schemas` | 95% | 90% | 80% at M2, 85% at M5 (Stryker) |
| `@tavola/view`, `chart`, `diagram`, `exthost` | 85% | 80% | Not measured |
| `cli`, `lsp`, `index`, `export-pdf` | 80% | 75% | Not measured |
| Go wrapper | 85% | Not measured | Not measured |
| Python wrapper | 90% | 85% | Not measured |

- A pull request MUST NOT lower the coverage of a package by more than 0.5 percentage points.
- Stryker runs on the changed core files in each pull request, with a 10-minute limit. A full run happens each Sunday.
- Tests are hermetic. A setup file fails any test that opens a socket or calls `fetch`.
- The conformance suite holds the expected trees. Only CLI text output may use Vitest snapshots.

### 5.2 Fuzz targets

Each night, three fuzz targets run for 20 minutes each, in rotation, in the private repository `Obsidian-Owl/tavola-fuzz`. A crash opens a private issue and a draft advisory. After the fix, the security lead adds the minimal input to `conformance/cases/`.

| # | Target | Oracle |
|---|---|---|
| F1 | `split(bytes)` | No exception; ranges cover the file in order |
| F2 | `parse(bytes)` | No exception; linear time; tree positions inside the file |
| F3 | Tavola YAML subset | The same JSON value as four other YAML parsers for each canonical input (EXP-18) |
| F4 | Asset section and base64 | A bad line never gives an asset; hashes match |
| F5 | Fence repair | The result parses with no open fence and no new diagnostic |
| F6 | Canonical writer | `parse(write(tree))` equals `tree` |
| F7 | CSV dataset parser | No exception; the row limit holds |
| F8 | Link and URL classifier | No `javascript:` or `data:` link survives |
| F9 | Scene checker | No element or attribute outside the allow-list |
| F10 | Signature line grammar | Accepts only the strict grammar |
| F11 | Fragment and citation parser | No exception; round trip |
| F12 | Binary protocol on standard I/O | A bad line gives an error response; the process stays alive |

## 6. Pull request gates

A ruleset requires `ci-ok`, the CodeQL jobs and `dependency-review`. `ci-ok` fails if any job that it needs fails or is cancelled. The [pins](pins.md) give the size and speed budgets.

| Gate | Tool | Threshold | Blocks the merge |
|---|---|---|---|
| Lint, format, types | oxlint, Biome, `tsc`, golangci-lint, ruff, mypy, publint, knip, REUSE | No finding | Yes |
| Workflow lint | actionlint, zizmor (`pedantic`) | No finding | Yes |
| Unit and property tests | Vitest, `go test`, pytest, fast-check, Hypothesis | All pass; coverage rules of §5.1 | Yes |
| Conformance | Harness: Node, binary, Go and Python adapters | 100%; example file; each requirement has a case | Yes |
| Browser | Playwright in Chromium | Profiles, leak matrix and sink checks pass | Yes |
| Accessibility | axe-core on each viewer case | Zero serious or critical issues | Yes |
| Size | esbuild metafile | Each bundle chunk at or under its budget; fail at 1 KB over | Yes |
| Speed | A/B test against the merge base on one runner | Median of 30 samples no more than 10% slower; one automatic rerun | Yes |
| Changeset | Changesets check | A changeset file, or the label `no-changeset` | Yes |
| Code scan | CodeQL with `security-extended`; dependency review | The required jobs pass | Yes |
| Full browser matrix | Playwright in Firefox and WebKit; visual baselines | Pass; pixel difference under 0.5% | Yes, in the merge queue |
| First render budget | Playwright trace in Chromium | Within budget | Yes, in the merge queue |

The label `full-matrix` runs the Firefox and WebKit jobs in the pull request. Absolute speed budgets run each night with a calibration factor. The specification editor records that factor in M0, from the EXP-06 benchmark.

## 7. CI on GitHub Actions

| Workflow | Triggers | Jobs |
|---|---|---|
| `ci.yml` | `pull_request`, `merge_group`, `push` to `main` | `lint`, `unit` (six cells), `build`, then `conformance`, `browser`, `perf`, then `ci-ok` |
| `security.yml` | `pull_request`, `push` to `main`, weekly | CodeQL for JavaScript and TypeScript, Go, Python and Actions; `dependency-review` on pull requests |
| `nightly.yml` | Schedule | Six binaries; wrappers on each OS; corpus; full mutation run (Sunday); Safari; rebuild check; OSV-Scanner; absolute budgets |
| `scorecard.yml` | `push` to `main`, weekly, `branch_protection_rule` | OpenSSF Scorecard, with results to code scan alerts |
| `version.yml` | `push` to `main` | Changesets opens the "Version packages" pull request, with a GitHub App token. |
| `release.yml` | Push of a tag `v*` | Builds, signatures, publication |
| `pages.yml` | `push` to `main` for `docs/`, `schemas/`, `conformance/results/` | Builds and deploys GitHub Pages |

| Ruleset setting | Rule |
|---|---|
| Pull request | One approval; code owner review; stale approvals dismissed; another person approves the last push; all conversations resolved |
| Merge queue | Squash merge; up to 5 pull requests in a group; 5 minutes maximum wait; 45-minute check timeout |
| History of `main` | Linear; signed commits; no force push; no deletion |
| Bypass | None. Release managers have no bypass. |
| Tags `v*` and `go/v*` | Only the release managers team creates them. No update, no deletion. |
| Repository | Immutable releases, secret scanning, push protection and private vulnerability reporting are on. |

| Workflow control | Enforced by |
|---|---|
| Each `uses:` has a full commit SHA; only GitHub-owned actions and a named list | Organisation actions policy; zizmor |
| `permissions: {}` at the top; `persist-credentials: false`; no `${{ }}` inside `run:`; no `pull_request_target` or fork `workflow_run`; no cache in `release.yml` and `nightly.yml` | zizmor |
| Fork pull requests need approval before the first run, and get no secrets and a read-only token. | Repository settings |
| npm and PyPI use OIDC, and no long-lived publish token exists. | Trusted publisher settings |
| Code signature secrets live only in the environment `release-signing`, with 2 release manager approvals. | Environment protection |
| Network egress is `audit` in M0, then `block` with an allow-list from M1. | harden-runner |
| A change to `.github/` needs the security lead. | CODEOWNERS |

| CI time target | Value |
|---|---|
| Pull request, push to `ci-ok` | 12 minutes at p90 |
| Merge queue group | 25 minutes at p90 |
| Night run | 90 minutes |
| Release, tag to npm | 45 minutes, plus the notarisation wait |

## 8. Releases

| Rule | Detail |
|---|---|
| Format version | `MAJOR.MINOR`, in the file and in `@tavola/core` ([packaging](packaging.md)) |
| Package version | One SemVer `X.Y.Z` for npm `@tavola/*`, PyPI `tavola`, the Go module, the binary, the release folder and the Agent Skill |
| Before v1 | `0.Y.Z` from M1; `1.0.0-rc.N` in M5 (PyPI `1.0.0rcN`); `1.0.0` at v1 |
| Changelog | Changesets writes `CHANGELOG.md` and the release notes. |
| Train | A minor release every 6 weeks after v1. Patch releases when needed. |
| Support | The newest minor gets all fixes. The previous minor gets security fixes for 3 months, and the previous major for 12 months. |

| Artefact | Channel | Identity and integrity |
|---|---|---|
| `@tavola/*` packages | npm | Trusted publishing from `release.yml`; npm provenance |
| `tavola` wheels, one for each target | PyPI | Trusted publishing; PEP 740 attestations; no source distribution |
| Go module | Tag `go/vX.Y.Z` | `sum.golang.org`. A bot pull request first writes the binary hashes into `go/internal/release/checksums.go`. |
| Binary | GitHub release assets | `SHA256SUMS`; SLSA provenance; macOS Developer ID with notarisation; Windows Authenticode through SignPath Foundation |
| Release folder | GitHub release asset, and inside `@tavola/view` | `tavola-release.json` lists the SHA-384 SRI value of each file. |
| Viewer web app | GitHub Pages | The same files as the release folder |
| VS Code client, if in scope | VS Code Marketplace and Open VSX | Publisher tokens in the environment `editors` only |

If SignPath Foundation rejects the project, Windows signatures use Azure Artifact Signing or an OV certificate in a cloud HSM. Open item O13 asks whether the organisation can hold the Apple and Windows identities.

| Day | Advisory step for a HIGH or CRITICAL issue | Owner |
|---|---|---|
| 0 | A report arrives by private vulnerability reporting, or an OSV alert names an engine. | Security lead |
| 0 to 2 | Triage with CVSS 4.0; open a draft GitHub security advisory; request a CVE. | Security lead |
| 2 to 5 | Fix in the private fork of the advisory; add a conformance case or a leak test. | Folder owner |
| 5 to 6 | Merge to `main` and `release/X.Y`; tag the patch; two release managers approve. | Release managers |
| 7 | Publish the advisory; update the `tavola-csp.json` hashes; list the fix in the release notes. | Security lead |

The 7 days count from the advisory. `SECURITY.md` gives the scope, acknowledgement in 2 business days, the 7-day fix and 90-day coordinated disclosure.

## 9. Provenance and supply chain

| Control | Rule |
|---|---|
| SBOM | Syft writes SPDX and CycloneDX JSON for each binary, wheel and release folder. `actions/attest-sbom` signs them. |
| Provenance | `actions/attest-build-provenance` for each file in `SHA256SUMS` and each wheel |
| SLSA | Build Level 2 from the first release in M1. Build Level 3 from `1.0.0-rc.1`, in the reusable workflow `build-release.yml`. |
| Reproducible builds | `SOURCE_DATE_EPOCH` from the tag commit; sorted tar names, fixed owner and `gzip -n`; fixed zip times. Each night, a new runner rebuilds the newest release and compares the unsigned SHA-256 values. |
| Code scan | CodeQL, oxlint security rules, `gosec`, ruff `S` rules, zizmor |
| Vulnerability scans | Dependabot alerts; OSV-Scanner on the three lockfiles each night; govulncheck; pip-audit |
| Secrets | Secret scanning with push protection |
| Scorecard | OpenSSF Scorecard each week: 7.5 or more at M4, 8.0 or more at M5. OpenSSF Best Practices "passing" by M5. |

Users check artefacts with the commands in [implementation](implementation.md).

## 10. Milestone gates

Each milestone also has a platform gate. The [roadmap](roadmap.md) gives the gates. The [archive analysis 09](../archive/analysis/09-engineering-platform.md) holds the draft workflow, Renovate, CODEOWNERS and `mise.toml` files as evidence.

## 11. Decisions

| Id | Decision |
|---|---|
| [ENG-01](decision-register.md) | Build on one Node LTS line, TypeScript, Go and Python; target ES2022. |
| [ENG-02](decision-register.md) | Limit the core to micromark, an in-house YAML parser and precompiled ajv. |
| [ENG-03](decision-register.md) | Use small libraries for LSP, MCP, search and PDF; no native addon. |
| [ENG-04](decision-register.md) | Build the binary for six targets; ship it in wheels; Go installs it by hash. |
| [ENG-05](decision-register.md) | Admit dependencies by checklist; pin exactly; wait 7 days. |
| [ENG-06](decision-register.md) | Use pnpm, `tsc`, esbuild, oxlint and Biome. |
| [ENG-07](decision-register.md) | Give the wrappers zero runtime dependencies. |
| [ENG-08](decision-register.md) | Pin all tools and tasks in one `mise.toml`. |
| [ENG-09](decision-register.md) | One repository, one owner role for each top-level folder. |
| [ENG-10](decision-register.md) | Eight test layers; coverage and mutation targets for the core. |
| [ENG-11](decision-register.md) | Property tests in each pull request; 12 private fuzz targets each night. |
| [ENG-12](decision-register.md) | Size, speed and accessibility gates in each pull request. |
| [ENG-13](decision-register.md) | Run the conformance suite through five adapters. |
| [ENG-14](decision-register.md) | Seven workflows, one required check, a merge queue and rulesets. |
| [ENG-15](decision-register.md) | Harden each workflow with checks that fail. |
| [ENG-16](decision-register.md) | One SemVer version for all artefacts; a 7-day advisory path. |
| [ENG-17](decision-register.md) | Trusted publishing; signed, immutable release assets. |
| [ENG-18](decision-register.md) | SBOMs, provenance, SLSA Build Level 3 by M5, reproducible builds. |
| [ENG-19](decision-register.md) | Stable addresses for the suite, the schemas and the Agent Skill. |
| [ENG-20](decision-register.md) | One platform gate at the end of each milestone. |

## 12. Why this design

- **One repository.** One pull request changes the specification, the schemas, the tests and every runtime together.
- **One required check.** An aggregate check keeps the ruleset stable when the test matrix changes. The merge queue keeps `main` green.
- **Gates, not guidance.** Each workflow control fails a pull request when someone removes it.
- **No stored publish tokens.** Trusted publishing leaves no token to steal, and each artefact has a public build record.

## 13. Read next

- [Implementation](implementation.md): the core, packages, install and conformance classes.
- [Pins](pins.md): every version, budget and limit.
- [Roadmap](roadmap.md): the platform gate of each milestone.
