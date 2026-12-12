# Roadmap and risks

> **Summary**
> - **What:** the v1 milestones M0 to M5, the release steps v1.0 and v1.1, the exit criteria for each step, and the main risks.
> - **Who:** the project lead, milestone owners, reviewers and implementers who plan work.
> - **Decision / result:** the plan tests the hard-to-reverse format first. v1.0 ships after 48 weeks. Policy enforcement follows in v1.1.

**Status:** current. **Read next:** [pins](pins.md), [experiments](experiments.md), [open-items](open-items.md), [glossary](../glossary.md).

## 1. Milestones

```mermaid
flowchart LR
  accTitle: Milestones of v1
  accDescr: Eight steps in order, from M0 experiments to v1.1 policy enforcement, 54 weeks in total.
  M0["M0 Experiments, draft 0.1 (8 weeks)"] --> M1["M1 Core and suite (8 weeks)"]
  M1 --> M2["M2 Browser viewer and validator (10 weeks)"]
  M2 --> M3["M3 Deck, PDF, pre-rendered mode (7 weeks)"]
  M3 --> M4["M4 Search, extensions, signature (5 weeks)"]
  M4 --> M5["M5 Release candidate (6 weeks)"]
  M5 --> V10["v1.0 Public review (4 weeks)"]
  V10 --> V11["v1.1 Policy enforcement (6 weeks)"]
```

| Step | Weeks (total) | Content | Experiments |
|---|---|---|---|
| M0 Experiments, draft 0.1 | 8 (8) | Decide O10. Reserve the npm and PyPI names. | EXP-06 first; then EXP-01, EXP-02, EXP-08, EXP-18, EXP-19 |
| M1 Core and suite | 8 (16) | `@tavola/core`, the conformance harness and the native binary with Go and Python wrappers. Choose the default embedding model. | EXP-03 in Chromium; EXP-12 |
| M2 Browser viewer and validator | 10 (26) | `@tavola/view` doc view, frames, the standalone viewer and the entry points. The validator, the LSP and the Agent Skill. The policy schema, decision function and decision report (U11). | EXP-03 in Firefox and WebKit; EXP-04, EXP-07, EXP-11 |
| M3 Deck, PDF, pre-rendered mode | 7 (33) | Deck view and presenter window. PDF export. Pre-rendered mode output and the publish action. The viewer web app. | EXP-09, EXP-10, EXP-15, EXP-20 |
| M4 Search, extensions, signature | 5 (38) | The indexer and the MCP server. Local extension install. The signature verifier. | EXP-05, EXP-13, EXP-17 |
| M5 Release candidate | 6 (44) | Security review, governance texts and `1.0.0-rc` | EXP-14, EXP-16 |
| v1.0 Public review | 4 (48) | Public review of the specification and the release candidate | None |
| v1.1 Policy enforcement | 6 (54) | The managed viewer build, the `enforced` status and the policy profile | EXP-21, on the managed viewer build |

## 2. Exit criteria

