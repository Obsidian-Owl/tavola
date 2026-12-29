# Delivery roadmap

> **Summary**
> - **What:** the v1 work cut into slices. Each slice is one outcome that one session takes through the factory, with its needs, paths and proof.
> - **Who:** the project lead, who picks the next slices, and each agent or person who builds one.
> - **Decision:** build any slice whose needs are done. Freeze contracts before fan-out. Each session designs its own slice inside its outcome, paths and proof.

**Status:** current. **Read next:** [milestones](roadmap.md#1-milestones), [exit criteria](roadmap.md#2-exit-criteria-and-platform-gates), [factory steps](../factory/README.md#3-steps-and-gates), [goal tracker](goal-tracker.md#1-features).

## 1. How to use this roadmap

[Roadmap §1](roadmap.md#1-milestones) gives the milestones, and [roadmap §2](roadmap.md#2-exit-criteria-and-platform-gates) gives what closes each one. This file cuts that plan into slices. One slice is one feature folder, from brief to merge.

```mermaid
flowchart LR
  accTitle: Life of one slice
  accDescr: The project lead picks a ready slice. A session writes the brief with the slice id, then runs the factory steps from spec to merge. The merge sets the slice to Done, and slices that need it become ready.
  A(["Ready slice"]) --> B["Brief names the slice id"]
  B --> C["Spec, plan, tasks"]
  C --> D["Red tests, code, verify"]
  D --> E["Review and merge"]
  E --> F(["Done"])
  F -.->|"opens"| G(["Next ready slices"])
```

| Step | Who | Action |
|---|---|---|
| Pick | Project lead | Choose a slice with Status Ready. Keep the work in flight within the limit of §2. |
| Scope | Session | Run `/speckit-factory-scope SL-nn`. The brief names the slice and sets the lane and the appetite. |
| Claim | Session | In the brief pull request, set Status to In flight, with a link to the feature folder. |
| Build | Session | Follow the [factory steps](../factory/README.md#3-steps-and-gates). Choose the design, the API, the tasks and the tests. |
| Close | Session | In the last pull request, set Status to Done. Set each slice whose needs are now all done to Ready. |

### What a row gives, and what it leaves open

| A row gives | A row leaves to the session |
|---|---|
| The outcome: what a user or a tool can do after the merge | The design, the API, the data shapes and the package internals |
| Needs: the slices that must merge first | The lane, the appetite and the scenarios |
| Owns: the paths that the slice changes | The task order, the test cases and the names |
| Done when: the observable proof, with a link to its home | Extra slices: a session MAY propose a split in its brief |

The topic files and `docs/spec/` hold the rules. A row never copies a rule. It links the home of the rule.

## 2. Rules for the slice graph

| Rule | Detail |
|---|---|
| Graph, not phases | A slice can start when all its needs are Done, in any milestone. A milestone gates a release, not a start. |
| Contracts first | A contract slice (hexagon) freezes a seam that other slices build on. Its fan-out waits for its merge. |
| Own your paths | A slice changes only the paths in its Owns cell. A shared path is `package.json`, the lockfile, `.github/`, `schemas/` or `spec/`. A brief that must change a shared path says so. |
| Limit the work in flight | The project lead sets the limit. The start value is 4 slices in flight. Review time, not agent time, sets the limit. |
| Release slices close a milestone | A release slice needs every other slice of its milestone that its platform gate checks. |
| Integrate on `main` | Each merge runs the conformance suite and the [example file](implementation.md#41-classes) on `main`. A clean Git merge is not proof. |
| One home for needs | The Needs column is the one home of the needs of a slice. A diagram is a partial view of it. |
| One status home | The Status column of this file is the one home of the status of a slice. A Git conflict here is a status cell: keep both changes. |
| Stable ids | Never reuse or renumber an `SL-` id. A dropped slice keeps its row, with Status Dropped and the reason. |
| Ids are labels | An `SL-` id gives no order. The Needs column sets the order. Each table lists its slices in the order of their needs, so a new slice can come before a lower id. A Needs cell lists each id, never a range. A new slice that a release slice needs joins that Needs cell. |

### Status values

| Status | Meaning |
|---|---|
| Ready | All needs are Done. A session can start. |
| Not ready | One or more needs are not Done. |
| In flight | A feature folder exists. The cell links it. |
| Done | The slice merged, and its Done when proof holds. |
| Dropped | The slice no longer exists. The cell gives the reason. |

### Shapes in the diagrams

| Shape | Kind | Goes through |
|---|---|---|
| `[ ]` rectangle | Build: product code | The full factory flow |
| `{{ }}` hexagon | Contract: a seam that others build on | The full flow, and a person approves (high risk) |
| `([ ])` stadium | Experiment: a question with a criterion in [experiments](experiments.md#1-product-experiments) | The Experiment lane of [factory §2](../factory/README.md#2-lanes) |
| `[/ /]` slant | Decision: open items that a role closes | A record change, not the factory |
| `[[ ]]` double | Platform: the platform gate of a milestone | The full flow, high risk |

## 3. Critical path

The longest chain of needs sets the earliest date of v1.0. Other slices fit around it.

```mermaid
flowchart LR
  accTitle: Critical path to v1.0
  accDescr: The name checks lead to the end-to-end skeleton. The skeleton leads to the conformance harness and the schema contracts. These lead to core parse, then rich blocks, then the doc view, with the frame sandbox. The doc view leads to the layout blocks, then the deck view, then PDF export, which also needs the native binary. PDF export leads to the 0.7.0 release, then the security review, the release candidate and the public review.
  S50["SL-50 Name checks"] --> S01["SL-01 End-to-end skeleton"]
  S01 --> S02{{"SL-02 Conformance harness"}}
  S01 --> S03{{"SL-03 Schemas and tree types"}}
  S02 --> S09["SL-09 Core parse"]
  S03 --> S09
  S09 --> S10["SL-10 Rich blocks and fields"]
  S09 --> S13{{"SL-13 Binary and serve protocol"}}
  S10 --> S21["SL-21 Doc view"]
  S16["SL-16 Frame sandbox"] --> S21
  S21 --> S63["SL-63 Layout blocks"]
  S63 --> S33["SL-33 Deck view"]
  S33 --> S35["SL-35 PDF export"]
  S13 --> S35
  S35 --> S38[["SL-38 Release 0.7.0"]]
  S38 --> S45["SL-45 Security review"]
  S45 --> S46["SL-46 Release candidate"]
  S46 --> S47["SL-47 Public review, 1.0.0"]
```

## 4. M0: experiments and draft 0.1

```mermaid
flowchart LR
  accTitle: M0 slices
  accDescr: The name checks lead to the end-to-end skeleton and to the name fixes in the factory tools. The skeleton leads to two contracts, the conformance harness and the schemas. The spec risk class, Antigravity harness and estimation rubric slices stand alone. Four experiments, on parse speed, agent output, plain tools and the Mermaid subset, feed the draft 0.1 decisions. The HTML coverage audit stands alone.
  S50["SL-50 Name checks"] --> S01["SL-01 End-to-end skeleton"]
  S50 --> S51["SL-51 Name fixes"]
  S52["SL-52 Spec risk class"]
  S53["SL-53 Antigravity harness"]
  S56["SL-56 Estimation rubric"]
  S01 --> S02{{"SL-02 Conformance harness"}}
  S01 --> S03{{"SL-03 Schemas and tree types"}}
  S04(["SL-04 Parse speed"]) --> S08[/"SL-08 Draft 0.1 decisions"/]
  S05(["SL-05 Agent output"]) --> S08
  S06(["SL-06 Plain tools and YAML"]) --> S08
  S07(["SL-07 Mermaid subset"]) --> S08
  S64["SL-64 HTML coverage audit"]
```

| Id | Slice: the outcome | Needs | Owns | Done when | Status |
|---|---|---|---|---|---|
| SL-50 | Name checks: `mise run factory:names`, the oxlint name rules, a word check against the glossary, the Names check of `/speckit-analyze` and a `PostToolUse` hook | None | `tools/factory/`, `.oxlintrc.json`, `.claude/`, `mise.toml` | Each SL-50 check of [names §7](../factory/names.md#7-checks) runs in `ci-ok`, with a ratchet baseline of the old faults | Done: [001-name-checks](../../features/001-name-checks/brief.md#1-problem) |
| SL-51 | Name fixes: the verbs, one-letter names and file names of `tools/factory`, and the `mise` task `test:factory`, which becomes `factory:test` | SL-50 | `tools/factory/`, `mise.toml`, `.github/` | The ratchet baseline of `factory:names` is zero. `id-length` and `id-denylist` apply to `tools/factory`. One `tools/factory` module is the TypeScript [exemplar module](../factory/names.md#6-names-in-the-factory-flow). | Done: [002-name-fixes](../../features/002-name-fixes/brief.md#1-problem) |
| SL-52 | Spec risk class: each feature's `spec.md` and `test-map.json` are high risk | None | `tools/factory/`, `docs/factory/` | `mise run factory:risk` says high for a change to either file alone, and CODEOWNERS lists both | Done: [005-spec-risk-class](../../features/005-spec-risk-class/brief.md#1-problem) |
| SL-53 | Antigravity harness: the edit guard runs in Antigravity and fails closed, with its skills and a checked cloud bootstrap. No name hook (U42). | None | `tools/factory/`, `.agents/`, `docs/factory/` | An Antigravity edit to a frozen scenario test is denied, also when the guard cannot run | Done: [006-antigravity-harness](../../features/006-antigravity-harness/brief.md#1-problem) |
| SL-56 | Estimation rubric: the appetite counts code and config, and a brief forecasts tests, test data and review fixes (U52) | None | `docs/factory/`, `tools/speckit/`, `.specify/`, `.claude/agents/`, the decision register, the glossary and the size log | The brief template and scope command give a forecast, and the size log holds each merged slice | Done: [015-estimation-rubric](../../features/015-estimation-rubric/brief.md#1-problem) |
| SL-01 | End-to-end skeleton: an empty `@tavola/core` builds, and one test of each runner runs in `ci-ok` | SL-50 | Root workspace files, `packages/core/` | `ci-ok` runs the tests on a pull request | Done: [004-end-to-end-skeleton](../../features/004-end-to-end-skeleton/brief.md#1-problem) |
| SL-02 | Conformance harness: JSON cases run through a Node adapter and write results | SL-01 | `conformance/`, `tools/conformance/` | The harness runs the [case format](../spec/conformance.md#2-conformance-case) and [results](../spec/conformance.md#4-adapters-and-results) | Done: [007-conformance-harness](../../features/007-conformance-harness/brief.md#1-problem) |
| SL-03 | Schemas and tree types: one schema package and the types of the Tavola tree and diagnostics | SL-01 | `schemas/`, `packages/schemas/` | Each schema in `docs/spec/schemas/` validates its examples. The [tree types](../spec/tree-types.md) compile. | Done: [008-schemas-and-tree-types](../../features/008-schemas-and-tree-types/brief.md#1-problem) |
| SL-04 | Parse speed: EXP-06 | None | A branch | EXP-06 reports, and O16 closes | Done: [002-parse-speed](../../features/002-parse-speed/brief.md#1-problem) |
| SL-05 | Agent output: EXP-01 | None | A branch | EXP-01 reports against [pins §11](pins.md#11-quality-targets-for-v1) | Ready |
| SL-06 | Plain tools and YAML: EXP-02 and EXP-18 | None | A branch | Both experiments report | Done: [011-plain-tools-yaml](../../features/011-plain-tools-yaml/brief.md#1-problem) |
| SL-07 | Mermaid subset: EXP-08 | None | A branch | EXP-08 reports, and O17 closes | Done: [012-mermaid-subset-fit](../../features/012-mermaid-subset-fit/report.md#1-runs) |
| SL-08 | Draft 0.1 decisions: EXP-19, the names on npm and PyPI, and O3, O10, O18, O33, O35 to O38 | SL-04, SL-05, SL-06, SL-07 | `docs/` records | Every M0 row of [roadmap §2.1](roadmap.md#21-milestone-exit-criteria) holds | Not ready |
| SL-64 | HTML coverage audit: how much of 30 agent-written HTML pages v1 can express, with and without layout blocks (U70) | None | A branch | The report lists the page patterns that it counts. It gives the share that v1 covers with layout blocks and without them. | Done: [023-html-coverage-audit](../../features/023-html-coverage-audit/report.md#1-sample) |

The repository part of the M0 [platform gate](roadmap.md#22-platform-gates) exists: rulesets, the merge queue, `ci-ok`, zizmor, actionlint and harden-runner. SL-04 gives its calibration factor.

## 5. M1: core and suite

```mermaid
flowchart LR
  accTitle: M1 slices
  accDescr: Core parse leads to rich blocks, assets, the HTML mapper and the native binary. Tavola YAML also leads to rich blocks. Rich blocks and the mapper lead to heading ids. Rich blocks and assets lead to the canonical writer. The binary leads to the Go and Python wrappers, and to the binary experiments, which lead to the 0.1.0 release. Core parse and Tavola YAML lead to fuzz and coverage. The frame sandbox leads to the extension runtime experiment. Mutation runs for each package follow the mutation trial and assets. The conformance harness leads to the goal tracker, and the tracker leads to the parser case back-fill. The back-fill leads to three case slices and the generated user docs.
  S09["SL-09 Core parse"] --> S10["SL-10 Rich blocks and fields"]
  S09 --> S11["SL-11 Assets"]
  S54["SL-54 Tavola YAML"] --> S10
  S10 --> S59["SL-59 Heading ids and slugs"]
  S09 --> S55["SL-55 HTML mapper and containers"]
  S55 --> S59
  S10 --> S12["SL-12 Canonical writer"]
  S11 --> S12
  S09 --> S13{{"SL-13 Binary and serve protocol"}}
  S13 --> S14["SL-14 Go wrapper"]
  S13 --> S15["SL-15 Python wrapper"]
  S13 --> S60(["SL-60 Binary experiments"])
  S09 --> S18[["SL-18 Fuzz and coverage"]]
  S54 --> S18
  S09 --> S57["SL-57 Mutation score trial"]
  S57 --> S58["SL-58 Mutation runs for all packages"]
  S11 --> S58
  S60 --> S19[["SL-19 Release 0.1.0"]]
  S16["SL-16 Frame sandbox"] --> S17(["SL-17 Extension runtime"])
  S20[/"SL-20 M1 decisions"/]
  S61["SL-61 Goal tracker"] --> S66["SL-66 Parser case back-fill"]
  S66 --> S68["SL-68 Body cases"]
  S66 --> S69["SL-69 Front matter and YAML cases"]
  S66 --> S70["SL-70 Rich block, asset and limit cases"]
  S66 --> S71["SL-71 Generated user docs"]
  S02["SL-02 Conformance harness"] --> S61
```

| Id | Slice: the outcome | Needs | Owns | Done when | Status |
|---|---|---|---|---|---|
| SL-09 | Core parse: bytes to the version, the front matter and the Tavola tree for base syntax, and the I/O ban lint rules of [engineering §3](engineering.md#3-languages-and-tools) for `packages/core/src/` | SL-02, SL-03, SL-04 | `packages/core/`, `.oxlintrc.json` | The parser cases for [base syntax](format.md#2-base-syntax), the file regions and the [version line](../spec/tavola-grammar.md#3-front-matter-and-the-version-line) pass on Node | Done: [013-core-parse](../../features/013-core-parse/brief.md#1-problem) |
| SL-54 | Tavola YAML: the in-house parser of [Tavola YAML](../spec/tavola-grammar.md#8-tavola-yaml), from text to values and diagnostics | SL-03 | YAML code in `packages/core/` | Scenario tests on each rule of grammar §8 and the YAML limits of [pins §10](pins.md#10-resource-limits) pass on Node | Done: [014-tavola-yaml](../../features/014-tavola-yaml/brief.md#1-problem) |
| SL-55 | HTML mapper and containers: [raw HTML and comments](format.md#8-raw-html-and-comments) and [reserved containers](format.md#9-reserved-containers) in the Tavola tree | SL-09 | Mapper code in `packages/core/` | The parser cases for format §8 and §9 pass on Node | Done: [017-html-mapper-containers](../../features/017-html-mapper-containers/brief.md#1-problem) |
| SL-57 | Mutation score trial: `test:mutation` and a CI job report the score of the core parser | SL-09 | Stryker configs, `tools/factory/`, `mise.toml`, `.github/` | The report proposes a threshold | Done: [016-mutation-score-trial](../../features/016-mutation-score-trial/report.md#1-scores) |
| SL-58 | Mutation runs for all packages of [pins §12.1](pins.md#121-coverage-and-mutation-score): core YAML, schemas, assets and a Sunday full run | SL-11, SL-57 | `tools/factory/`, `.github/` | CI records the score of the three packages | Ready |
| SL-10 | Rich blocks and fields: fences, YAML bodies and front matter fields | SL-09, SL-54 | `packages/core/` | The cases for [rich blocks](format.md#4-rich-blocks) and [front matter](format.md#6-front-matter) fields pass | Done: [018-rich-blocks-fields](../../features/018-rich-blocks-fields/brief.md#1-problem) |
| SL-59 | Heading ids and slugs, by the O35 slug rule | SL-10, SL-55 | `packages/core/` | The [id](format.md#7-ids) cases pass | Done: [024-heading-ids](../../features/024-heading-ids/brief.md#1-problem) |
| SL-11 | Assets: the asset section with verified hashes | SL-09 | `packages/assets/` | The cases for the [asset section](../spec/assets-section.md) pass | Done: [020-asset-section](../../features/020-asset-section/brief.md#1-problem) |
| SL-12 | Canonical writer: a canonical save that keeps unknown content | SL-10, SL-11 | Writer code in `packages/core/` | The Producer class passes. A second format run changes no byte. | Not ready |
| SL-13 | Binary and serve protocol: `tavola` on six targets, with `version` and `serve --stdio` | SL-09 | `packages/cli/`: the build, `version` and `serve` | The [protocol](implementation.md#32-the-binary) answers `parse`. | Done: [021-binary-serve-protocol](../../features/021-binary-serve-protocol/brief.md#1-problem) |
| SL-14 | Go wrapper | SL-13 | `go/` | All parser cases pass through the Go adapter. The revive rule `var-naming` and staticcheck `ST1003` run in `ci-ok`, and the Go [exemplar module](../factory/names.md#6-names-in-the-factory-flow) exists. | Ready |
| SL-15 | Python wrapper | SL-13 | `python/` | All parser cases pass through the Python adapter. The ruff `N` rules run in `ci-ok`, and the Python [exemplar module](../factory/names.md#6-names-in-the-factory-flow) exists. | Ready |
| SL-60 | Binary experiments: X-ENG-1 and X-ENG-3 ([U66](decision-register.md#owner-decisions-u)) | SL-13 | A branch | Both report | Ready |
| SL-16 | Frame sandbox: Diagram and Scene frames, with the leak matrix in Chromium | SL-01 | `packages/view/` frames, `conformance/browser/` | The Chromium part of EXP-03 passes, for leak channels LC1 to LC16 | Done: [009-frame-sandbox](../../features/009-frame-sandbox/brief.md#1-problem) |
| SL-17 | Extension runtime: EXP-12 | SL-16 | A branch | EXP-12 reports | Ready |
| SL-18 | Fuzz and coverage: F1 to F4 nightly, and the coverage ratchet | SL-09, SL-54 | `tools/fuzz/`, `.github/` | The coverage and fuzz rows of the M1 [platform gate](roadmap.md#22-platform-gates) hold | Not ready |
| SL-19 | Release 0.1.0: signed binaries, SBOMs and the advisory path | SL-13, SL-60 | `.github/`, `tools/release/` | The release rows of the M1 platform gate hold. X-ENG-2, X-ENG-7 and X-ENG-8 pass. The packed `@tavola/core` resolves the patched `micromark-util-edit-map` or a fixed micromark release (U77). | Not ready |
| SL-20 | M1 decisions: O7, O11, O12, O21, O26, O27 and the IANA template | None | `docs/` records | Each item closes, or records a new date | Done: [019-m1-decisions](../../features/019-m1-decisions/brief.md#1-problem) |
| SL-61 | Goal tracker: a generated page shows each promise of the [requirements](../requirements.md#key-features), with its target, latest result and trend. It also counts the parser cases of each area. | SL-02 | `tools/factory/`, `mise.toml`, the goal tracker and goal results in `docs/architecture/` | `factory:check` fails on a stale page, and the case targets sum to the 400 of the M1 exit | Done: [022-goal-tracker](../../features/022-goal-tracker/brief.md#1-problem) |
| SL-66 | Parser case back-fill: the `R-SYN` requirement ids, `tools/spec-extract` and the requirement coverage run | SL-61 | `conformance/cases/`, `tools/spec-extract/`, `tools/conformance/`, `docs/spec/` requirement ids and examples | The coverage run fails on a rule with no case outside its gap list | Done: [025-parser-case-backfill](../../features/025-parser-case-backfill/brief.md#1-problem) |
| SL-68 | Body cases: base syntax, alerts, footnotes, raw HTML and reserved containers | SL-66 | Their examples and cases | Each of these areas meets its [case target](goal-results.md#2-case-targets) | Ready |
| SL-69 | Front matter and YAML cases: encoding, mode, front matter, version line and Tavola YAML | SL-66 | Their examples and cases | Each of these areas meets its case target | Ready |
| SL-70 | Rich block, asset and limit cases | SL-66 | Their examples and cases | Each of these areas meets its case target. The gap list holds only rules that need the validator. | Ready |
| SL-71 | Generated user docs: `mise run docs:user` writes the user docs of the format from the schemas, the rule registry, the requirement tables and the cases | SL-66 | `tools/factory/`, `mise.toml`, `docs/user/` | `factory:check` fails on a stale page, and each example on a page is a conformance case input, with its expected rules, or a schema example | Done: [027-generated-user-docs](../../features/027-generated-user-docs/brief.md#1-problem) |

## 6. M2: renderer and validator

```mermaid
flowchart LR
  accTitle: M2 slices
  accDescr: The doc view needs rich blocks and the frame sandbox. Theme, chart, Mermaid, placeholder, browser modes, policy, link check and hidden content slices build on the doc view. Chart interaction, annotations and reference rules follow the chart slice. The validator needs rich blocks and the binary, and the LSP and Agent Skill build on it. Layout blocks build on the doc view, the theme and their specification contract. The HTML comparison pilot follows the layout blocks. The viewer web app needs the browser modes. The 0.5.0 release follows the renderer slices and the LSP.
  S10["SL-10 Rich blocks"] --> S21["SL-21 Doc view"]
  S16["SL-16 Frame sandbox"] --> S21
  S21 --> S22["SL-22 Theme file"]
  S21 --> S23["SL-23 Dataset and chart"]
  S23 --> S79["SL-79 Chart interaction"]
  S23 --> S80["SL-80 Chart annotations"]
  S23 --> S76
  S21 --> S24["SL-24 Mermaid block"]
  S21 --> S25["SL-25 Placeholder and access"]
  S21 --> S26["SL-26 Browser modes"]
  S21 --> S30["SL-30 Policy and consent"]
  S21 --> S72["SL-72 Link checks"]
  S21 --> S73["SL-73 Hidden content"]
  S55["SL-55 HTML mapper"] --> S62{{"SL-62 Layout block rules"}}
  S22 & S62 --> S63["SL-63 Layout blocks"]
  S63 --> S67(["SL-67 HTML comparison pilot"])
  S26 --> S37["SL-37 Viewer web app"]
  S26 & S25 & S30 & S37 & S63 & S72 & S73 & S79 & S80 --> S31[["SL-31 Release 0.5.0"]]
  S28 --> S31
  S10 --> S27["SL-27 Validator"]
  S13{{"SL-13 Binary"}} --> S27
  S27 --> S28["SL-28 LSP"]
  S27 --> S74["SL-74 Fixes and fence repair"]
  S27 --> S75["SL-75 Safety rules"]
  S27 --> S76["SL-76 Reference rules"]
  S74 --> S28
  S74 --> S29["SL-29 Agent Skill"]
  S28 --> S32["SL-32 VS Code client"]
```

| Id | Slice: the outcome | Needs | Owns | Done when | Status |
|---|---|---|---|---|---|
| SL-21 | Doc view: `@tavola/view` shows a file in the standalone viewer | SL-10, SL-16, SL-55, SL-59 | `packages/view/` | The [doc view contract](views-and-deck.md#8-page-contract-doc-view-and-deck-view) holds in Chromium. EXP-07 reports. The EXP-03 image channels LC17 and LC18 pass in Chromium. | Done: [028-standalone-doc-view](../../features/028-standalone-doc-view/brief.md#1-problem) |
| SL-22 | Theme file: a DTCG theme styles every page | SL-21, SL-27 | `packages/view/` theme code, `packages/core/src/theme/`, theme rules in `packages/core/src/validate/` | The theme cases for the [theme rules](themes-and-pdf.md#2-theme-file) pass, with the contrast gate. Each `theme` rule has a Validator class case (U78). | Done: [031-theme-file](../../features/031-theme-file/brief.md#1-problem) |
| SL-23 | Dataset and chart blocks | SL-21 | `packages/chart/`, the CSV reader in `packages/core/` | The [chart](components.md#4-the-chart-block) and [dataset](components.md#3-the-dataset-block) cases pass, except for SL-79 | Done: [033-chart-blocks](../../features/033-chart-blocks/brief.md#1-problem) |
| SL-79 | Chart interaction | SL-23 | Chart code in `packages/view/` | The interactions of components §4 hold | Ready |
| SL-80 | Chart annotations (U82) | SL-23 | `packages/chart/`, the `chart` schema | Each new `chart` key has a case | Ready |
| SL-24 | Mermaid block | SL-21, SL-07, SL-27 | `packages/diagram/` | The [Mermaid block](components.md#5-the-mermaid-block) cases pass within its chunk budget, O41 is closed, and the elkjs notice of U49 ships. Its two diagram rules have Validator class cases (U78). | Ready |
| SL-25 | Placeholder, fallback and accessibility | SL-21 | `packages/view/` fallback code | The axe-core gate passes. EXP-11 reports. | Ready |
| SL-26 | Browser modes: embedded, restricted and three browser engines | SL-21 | `packages/view/` entry points | The [mode tests](browser.md#8-tests-for-each-browser-mode) pass. EXP-03 passes in Firefox and WebKit. O4 closes. The chart compiler moves from `view.js` into `chart.js` (C72). U80 fonts ship. | Ready |
| SL-27 | Validator: diagnostics, SARIF and `tavola check` | SL-10, SL-13, SL-55, SL-59 | Validator code in `packages/core/`, the `check` commands in `packages/cli/` | Each rule of its part of [U78](decision-register.md#owner-decisions-u) has a Validator class case. `id.removed` needs a base file, so scenario S-007 proves it. `syntax.block-unknown-newer` waits for O49. | Done |
| SL-74 | Fixes and fence repair: `--fix`, `--diff`, `--degrade` and the six repair steps | SL-27 | Fix code in `packages/core/`, the fix flags in `packages/cli/` | Each fix of the [registry](../spec/rules.md#registry) and each [fence repair](validator.md#6-fence-repair) step has a case | Ready |
| SL-75 | Safety and accessibility rules | SL-27 | Safety and accessibility rule code in `packages/core/` | Each `safety` and `a11y` rule has a Validator class case | Ready |
| SL-76 | Reference and content rules, on the CSV reader of SL-23 | SL-27, SL-23 | Reference and content rule code in `packages/core/` | Each `ref` and `content` rule of U78 has a Validator class case. `@tavola/core` counts the CSV cells of a file. | Ready |
| SL-28 | LSP | SL-27, SL-74 | `packages/lsp/` | The LSP speed budget of [pins §9](pins.md#9-time-budgets) holds | Not ready |
| SL-29 | Agent Skill and agent view | SL-27, SL-74 | `skill/tavola/` | The [Agent Skill](validator.md#7-agent-skill) and the [agent view](validator.md#8-agent-view) cases pass | Not ready |
| SL-30 | Policy and consent: the policy gate, the decision report and the data prompt | SL-21, SL-27 | Policy code in `packages/view/` | The [policy rules](data-policy.md#6-organisation-policy) show their decision report (U11). EXP-04 reports. `policy.unknown-key` has a case (U78). | Ready |
| SL-72 | Link checks in the viewer: the status line, the UTS #39 check and the ask on click of [security §3](security.md#3-links) | SL-21 | Link code in `packages/view/` | Each viewer action of security §3 holds in Chromium | Ready |
| SL-73 | Hidden content in the viewer: markers, the "Show hidden content" switch and "Document info" | SL-21 | Hidden content code in `packages/view/` | The viewer shows each carrier of [security §8](security.md#8-hidden-content-and-agent-input) as its table says | Ready |
| SL-62 | Layout block rules: syntax, rules, schemas, fallback and cases for `grid`, `card`, `kpi`, titled `callout`, collapsible sections and `toc` (U68) | SL-55 | `docs/spec/tavola-grammar.md`, `docs/spec/rules.md`, `docs/spec/schemas/`, `conformance/cases/`, `docs/architecture/security.md` (§8), `docs/architecture/views-and-deck.md` (§5), container code in `packages/core/` | Each layout block has rules, a schema, a fallback and passing parser cases. The rules separate the `grid` block from the `grid` slide layout. Security §8 says whether a closed section hides content, and EXP-14 covers it. No layout block title, summary, label or tone can look like a viewer notice or disclosure. The rules say how the `callout` block differs from a GitHub alert. Views-and-deck §5 says how each layout block forms slide cells. | Done |
| SL-63 | Layout blocks in the doc view | SL-21, SL-22, SL-62 | Layout code in `packages/view/` | The layout block cases pass in the doc view, with the axe-core gate. The viewer shows a closed section as security §8 says. | Ready |
| SL-67 | HTML comparison pilot: EXP-22 on doc-view briefs (U70) | SL-63 | A branch | The pilot report checks the EXP-22 method and gives first scores | Not ready |
| SL-37 | Viewer web app, straight after the doc view (U71) | SL-26 | The web app folder that its plan names | The Browser Viewer class passes for the app. O6 closes. | Not ready |
| SL-31 | Release 0.5.0: the M2 platform gate | SL-21 to SL-30, SL-37, SL-63, SL-72 to SL-76, SL-79, SL-80 | `.github/` | The M2 rows of the [platform gate](roadmap.md#22-platform-gates) hold | Not ready |
| SL-32 | VS Code client | SL-28 | `packages/vscode/` | O31 closes "yes", and the client ships. Else Dropped. | Not ready |

## 7. M3: deck, PDF and pre-rendered mode

```mermaid
flowchart LR
  accTitle: M3 slices
  accDescr: The deck view needs the doc view, the theme and the layout blocks. The presenter window and PDF export build on the deck view, and PDF export also needs the binary. Pre-rendered mode needs the doc view and the binary. The reader tests need the deck view, the viewer web app, the layout blocks and the HTML comparison pilot. The 0.7.0 release follows them all.
  S21["SL-21 Doc view"] --> S33["SL-33 Deck view"]
  S22["SL-22 Theme file"] --> S33
  S63["SL-63 Layout blocks"] --> S33
  S33 --> S34["SL-34 Presenter window"]
  S33 --> S35["SL-35 PDF export"]
  S13{{"SL-13 Binary"}} --> S35
  S21 --> S36["SL-36 Pre-rendered mode"]
  S13 --> S36
  S33 & S37["SL-37 Viewer web app"] & S63 & S67(["SL-67 HTML comparison pilot"]) --> S65(["SL-65 Reader tests"])
  S35 & S36 & S65 --> S38[["SL-38 Release 0.7.0"]]
```

| Id | Slice: the outcome | Needs | Owns | Done when | Status |
|---|---|---|---|---|---|
| SL-33 | Deck view: slides, markers, layouts and overflow | SL-21, SL-22, SL-27, SL-63 | Deck code in `packages/view/` | The [deck rules](views-and-deck.md#2-slide-boundaries) hold, and the layout block cases pass in the deck view (U68). Each `deck` rule has a Validator class case (U78). EXP-09 reports. | Not ready |
| SL-34 | Presenter window | SL-33 | Presenter code in `packages/view/` | The presenter criterion of EXP-09 holds | Not ready |
| SL-35 | PDF export: `tavola pdf` writes tagged PDF | SL-33, SL-13 | `packages/export-pdf/` | The Exporter class passes. EXP-10 passes. `export.alt-absent` has a case (U78). U80 fonts ship. | Not ready |
| SL-36 | Pre-rendered mode: `tavola build` and the publish action | SL-21, SL-13 | `publish-action/`, build code in `packages/cli/` | The pre-rendered [mode tests](browser.md#8-tests-for-each-browser-mode) pass. EXP-15 reports. U80 fonts ship. | Ready |
| SL-65 | Reader tests: EXP-16 by email and chat, and EXP-22 against agent HTML (U70, U71) | SL-33, SL-37, SL-63, SL-67 | A branch | EXP-16 passes. EXP-22 meets its target in [pins §11](pins.md#11-quality-targets-for-v1). | Not ready |
| SL-38 | Release 0.7.0: the M3 platform gate | SL-33, SL-34, SL-35, SL-36, SL-65 | `.github/` | The M3 rows of the platform gate hold | Not ready |

## 8. M4 to v1.1: search, extensions, signature and release

The indexer and the signature need only core parse. A session MAY start them before M3 ends, within the limit of §2.

```mermaid
flowchart LR
  accTitle: M4 to v1.1 slices
  accDescr: The indexer leads to the MCP server. The extension host needs the extension runtime experiment and the doc view. The signature verifier needs core parse. The hidden content check needs the layout blocks. The security review needs the 0.9.0 release, the hidden content check and the earlier releases, then the release candidate and the public review follow. The managed viewer build needs the policy slice and leads to the policy profile.
  S39["SL-39 Indexer and citations"] --> S40["SL-40 MCP server"]
  S17(["SL-17 Extension runtime"]) --> S41["SL-41 Extension host"]
  S42["SL-42 Signature verifier"]
  S39 & S40 --> S43[["SL-43 Release 0.9.0"]]
  S41 --> S43
  S42 --> S43
  S43 --> S45["SL-45 Security review"]
  S63["SL-63 Layout blocks"] --> S44["SL-44 Hidden content check"]
  S44 --> S45
  S45 --> S46["SL-46 Release candidate"]
  S46 --> S47["SL-47 Public review, 1.0.0"]
  S30["SL-30 Policy and consent"] --> S48["SL-48 Managed viewer build"]
  S48 --> S49[["SL-49 Policy profile"]]
```

| Id | Slice: the outcome | Needs | Owns | Done when | Status |
|---|---|---|---|---|---|
| SL-39 | Indexer and citations: search chunks, fragments and re-anchor | SL-10, SL-59 | `packages/index/` | The Indexer class passes. EXP-05 and EXP-17 report. | Ready |
| SL-40 | MCP server | SL-39 | MCP code in `packages/index/` | The [MCP tools](search-and-citations.md#6-mcp-server) answer. O25 closes. | Not ready |
| SL-41 | Extension host, local install and two sample extensions | SL-17, SL-21 | `packages/exthost/`, `extensions/` | Both sample extensions pass the Viewer class with the extension host. O28 closes. | Not ready |
| SL-42 | Signature verifier | SL-09 | Signature code in `packages/core/` | The [signature line](../spec/signature-line.md) cases pass. EXP-13 passes. | Not ready |
| SL-43 | Release 0.9.0: the M4 platform gate | SL-39, SL-40, SL-41, SL-42 | `.github/`, `tools/fuzz/` | The M4 rows of the platform gate hold. Specification 0.9 freezes. | Not ready |
| SL-44 | Hidden content check: EXP-14 on real multilingual text | SL-21, SL-29, SL-63 | A branch | EXP-14 passes | Not ready |
| SL-45 | Security review, with each finding closed or fixed | SL-19, SL-31, SL-38, SL-43, SL-44 | Fix lane changes only | No HIGH finding is open (M5 exit) | Not ready |
| SL-46 | Release candidate: governance texts, an outside run of the suite and `1.0.0-rc.1` | SL-45 | `governance/`, `.github/` | The M5 rows of [roadmap §2](roadmap.md#2-exit-criteria-and-platform-gates) hold. | Not ready |
| SL-47 | Public review and `1.0.0` | SL-46 | Fix lane changes only | The v1.0 platform gate holds | Not ready |
| SL-48 | Managed viewer build: locked rules show `enforced` | SL-30 | The build folder that its plan names | EXP-21 passes | Not ready |
| SL-49 | Policy profile in CI: the v1.1 platform gate | SL-48 | `.github/` | The v1.1 rows of roadmap §2 hold | Not ready |

## Why this design

The factory runs each slice as one Spec Kit feature. This file is the "spec of specs" above those features. A December 2026 review of how teams plan agent work gave the rules of §2.

| Practice | Evidence | Rule here |
|---|---|---|
| A large plan becomes a roadmap, and each sub-spec links its row | [Spec Kit discussion 2914](https://github.com/github/spec-kit/discussions/2914) | The brief names its `SL-` id |
| A graph of blocked tickets lets agents work at the same time. Numbered phases let one agent work. | [Backlog as a graph](https://byroni.us/blog/backlog-gave-my-agents-a-graph-but-weakened-the-plan), [ticket graphs](https://curiosive.com/blog/breaking-large-features-into-slices-ai-coding-agents-can-finish) | Graph, not phases |
| Agents that share a contract must get it first. Clean merges can still break `main`. | [Contract-Coding](https://arxiv.org/abs/2604.13100), [parallel agent conflicts](https://flaviocopes.com/parallel-agent-conflicts/) | Contracts first; integrate on `main` |
| Give each agent its own paths. Keep shared files for an integration task. | [DZone: two agents, one repository](https://dzone.com/articles/two-ai-coding-agents) | Own your paths |
| A thin roadmap row that links to detail. A lossy ticket summary weakens the plan. | [Backlog as a graph](https://byroni.us/blog/backlog-gave-my-agents-a-graph-but-weakened-the-plan) | Rows link homes and leave design to the session |
| Appetite, not estimates; the review is the bottleneck, not the code | [Shape Up](https://basecamp.com/shapeup), [Scrum.org on AI](https://www.scrum.org/resources/blog/daily-sprints-and-impact-ai) | The brief sets the appetite; a work-in-progress limit |

The milestones and their weeks stay in [roadmap §1](roadmap.md#1-milestones). This file adds no date.

## Read next

- [Roadmap](roadmap.md#2-exit-criteria-and-platform-gates): what closes each milestone.
- [Factory](../factory/README.md#2-lanes): the lanes, and the steps that each slice runs.
- [Open items](open-items.md): the questions that the Decision slices close.
