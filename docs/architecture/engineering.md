# Engineering platform

> **Summary**
> - **What:** the repository layout, languages and tools, tests, pull request gates, CI, releases and supply chain.
> - **Who:** maintainers and contributors who build, test and release Tavola tools.
> - **Decision:** one repository, with one owner role for each top-level folder. Three required checks gate each merge through a merge queue. Releases come only from a protected tag, signed and attested.

**Status:** current. **Read next:** [implementation](implementation.md), [pins](pins.md#7-tools), [roadmap](roadmap.md#22-platform-gates).

## 1. From pull request to release

A change passes three required checks and a merge queue. A protected tag then starts the release.

```mermaid
flowchart LR
  accTitle: From pull request to release
  accDescr: A pull request runs the ci and security workflows. Three required checks gate the merge, ci-ok from ci.yml and the CodeQL and dependency-review jobs from security.yml. The merge queue then runs three browser engines. A protected tag starts the signed release.
  PR["Pull request"] --> CI["ci.yml: lint, unit, build, conformance, browser, performance, mutation"]
  PR --> SEC["security.yml: CodeQL, dependency-review"]
  CI --> OK["ci-ok: aggregate check"]
  OK -->|"required check"| MQ["Merge queue: three browser engines"]
  SEC -->|"two required checks"| MQ
  MQ --> MAIN["main"]
  MAIN --> VER["version.yml: Version packages pull request"]
  VER --> TAG["Release tag vX.Y.Z"]
  TAG --> BLD["release.yml: six binaries, packages, release folder"]
  BLD --> SIGN["Signatures, SHA256SUMS, SBOM, provenance"]
  SIGN --> OUT["GitHub release, npm, PyPI, Go tag"]
  NIGHT["nightly.yml: corpus, mutation, Safari, rebuild check"] -.-> MAIN
```

A release starts only from a protected tag. No release job reads a cache or any input from a pull request. The [pins](pins.md#7-tools) give every tool version, and [pins §4](pins.md#4-runtimes) every runtime version.

## 2. Repository layout

The code repository is `github.com/Obsidian-Owl/tavola`. CODEOWNERS gives each top-level folder one owner role ([implementation §5.3](implementation.md#53-roles)). The `.github/` lines come last, so the security lead wins there.

| Folder | Content | Owner role |
|---|---|---|
| `.github/` | Workflows, CODEOWNERS, issue templates, rulesets as JSON | Security lead |
| `spec/` | Specification as Tavola files, `registry/`, `iana/` | Specification editor |
| `schemas/` | Examples of each JSON Schema ([U44](decision-register.md#owner-decisions-u)). The schemas sit in `docs/spec/schemas/` until a slice publishes them. | Specification editor |
| `conformance/cases/`, `files/`, `results/` | JSON cases (CC0), exact input bytes, results for each implementation | Core lead |
| `conformance/browser/` | Playwright specs: Browser Viewer profiles, leak matrix, visual tests, axe-core | Renderer lead |
| `conformance/corpus/` | 50 or more real documents | Agent tools lead |
| `examples/` | `quarterly-review.tavola.md`, the must-pass case | Specification editor |
| `packages/core`, `assets`, `schemas`, `cli` | TypeScript workspace: `@tavola/core`, its asset and schema packages, and the CLI | Core lead |
| `packages/view`, `chart`, `diagram`, `exthost`, `export-pdf` | TypeScript workspace: renderer packages | Renderer lead |
| `packages/lsp`, `index`, `vscode` | TypeScript workspace: agent tools | Agent tools lead |
| `go/` | Go module: `tavola`, `cmd/tavola-install`, `internal/proto` | Core lead |
| `python/` | Python package `tavola` (src layout) and tests | Core lead |
| `extensions/` | Contract schemas, scene schema, two sample extensions | Renderer lead |
| `skill/tavola/` | Agent Skill | Agent tools lead |
| `publish-action/` | Composite action for the `static` pre-render | Renderer lead |
| `tools/` | Specification extractor, conformance harness, code generators, fuzz, benchmarks, release scripts, lint rules | Core lead |
| `rfcs/`, `governance/`, `docs/`, `LICENSES/` | RFCs, governance, docs, licences | Specification editor |

Research code, such as Javy, stays on a branch, not in `main`.

## 3. Languages and tools

One `mise.toml` pins every tool and defines every task. CI runs the same tasks through `mise-action`, so `mise run ci` on a laptop gives the CI result.

| Concern | TypeScript | Go | Python |
|---|---|---|---|
| Runtime | Node; output in the [ECMAScript](pins.md#3-standards) version of the pins | Go | CPython |
| Workspace and build | pnpm workspaces with catalogs; `tsc -b`; esbuild for bundles | `go build` | uv workspace; hatchling with a hook that adds the binary |
| Lint | oxlint with type-aware rules, `eslint-plugin-no-unsanitized` and `eslint-plugin-regexp` | golangci-lint with `govet`, `staticcheck`, `errcheck`, `gosec`, `revive` | ruff |
| Format | Biome, formatter only | `gofmt` | `ruff format` |
| Types | TypeScript, `strict` and `isolatedDeclarations` | Compiler | mypy `--strict` |
| Package checks | publint, `@arethetypeswrong/cli`, knip | None | None |

| Library rule | Detail |
|---|---|
| Core dependencies | `@tavola/core` has seven runtime dependencies (U50, U55). They are `micromark`, `micromark-extension-gfm`, four helpers that micromark already uses and `@tavola/schemas`. The helpers are listed because pnpm lets code import only listed packages ([pins §6](pins.md#6-libraries)). |
| Tavola YAML | An in-house parser accepts the Tavola YAML subset and rejects all other YAML with a diagnostic. |
| Schemas | ajv compiles standalone validators at build time. `@tavola/schemas` has zero runtime dependencies. |
| Unicode tables | `tools/unicode-gen` makes the hidden-character tables from the Unicode Character Database of the [pinned Unicode version](pins.md#3-standards). CI fails on a difference. |
| Node runtimes | `vscode-languageserver`, `@modelcontextprotocol/server`, `node:sqlite` with FTS5, `puppeteer-core` with Chrome for Testing `chrome-headless-shell` |
| Wrappers and binary | The Go and Python wrappers have zero runtime dependencies. The binary holds no native addon. |

The lint rules of `@tavola/core` and `@tavola/assets` ban I/O imports (`node:*`, `fs`, `path`, `child_process`) and network globals such as `fetch`. They also ban `eval`, `new Function`, HTML sinks (`innerHTML`, `outerHTML`, `srcdoc`) and floating promises. `packages/view` uses the same rules, except `fetch`. Only `src/frames/trusted-types.ts` can set `srcdoc`, and the security lead maintains it.

Regular expressions in `packages/core/src`, `packages/assets/src` and `packages/cli/src` must run in linear time on hostile input (SEC-17). Two lint rules of `eslint-plugin-regexp` catch a quadratic regex: `no-super-linear-move` and `no-super-linear-backtracking`. A unit test fails on a lint comment or a second lint config that could turn either rule off. No lint rule catches a regex that runs out of stack on millions of repeats of a group. So a review applies this rule. "Large input" is input that can be longer than the body byte limit of [pins §10](pins.md#10-resource-limits), such as an asset section or a serve request.

- **No repeated group on large input.** A regex that can read large input has no repeated group, such as `(…)*` or `(…)+`. It uses a character class and checks in code instead.
- **A test at the limit.** Each regex with a repeated group has a test that repeats each group up to the smallest pins §10 limit on its input.

## 4. Dependencies

A runtime dependency is a package that ships in an npm `dependencies` field, the binary, a wheel or the release folder.

| Step | Admission rule |
|---|---|
| 1 | Open a "Dependency admission" issue. The core lead and the security lead approve it. |
| 2 | Allow MIT, ISC, 0BSD, BSD-2-Clause, BSD-3-Clause, Apache-2.0, BlueOak-1.0.0 and MPL-2.0 (unmodified files only). [U49](decision-register.md#owner-decisions-u) also allows EPL-2.0 for elkjs only. [U80](decision-register.md#owner-decisions-u) allows OFL-1.1 for the four viewer fonts only. Reject GPL, LGPL, AGPL and SSPL. |
| 3 | Show the need: the code would cost more than 200 lines, or it implements a standard. |
| 4 | Require a release in the last 12 months or a frozen specification, and an organisation or two maintainers. |
| 5 | Require no open HIGH finding, and an OpenSSF Scorecard of 5.0 or more where one exists. |
| 6 | It fits the bundle chunk budget. It adds 10 or fewer packages to a Node runtime, and none to `@tavola/core`. |
| 7 | It has no install script. Record it in `docs/dependencies.md` with its owner role, and review it each year. |

| Pin and update rule | Detail |
|---|---|
| Exact pins | pnpm catalogs and three lockfiles in Git; `--frozen-lockfile` in CI |
| Release age | pnpm and Renovate wait for each new release, as the [pins](pins.md#13-release-rules) state. A security patch skips the wait. |
| pnpm settings | `trustPolicy: no-downgrade`, `blockExoticSubdeps: true`, `strictDepBuilds: true` |
| Update bot | Renovate opens update pull requests. Dependabot alerts stay on, and Dependabot pull requests stay off. |

## 5. Tests

### 5.1 Test layers

| Test layer | TypeScript | Go | Python | When |
|---|---|---|---|---|
| 1 Unit | Vitest; Vitest browser mode for DOM units in `@tavola/view` | `go test -race -shuffle=on` | pytest | Each pull request |
| 2 Property and differential | fast-check; micromark against commonmark.js on the CommonMark and GFM examples | Fuzz seeds as unit tests | Hypothesis | Each pull request; more runs each night |
| 3 Conformance | `tools/conformance` harness | Adapter `go/cmd/tavola-conformance-adapter` | Adapter `python -m tavola.conformance_adapter` | [Implementation §4.2](implementation.md#42-cases-and-the-suite) gives where each adapter runs. |
| 4 Security | Jazzer.js fuzz targets; sink lint; CodeQL | `go test -fuzz` | Hypothesis | Lint and CodeQL in each pull request; fuzz each night |
| 5 Browser | Playwright Test in three browser engines, three Browser Viewer profiles, leak matrix | None | None | Chromium in each pull request; Firefox and WebKit in the merge queue; Safari each night |
| 6 Visual and accessibility | Playwright screenshots; `@axe-core/playwright` | None | None | With test layer 5 |
| 7 Budgets | Size from the esbuild metafile; tinybench speed A/B test | `testing.B` | None | Each pull request and merge group |
| 8 Manual | NVDA, VoiceOver and TalkBack | None | None | Each minor release |

| Test layer | Count at v1 (target) |
|---|---|
| 1 Unit | 2,500 tests |
| 2 Property and differential | 120 properties, with the [runs in pins](pins.md#121-coverage-and-mutation-score); 10,000 runs each night |
| 3 Conformance | 1,200 cases, the example file, 50 corpus files |
| 4 Security | 12 fuzz targets; lint and CodeQL |
| 5 Browser | Display, leak and sink cases in three Browser Viewer profiles |
| 6 Visual and accessibility | 150 screenshots; axe-core on each viewer case |
| 7 Budgets | 5 size budgets, 9 speed benchmarks |
| 8 Manual | One pass with each screen reader, at each minor release |

[Pins §9](pins.md#9-time-budgets) gives the time of each test layer in a pull request.

CI target: `tavola check` on 1,000 files has a time budget in [pins §9](pins.md#9-time-budgets).

The [pins](pins.md#121-coverage-and-mutation-score) give the coverage and mutation targets of each package, and the Stryker run rules.

- Tests are hermetic. A setup file fails any test that opens a socket or calls `fetch`.
- The conformance suite holds the expected trees. Only CLI text output can use Vitest snapshots.

### 5.2 Fuzz targets

Each night, the 12 fuzz targets take turns to run in the private repository `Obsidian-Owl/tavola-fuzz`. [Pins §9](pins.md#9-time-budgets) gives the number of targets in each night and the time of each run. A crash opens a private issue and a draft advisory. After the patch, the security lead adds the minimal input to `conformance/cases/`.

| # | Target | Oracle |
|---|---|---|
| F1 | `split(bytes)` | No exception; ranges cover the file in order |
| F2 | `parse` ([implementation §2](implementation.md#2-one-core)) | No exception; linear time, except micromark's own cases of O46; tree positions inside the file |
| F3 | Tavola YAML subset | The same JSON value as `yaml`, ruamel.yaml, goccy/go-yaml and PyYAML for each canonical input |
| F4 | Asset section and base64 | A line that fails the asset grammar never gives an asset; hashes match |
| F5 | Fence repair | The result parses with no open fence and no new diagnostic |
| F6 | Canonical writer | `parse(write(tree))` equals `tree` |
| F7 | CSV dataset parser | No exception; the row limit holds |
| F8 | Link and URL classifier | No `javascript:` or `data:` target stays a link |
| F9 | Scene checker | No element or attribute outside the allow-list |
| F10 | Signature line grammar | Accepts only the strict grammar |
| F11 | Fragment and citation parser | No exception; round trip |
| F12 | Binary protocol on standard I/O | A line that is not a valid request gives an error response; the process stays alive |

## 6. Pull request gates

A ruleset requires three checks: `ci-ok`, the CodeQL jobs and `dependency-review` ([C45](conflict-log.md)). `ci-ok` fails if any job that it needs fails or stops. It does not need the `mutation` job. The [pins](pins.md#8-bundle-chunk-budgets) give the size budgets, and [pins §9](pins.md#9-time-budgets) the speed budgets.

| Gate | Tool | Threshold | Blocks the merge |
|---|---|---|---|
| Lint, format, types | oxlint, Biome, `tsc`, golangci-lint, ruff, mypy, publint, knip, REUSE | No finding | Yes |
| Workflow lint | actionlint, zizmor (`pedantic`) | No finding | Yes |
| Unit and property tests | Vitest, `go test`, pytest, fast-check, Hypothesis | All pass; coverage targets hold | Yes |
| Conformance | Harness: Node, binary, Go and Python adapters; the browser adapter runs in the Browser gate | 100%; example file; each requirement has a case | Yes |
| Browser | Playwright in Chromium | Browser Viewer profiles, leak matrix and sink checks pass | Yes |
| Accessibility | axe-core on each viewer case | Zero serious or critical issues | Yes |
| Size | esbuild metafile | Each bundle chunk within its budget | Yes |
| Speed | A/B test against the merge base on one runner | Within the speed regression budget | Yes |
| Mutation | Stryker on the changed files of `@tavola/core`, `@tavola/assets` and `@tavola/schemas` | Within its [time budget](pins.md#9-time-budgets); reports the [mutation score](pins.md#121-coverage-and-mutation-score) | No; it reports |
| Factory | Trace matrix, red-first, scenario test changes, CALM, ratchets ([factory §5](../factory/README.md#5-proof-by-tests)) | Each check passes | Yes |
| Changeset | Changesets check | A changeset file, or the label `no-changeset` | Yes |
| Code scan | CodeQL with `security-extended`; dependency review | The required jobs pass | Yes |
| Full browser matrix | Playwright in Firefox and WebKit; visual baselines | Pass; pixel difference under the [limit in pins](pins.md#121-coverage-and-mutation-score) | Yes, in the merge queue |
| First render budget | Playwright trace in Chromium | Within budget | Yes, in the merge queue |

The label `full-matrix` runs the Firefox and WebKit jobs in the pull request. The other absolute speed budgets run each night.

## 7. CI on GitHub Actions

| Workflow | Triggers | Jobs |
|---|---|---|
| `ci.yml` | `pull_request`, `merge_group`, `push` to `main` | `lint`, `unit` (six matrix jobs), `build`, then `conformance`, `browser`, `perf`, `mutation`, then `ci-ok` |
| `security.yml` | `pull_request`, `push` to `main`, weekly | CodeQL for JavaScript and TypeScript, Go, Python and Actions; `dependency-review` on pull requests |
| `nightly.yml` | Schedule | Six binaries; wrappers on each OS; corpus; full mutation run (Sunday); Safari; rebuild check; OSV-Scanner; absolute budgets |
| `scorecard.yml` | `push` to `main`, weekly, `branch_protection_rule` | OpenSSF Scorecard, with results to code scan alerts |
| `version.yml` | `push` to `main` | Changesets opens the "Version packages" pull request, with a GitHub App token. |
| `release.yml` | Push of a tag `v*` | Builds, signatures, publication |
| `pages.yml` | `push` to `main` for `docs/`, `schemas/`, `conformance/results/` | Builds and deploys GitHub Pages |

The release managers are the GitHub team that creates release tags and approves the jobs of the `release-signing` environment.

| Ruleset option | Rule |
|---|---|
| Pull request | No approval count. Code owner review is off while one maintainer works alone (U25). Turn it back on when a second maintainer joins, with approval of the last push by another person. CODEOWNERS lists only the high and medium risk paths ([factory §10](../factory/README.md#10-risk-classes-and-merge), ENG-21). The ruleset dismisses stale approvals, and each conversation needs a resolution |
| Merge queue | Squash merge; the group size, wait and timeout are in [pins §9](pins.md#9-time-budgets) |
| History of `main` | Linear; signed commits; no force push; no deletion |
| Bypass | Repository admins, on pull requests only, while one maintainer works alone (U24). Use it only when the merge queue cannot run. Release managers have no bypass. |
| Tags `v*` and `go/v*` | Only the team of release managers creates them. No update, no deletion. |
| Repository | The repository turns on immutable releases, secret scans with push protection, and private vulnerability reports. |

| Workflow control | Control that applies it |
|---|---|
| Each `uses:` has a full commit SHA; only GitHub-owned actions and a named list | Organisation actions policy; zizmor |
| `permissions: {}` at the top; `persist-credentials: false`; no `${{ }}` inside `run:`; no `pull_request_target` or fork `workflow_run`; no cache in `release.yml` and `nightly.yml` | zizmor |
| Fork pull requests need approval before the first run, and get no secrets and a read-only `GITHUB_TOKEN`. | Repository settings |
| npm and PyPI use OIDC, and no long-lived publish token exists. | Trusted publisher settings |
| The secrets for code signatures live only in the environment `release-signing`, with 2 release manager approvals. While one maintainer works alone, a release tag and its `release-signing` jobs need 1, with the controls of U58. | Environment protection |
| The panel and post jobs of the [review workflow](../factory/README.md#9-reviews) run in the environment `factory-review`, so each job can read every secret of it. Each job names only the secret that it needs. GitHub lists each run of these jobs as a deployment. | Environment secrets; `review.yml` |
| Network egress is `audit` in M0, then `block` with an allow-list from M1. On macOS and Windows runners, the free tier of harden-runner has audit mode only. The binary jobs there hold no secret, read the repository only and keep no credentials (U66). | harden-runner |
| A change to `.github/` needs the security lead. | CODEOWNERS |

The [pins](pins.md#9-time-budgets) give the CI time targets.

## 8. Releases

[§1](#1-from-pull-request-to-release) shows the release flow, [§7](#7-ci-on-github-actions) gives the protected tag and the signing environment, and [§9](#9-provenance-and-supply-chain) gives the SBOM and provenance.

| Rule | Detail |
|---|---|
| Format version | `MAJOR.MINOR`, in the file and in `@tavola/core` ([packaging §4](packaging.md#4-versions)) |
| Package version | One SemVer `X.Y.Z` for npm `@tavola/*`, PyPI `tavola`, the Go module, the binary, the release folder and the Agent Skill |
| Changelog | Changesets writes `CHANGELOG.md` and the release notes. |
| Pre-release names | npm `1.0.0-rc.1` with dist-tag `next`; PyPI `1.0.0rc1`; Go `go/v1.0.0-rc.1` |
| Train and support | The [pins](pins.md#13-release-rules) give the release train, the support periods and the versions before v1. |

| Artefact | Channel | Identity and integrity |
|---|---|---|
| `@tavola/*` packages | npm | Trusted publishing from `release.yml`; npm provenance |
| `tavola` wheels, one for each target | PyPI | Trusted publishing; PEP 740 attestations; no source distribution |
| Go module | Tag `go/vX.Y.Z` | `sum.golang.org`. A bot pull request first writes the binary hashes into `go/internal/release/checksums.go`. |
| Binary | GitHub release assets | `SHA256SUMS`; SLSA provenance; macOS Developer ID with notarisation; Windows Authenticode through SignPath Foundation |
| Release folder | GitHub release asset, and inside `@tavola/view` | `tavola-release.json` lists the SHA-384 SRI value of each file. |
| Viewer web app | GitHub Pages | The same files as the release folder |
| VS Code client, if it ships (open item [O31](open-items.md)) | VS Code Marketplace and Open VSX | Marketplace publish tokens in the environment `editors` only |

If SignPath Foundation rejects the project, Windows signatures use Azure Artifact Signing or an OV certificate in a cloud HSM. Open item O13 asks whether the organisation can hold the Apple and Windows identities.

These steps meet the 7-day advisory rule of the [pins](pins.md#13-release-rules) for a [HIGH finding](../glossary.md#25-code-and-process).

| Day | Advisory step for a HIGH finding | Owner role |
|---|---|---|
| 0 | Day 0, as the [7-day advisory rule](pins.md#13-release-rules) defines it | Security lead |
| 0 to 2 | Triage with [CVSS](pins.md#3-standards); open a draft security advisory on GitHub; request a CVE. | Security lead |
| 2 to 5 | Write the patch in the private fork of the advisory; add a conformance case or a leak test. | CODEOWNERS reviewer of the folder |
| 5 to 6 | Merge to `main` and `release/X.Y`; tag the patch; two release managers approve, or one while one maintainer works alone (U58). | Release managers |
| 7 | Publish the advisory; update the `tavola-csp.json` hashes; list the patch in the release notes. | Security lead |

The [pins](pins.md#13-release-rules) give day 0 and the times for acknowledgement and disclosure. `SECURITY.md` links these times, and states the scope and the supported versions.

## 9. Provenance and supply chain

| Control | Rule |
|---|---|
| SBOM | Syft writes SPDX and CycloneDX JSON for each binary, wheel and release folder. `actions/attest-sbom` signs them. |
| Provenance | `actions/attest-build-provenance` for each file in `SHA256SUMS` and each wheel |
| SLSA | Build Level 3 moves the build into a reusable workflow, `build-release.yml`, that `release.yml` calls. It is part of `release.yml`, not an eighth workflow. The [pins](pins.md#13-release-rules) give the SLSA level of each release. |
| Reproducible builds | `SOURCE_DATE_EPOCH` from the tag commit; sorted tar names, fixed tar user and group ids, and `gzip -n`; fixed zip times |
| Rebuild check | Each night, a new runner rebuilds the newest release and compares the unsigned SHA-256 values. |
| Code scan | CodeQL, oxlint security rules, `gosec`, ruff `S` rules, zizmor |
| Vulnerability scans | Dependabot alerts; OSV-Scanner on the three lockfiles each night; govulncheck; pip-audit |
| Secrets | GitHub secret scans, with push protection |
| Scorecard | OpenSSF Scorecard each week. The [platform gates](roadmap.md#22-platform-gates) set the target score. |

Users check artefacts with the commands in [implementation §3.3](implementation.md#33-install). Each milestone ends with a platform gate, which [roadmap §2.2](roadmap.md#22-platform-gates) gives.

## Decisions

The [decision register](decision-register.md) and the [conflict log](conflict-log.md) hold each record.

| Id | Title |
|---|---|
| [ENG-01](decision-register.md#09-engineering-platform-eng) | Runtimes and their supported ranges |
| [ENG-02](decision-register.md#09-engineering-platform-eng) | Core limited to micromark, in-house YAML, precompiled ajv |
| [ENG-03](decision-register.md#09-engineering-platform-eng) | Pinned Node libraries; no native addon |
| [ENG-04](decision-register.md#09-engineering-platform-eng) | Single executable binary for six targets |
| [ENG-05](decision-register.md#09-engineering-platform-eng) | Dependency checklist, exact pins, 7-day wait |
| [ENG-06](decision-register.md#09-engineering-platform-eng) | pnpm, `tsc`, esbuild, oxlint and Biome |
| [ENG-07](decision-register.md#09-engineering-platform-eng) | Wrappers with zero runtime dependencies |
| [ENG-08](decision-register.md#09-engineering-platform-eng) | One `mise.toml` for tools and tasks |
| [ENG-09](decision-register.md#09-engineering-platform-eng) | One repository, one owner role per folder |
| [ENG-10](decision-register.md#09-engineering-platform-eng) | Eight test layers with coverage targets |
| [ENG-11](decision-register.md#09-engineering-platform-eng) | Property tests per pull request; nightly fuzz rotation |
| [ENG-12](decision-register.md#09-engineering-platform-eng) | Size, speed and accessibility gates |
| [ENG-13](decision-register.md#09-engineering-platform-eng) | Conformance suite through five adapters |
| [ENG-14](decision-register.md#09-engineering-platform-eng) | Seven workflows, three required checks, merge queue |
| [ENG-15](decision-register.md#09-engineering-platform-eng) | Harden workflows with checks that fail |
| [ENG-16](decision-register.md#09-engineering-platform-eng) | One SemVer version; 7-day advisory rule |
| [ENG-17](decision-register.md#09-engineering-platform-eng) | Trusted publishing; signed, immutable releases |
| [ENG-18](decision-register.md#09-engineering-platform-eng) | SBOMs, provenance, SLSA, reproducible builds |
| [ENG-19](decision-register.md#09-engineering-platform-eng) | Stable addresses for published artefacts |
| [ENG-20](decision-register.md#09-engineering-platform-eng) | One platform gate for each milestone |
| [ENG-21](decision-register.md#09-engineering-platform-eng) | Risk classes set who approves a merge |
| [C45](conflict-log.md) | Three required checks, not one |

## Why this design

- **One repository.** One pull request changes the specification, the schemas, the tests and every runtime together.
- **One aggregate check.** `ci-ok` keeps the ruleset stable when the test matrix changes. The merge queue makes sure that every test passes on `main`.
- **Gates, not guidance.** Each workflow control fails a pull request when someone removes it.
- **No stored publish tokens.** Trusted publishing leaves no publish token to steal, and each artefact has a public build record.

## Read next

- [Implementation](implementation.md): the core, packages, install and conformance classes.
- [Pins](pins.md#1-what-this-file-holds): every version, budget and limit.
- [Roadmap](roadmap.md#22-platform-gates): the platform gate of each milestone.