Each step ends when it meets every criterion below and its platform gate (ENG-20). [Pins §12.2](pins.md#122-gate-at-the-end-of-each-milestone-eng-20) lists the platform gates.

| Step | Exit criterion |
|---|---|
| M0 | The trademark clearance search finds no conflict (EXP-19). |
| M0 | The specification editor has set the project domain for the M1 schemas (U10). |
| M0 | The team has fixed the parser strategy and the body byte limit (EXP-06). |
| M0 | Draft 0.1 fixes fences, ids, front matter, suffix, version line, assets and fallback. |
| M0 | The specification has 150 examples, with the example file. |
| M1 | All 400 parser cases pass on Node.js, Chromium and the binary. |
| M1 | The leak matrix passes in Chromium. The project has sent the IANA template. |
| M2 | Browser tests pass 100% in three browser engines. The budgets in [pins](pins.md) are met. |
| M2 | Each browser engine has the safety claim or uses [restricted mode](browser.md#44-restricted-mode). |
| M2 | Specification 0.5 is out. |
| M3 | The Viewer, Browser Viewer and Exporter classes pass in CI. |
| M4 | All seven conformance classes pass in CI. Two sample extensions work. Specification 0.9 is frozen. |
| M5 | No high-severity finding is open. One external implementer runs the suite. |
| v1.0 | Four weeks pass with no high-severity specification issue. |
| v1.1 | Locked rules hold in the managed viewer build in a managed browser. The decision reports show `enforced`. |

The plan assumes five to six engineers. v1 shows the decision report for a policy, and enforcement waits for v1.1 (U11).

## 3. Main risks

| Id | Risk | Effect | Control | Experiment |
|---|---|---|---|---|
| RK1 | Firefox or WebKit does not apply a `srcdoc` frame's CSP to its Workers, or lets WebRTC out. Or a host page has no `frame-src` rule. | A Diagram frame or Scene frame can reach the network. | The safety claim covers a browser engine only after the leak test. A host page without `frame-src` falls back to restricted mode. | EXP-03 |
| RK2 | The TypeScript parser misses the EXP-06 parse budget for tables or on the reference phone. | First render misses its budget in [pins](pins.md). One file shows on one device and fails on another. | A parser interface, a Worker for large files and a body byte limit for the slowest device. A Rust parser can replace the TypeScript parser. | EXP-06 |
| RK3 | Agents write the chart words, ids or markers wrongly. | Fewer than 95% of agent files are valid before repair. | A small vocabulary, schemas, fence repair, the Agent Skill and author warnings. | EXP-01 |
| RK4 | Dagre lays out grouped flowcharts worse than ELK, or the scene converter loses a node, edge or label. | Diagrams fail the EXP-08 criterion. | ELK within the `diagram.js` bundle chunk budget in [pins](pins.md). A PNG from the Diagram frame. | EXP-08 |
| RK5 | Markdown tools show the id comments or the asset payload. | Readers of plain tools see comment text. Tools that escape HTML show the most. | Comment forms that 5 of 7 parser set-ups hide. A list of the tools that escape HTML. | EXP-02 |
| RK6 | Mermaid or Vega publish more security advisories. | A defect in Mermaid or Vega runs in a frame. | A subset pre-check, a locked configuration, frames, the scene check and the 7-day patch rule. | EXP-03, the leak suite each night |
| RK7 | Readers approve every data prompt. | Tracking can occur after approval. | Organisation policy before prompts, the full URL and static data first. | EXP-04 |

## 4. The U3 check

User decision U3 adopts native rendering (BRW-01) unless the integration finds a fault in it. The integration found no fault. Two gates remain: the leak test in Firefox and WebKit (EXP-03, M2) and the parser speed (EXP-06, M0). [Browser §10](browser.md#10-why-this-design) compares the options.

## Decisions

The [decision register](decision-register.md) and the [conflict log](conflict-log.md) hold each record.

| Id | Title |
|---|---|
| [PKG-21](decision-register.md#06-packaging-governance-and-implementation-pkg) | Release v1 after milestones M0 to M5 |
| [ENG-20](decision-register.md#09-engineering-platform-eng) | One platform gate for each milestone |
| [U3](decision-register.md#user-decisions-u) | Native rendering unless a fault appears |
| [U10](decision-register.md#user-decisions-u) | Project domain set at the M0 exit |
| [U11](decision-register.md#user-decisions-u) | Policy design in v1, enforcement in v1.1 |
| [C06](conflict-log.md) | 7-day patch rule for Mermaid and Vega |

## Why this design

The format is the part that is hardest to change after release. So M0 tests parsing speed, agent output and plain-tool display before draft 0.1 fixes them. Every other part depends on `@tavola/core` and its suite, so they come next. The browser viewer and validator then let early users write, check and view files before deck, PDF, search and extensions arrive. A four-week public review finds specification faults before 1.0 is final. Enforcement needs a managed viewer build, so it moves to v1.1 and v1.0 stays inside 48 weeks.

## Read next

- [pins](pins.md): the platform gates, budgets and quality targets for each milestone.
- [experiments](experiments.md): the method and pass criterion of each experiment.
- [open-items](open-items.md): the open items and their due milestones.
