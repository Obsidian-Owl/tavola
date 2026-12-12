# Roadmap and risks

> **Summary**
> - **What:** the v1 milestones M0 to M5, the release steps v1.0 and v1.1, the exit criteria for each step, and the main risks.
> - **Who:** the project lead, milestone owners, reviewers and implementers who plan work.
> - **Decision / result:** the plan tests the hard-to-reverse format first. v1.0 ships after 48 weeks. Policy enforcement follows in v1.1.

**Status:** current. **Read next:** [pins](pins.md), [experiments](experiments.md), [open-items](open-items.md), [glossary](../glossary.md).

## 1. Milestones

| Step | Weeks (total) | Content | Exit criteria |
|---|---|---|---|
| M0 Experiments, draft 0.1 | 8 (8) | Run EXP-06 first. Then run EXP-01, EXP-02, EXP-08, EXP-18 and EXP-19. Decide O10. Reserve the npm and PyPI names. | The name is clear. The specification editor has set the project domain for the M1 schemas (U10). The team has fixed the parser strategy and the body byte limit. Draft 0.1 fixes fences, ids, front matter, suffix, version line, assets and fallback. There are 150 specification examples, with the example file. |
| M1 Core and suite | 8 (16) | `@tavola/core`, the conformance harness and the native binary with Go and Python wrappers. Choose the default embedding model. Run EXP-03 in Chromium, and EXP-12. | All 400 parser cases pass on Node.js, Chromium and the binary. The leak matrix passes in Chromium. The project has sent the IANA template. |
| M2 Browser viewer and validator | 10 (26) | `@tavola/view` doc view, frames, the standalone viewer and the entry points. The validator, the LSP and the Agent Skill. The policy schema, decision function and decision report (U11). Run EXP-03 in Firefox and WebKit, and EXP-04, EXP-07 and EXP-11. | Browser tests pass 100% in three browser engines. The budgets in [pins](pins.md) are met. Each browser engine has the safety claim or restricted mode. Specification 0.5 is out. |
| M3 Deck, PDF, pre-rendered mode | 7 (33) | Deck view and presenter window. PDF export. Pre-rendered mode output and the publish action. The viewer web app. Run EXP-09, EXP-10, EXP-15 and EXP-20. | The Viewer, Browser Viewer and Exporter classes pass in CI. |
| M4 Search, extensions, signature | 5 (38) | The indexer and the MCP server. Local extension install. The signature verifier. Run EXP-05, EXP-13 and EXP-17. | All seven conformance classes pass in CI. Two sample extensions work. Specification 0.9 is frozen. |
| M5 Release candidate | 6 (44) | Security review, governance texts and `1.0.0-rc`. Run EXP-14 and EXP-16. | No high-severity finding is open. One external implementer runs the suite. |
| v1.0 Public review | 4 (48) | Public review of the specification and the release candidate. | Four weeks pass with no high-severity specification issue. |
| v1.1 Policy enforcement | 6 (54) | The managed viewer build, the `enforced` status and the policy profile. Run EXP-21. | Locked rules hold in a managed browser. The decision reports show `enforced`. |

## 2. Rules

- The project MUST run the format experiments in M0 before it fixes the format in draft 0.1.
- Each milestone exit MUST meet its exit criteria and its platform gate (ENG-20). Section 12.2 of [pins](pins.md) lists the platform gates.
- Each open item MUST close by its due milestone, or its owner MUST record a new date in [open-items](open-items.md).
- The plan assumes five to six engineers (PKG-21). If the team is smaller, the project SHOULD move work to v1.1, not stretch v1.0.
- v1 shows the decision report for a policy. Enforcement MUST wait for v1.1 (U11).

## 3. Main risks

| Id | Risk | Effect | Control | Experiment |
|---|---|---|---|---|
| R1 | Firefox or WebKit does not apply the CSP of a `srcdoc` frame to its Workers. Or WebRTC gets out, or a host page has no `frame-src` rule. | An engine frame can reach the network. | The safety claim covers a browser engine only after the leak test. A host page without `frame-src` falls back to restricted mode. | EXP-03 |
| R2 | The TypeScript parser is too slow for tables or on slow devices. | First render misses its budget in [pins](pins.md). One file shows on one device and fails on another. | A parser interface, a Worker for large files and a body byte limit for the slowest device. A Rust parser can replace the TypeScript parser. | EXP-06 |
| R3 | Agents write the chart words, ids or markers wrongly. | Files are not valid, and agents enter repair loops. | A small vocabulary, schemas, fence repair, the Agent Skill and author warnings. | EXP-01 |
| R4 | Dagre draws grouped flowcharts badly, or the scene converter loses detail. | Diagrams are poor. | ELK within the `diagram.js` bundle chunk budget in [pins](pins.md). A PNG from the diagram frame. | EXP-08 |
| R5 | Markdown tools show the id comments or the asset payload. | Plain tools show noise. Tools that escape HTML show the most. | Comment forms that 5 of 7 parser set-ups hide. A list of the tools that escape HTML. | EXP-02 |
| R6 | Mermaid or Vega advisories continue. | A drawing engine defect runs in a frame. | A subset pre-check, a locked configuration, frames, the scene check and the 7-day patch rule. | EXP-03 each night |
| R7 | Readers approve every data prompt. | Tracking can occur after approval. | Policy first, few prompts, the full URL and static data first. | EXP-04 |

## Decisions

| Id | Decision |
|---|---|
| [PKG-21](decision-register.md) | Release v1 after milestones M0 to M5, with five to six engineers. |
| [ENG-20](decision-register.md) | A platform gate for each milestone exit |
| [U10](decision-register.md) | The specification editor sets the project domain at the M0 exit. |
| [U11](decision-register.md) | v1 shows policy decisions. v1.1 enforces them. |
| [C06](conflict-log.md) | The 7-day patch rule for engine advisories |

## Why this design

The format is the part that is hardest to change after release. So M0 tests parsing speed, agent output and plain-tool display before draft 0.1 fixes them. Every other part depends on the core and its suite, so they come next. The browser viewer and validator then give early users a full loop for deck, PDF, search and extensions to build on. A four-week public review finds specification faults before 1.0 is final. Enforcement needs a managed browser build, so it moves to v1.1 and v1.0 stays inside 48 weeks.

## Read next

- [pins](pins.md): the platform gates, budgets and quality targets for each milestone.
- [experiments](experiments.md): the method and pass criterion of each experiment.
- [open-items](open-items.md): the open items and their due milestones.
