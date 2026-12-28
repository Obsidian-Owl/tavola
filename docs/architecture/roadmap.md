# Roadmap and risks

> **Summary**
> - **What:** the v1 milestones M0 to M5, the release steps v1.0 and v1.1, the exit criteria for each step, and the main risks.
> - **Who:** the project owner, the specification editor, the four leads, reviewers and implementers who plan work.
> - **Decision:** the plan tests the format first, because the format is the hardest thing to change after release. v1.0 ships after 51 weeks. Policy enforcement follows in v1.1.

**Status:** current. **Read next:** [delivery roadmap](delivery-roadmap.md#1-how-to-use-this-roadmap), [pins](pins.md#12-quality-gates), [experiments](experiments.md), [open-items](open-items.md), [glossary](../glossary.md).

## 1. Milestones

The steps run in order. The diagram shows the experiments whose results an exit criterion needs (§2). The table gives the content of each step. [Experiments](experiments.md#1-product-experiments) is the one home of the milestone of each experiment.

```mermaid
flowchart LR
  accTitle: Experiments that gate a step
  accDescr: The steps run in order, from M0 to v1.1. An experiment points to each step whose exit criteria need its result. EXP-06 and EXP-19 gate M0. EXP-03 gates M1 in Chromium and M2 in Firefox and WebKit. EXP-10, EXP-16 and EXP-22 gate M3, and EXP-21 gates v1.1.
  M0["M0"] --> M1["M1"] --> M2["M2"] --> M3["M3"] --> M4["M4"] --> M5["M5"] --> V10["v1.0"] --> V11["v1.1"]
  E06["EXP-06: parse speed"] -.-> M0
  E19["EXP-19: name search"] -.-> M0
  E03C["EXP-03: leak test, Chromium"] -.-> M1
  E03F["EXP-03: leak test, Firefox and WebKit"] -.-> M2
  E10["EXP-10: PDF checks"] -.-> M3
  E16["EXP-16: open by email"] -.-> M3
  E22["EXP-22: against HTML"] -.-> M3
  E21["EXP-21: managed viewer build"] -.-> V11
```

| Step | Weeks (total) | Content |
|---|---|---|
| M0 Experiments, draft 0.1 | 8 (8) | Run EXP-01. Decide O10. Reserve the npm and PyPI names. |
| M1 Core and suite | 8 (16) | `@tavola/core`, the conformance harness and the native binary with Go and Python wrappers. Choose the default embedding model. |
| M2 Renderer and validator | 13 (29) | `@tavola/view` doc view, layout blocks, frames, standalone viewer, viewer web app and entry points. Validator, LSP and Agent Skill. Policy schema, policy gate and decision report (U11). |
| M3 Deck, PDF, pre-rendered mode | 7 (36) | Deck view and presenter window. PDF export. Pre-rendered mode output and the publish action. The email test (EXP-16) and the test against HTML (EXP-22). |
| M4 Search, extensions, signature | 5 (41) | The indexer and the MCP server. Local extension install. The signature verifier. |
| M5 Release candidate | 6 (47) | Security review, governance texts and `1.0.0-rc` |
| v1.0 Public review | 4 (51) | Public review of the specification and the release candidate |
| v1.1 Policy enforcement | 6 (57) | The managed viewer build, the `enforced` status and the policy profile |

## 2. Exit criteria and platform gates

This section is the one home of the exit criteria and the platform gates. Other files link it. Each step ends when it meets every exit criterion and its platform gate (ENG-20). An open item that misses its due milestone gets a new one in [open items](open-items.md).

### 2.1 Milestone exit criteria

| Step | Exit criterion |
|---|---|
| M0 | The trademark clearance search finds no conflict (EXP-19). |
| M0 | The specification editor has set the project domain for the M1 schemas (U10). |
| M0 | The team has decided the parser strategy and the body byte limit (EXP-06). |
| M0 | Draft 0.1 sets the rules for fences, ids, front matter, suffix, version line, assets and fallback. |
| M0 | The specification has 150 examples, with the example file. |
| M1 | All 400 parser cases pass on Node.js, Chromium and the binary. |
| M1 | The leak matrix passes in Chromium. The project has sent the IANA template. |
| M2 | Browser tests pass 100% in three browser engines. The budgets in [pins §8](pins.md#8-bundle-chunk-budgets) and [pins §9](pins.md#9-time-budgets) hold. |
| M2 | Each browser engine has the safety claim or uses [restricted mode](browser.md#44-restricted-mode). |
| M2 | Specification 0.5 is out. |
| M3 | The Viewer, Browser Viewer and Exporter classes pass in CI. EXP-16 passes, and EXP-22 meets its target. |
| M4 | Two sample extensions work. The editors freeze specification 0.9. |
| M5 | No [HIGH finding](../glossary.md#25-code-and-process) is open, from the security review or from anywhere else. |
| v1.1 | Locked rules hold in the managed viewer build, in a browser that the organisation manages. The decision reports show `enforced`. |

### 2.2 Platform gates

| Step | Platform gate (ENG-20) |
|---|---|
| M0 | Rulesets, the merge queue and `ci-ok` exist. Lint, SHA pins, zizmor and actionlint run as merge gates. harden-runner sets network egress to `audit`. |
| M0 | The project holds the npm scope `@tavola` and the PyPI name `tavola`. The EXP-06 harness gives the calibration factor. |
| M1 | The coverage of `@tavola/core`, `@tavola/assets` and `@tavola/schemas` meets [pins §12.1](pins.md#121-coverage-and-mutation-score), and CI records the mutation score. |
| M1 | Fuzz targets F1 to F4 are in the nightly rotation, with no open crash for 7 days. |
| M1 | Six binary targets build. `0.1.0` ships with its SLSA level from [pins §13](pins.md#13-release-rules), SBOMs and harden-runner with network egress set to `block`. |
| M1 | `SECURITY.md` and the advisory path exist (O12). X-ENG-1 to X-ENG-3, X-ENG-7 and X-ENG-8 pass ([experiments](experiments.md#2-platform-experiments)). |
| M2 | Firefox and WebKit run in the merge queue. Size budget and axe-core gates apply. The mutation score of `@tavola/core`, `@tavola/assets` and `@tavola/schemas` meets its M2 target ([pins §12.1](pins.md#121-coverage-and-mutation-score)). X-ENG-4 and X-ENG-6 pass. |
| M2 | Apple notarises the signed macOS binaries, and the Windows binaries carry signatures. The rebuild check and the LSP speed budget pass. `0.5.0` ships. |
| M3 | Visual baselines exist in three browser engines. The tests of the Browser Viewer profile for pre-rendered mode, and the PDF checks (EXP-10), pass. |
| M3 | The first render budget runs in the merge queue. X-ENG-5 passes. `0.7.0` ships. |
| M4 | All 12 fuzz targets are in the nightly rotation. The indexer speed budget runs in CI, and all seven conformance classes pass in CI. |
| M4 | Scorecard is 7.5 or more. `0.9.0` ships. |
| M5 | The build has the SLSA level of `1.0.0-rc.1` in [pins §13](pins.md#13-release-rules). Scorecard 8.0 or more, with the OpenSSF Best Practices badge. The mutation score of `@tavola/core`, `@tavola/assets` and `@tavola/schemas` meets its M5 target ([pins §12.1](pins.md#121-coverage-and-mutation-score)). |
| M5 | No HIGH finding from CodeQL or OSV is open. An outside implementer runs the published suite, and `1.0.0-rc.1` ships. |
| v1.0 | `1.0.0` ships after four weeks of release candidates with no HIGH finding and no HIGH specification issue. The rebuild check reproduces 100% of unsigned artefacts. |
| v1.1 | The policy profile runs in CI. The managed viewer build has a signature and an attestation. |

The plan assumes five to six engineers. v1 shows the decision report for a policy, and enforcement waits for v1.1 (U11).

## 3. Main risks

| Id | Risk | Effect | Control | Experiment |
|---|---|---|---|---|
| RK1 | Firefox or WebKit does not apply a `srcdoc` frame's CSP to its Workers, or lets WebRTC out. Or a host page has no `frame-src` rule. | A Diagram frame or Scene frame can reach the network. | The safety claim covers a browser engine only after the leak test. The renderer uses restricted mode in a host page without `frame-src`. | EXP-03 |
| RK2 | The TypeScript parser misses the EXP-06 parse budget for tables or on the reference phone. | First render misses its budget in [pins §9](pins.md#9-time-budgets). One file shows on one device and fails on another. | A parser interface, a Worker above the Worker size of [pins §9](pins.md#9-time-budgets) and a body byte limit for the slowest device. A Rust parser can replace the TypeScript parser. | EXP-06 |
| RK3 | Agents write the `chart` keys, ids or markers wrongly. | Agent files miss the validity target in [pins §11](pins.md#11-quality-targets-for-v1). | Three built-in blocks and four view markers, schemas, fence repair, the Agent Skill with its [syntax traps](validator.md#7-agent-skill). | EXP-01 |
| RK4 | Dagre lays out grouped flowcharts worse than ELK, or the scene converter loses a node, edge or label. | Diagrams fail the EXP-08 criterion. | ELK within the `diagram.js` bundle chunk budget in [pins §8](pins.md#8-bundle-chunk-budgets). A PNG from the Diagram frame. | EXP-08 |
| RK5 | Markdown tools show the id comments or the asset payload. | Readers of plain tools see comment text. Tools that escape HTML show the most. | Comment forms that 5 of 7 parser set-ups hide. A list of the tools that escape HTML. | EXP-02 |
| RK6 | Mermaid or Vega publish more security advisories. | A defect in Mermaid or Vega runs in a frame. | A subset pre-check, a locked configuration, frames, the scene check and the 7-day advisory rule. | EXP-03, the leak suite each night |
| RK7 | Readers approve every data prompt. | After approval, the author learns the reader's IP address and the time. | Organisation policy before prompts, the full URL and static data first. | EXP-04 |

## 4. Native rendering check (U3)

Owner decision U3 adopts native rendering (BRW-01) unless it has a fault. Two gates can still show a fault: the leak test in Firefox and WebKit (EXP-03, M2) and the parser speed (EXP-06, M0). [Browser](browser.md#why-this-design) compares the options.

## Decisions

The [decision register](decision-register.md) and the [conflict log](conflict-log.md) hold each record.

| Id | Title |
|---|---|
| [PKG-21](decision-register.md#06-packaging-governance-and-implementation-pkg) | Release v1 after milestones M0 to M5 |
| [ENG-20](decision-register.md#09-engineering-platform-eng) | One platform gate for each milestone |
| [U3](decision-register.md#owner-decisions-u) | Native rendering unless a fault appears |
| [U10](decision-register.md#owner-decisions-u) | GitHub addresses until the editor sets the domain |
| [U11](decision-register.md#owner-decisions-u) | Policy design in v1, enforcement in v1.1 |
| [C06](conflict-log.md) | Reference drawing engine versions; exact release pins |

## Why this design

The format is the hardest thing to change after release. So M0 tests parse speed, agent output and plain-tool display before draft 0.1 sets the rules. Every other package depends on `@tavola/core` and its suite, so they come next. The renderer and validator then let the first users write, check and view files before the deck view, PDF, search and extensions exist. A four-week public review finds specification faults before 1.0 is final. Enforcement needs a managed viewer build, so v1.1 adds it, and v1.0 stays inside 51 weeks.

## Read next

- [Delivery roadmap](delivery-roadmap.md#1-how-to-use-this-roadmap): the slices that build each milestone, and which ones are ready.
- [pins](pins.md#12-quality-gates): the budgets, quality targets and coverage targets that the gates use.
- [experiments](experiments.md): the method and pass criterion of each experiment.
- [open-items](open-items.md): the open items and their due milestones.
