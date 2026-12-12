# Proposal: Tavola as a software factory for AI coding agents

Dec 11, 2026 · Status: **for review, nothing built yet**

## In one minute

- **What:** a repeatable path from idea to release. AI agents do most of the work, and every step has a check that a person or machine can verify.
- **Flow:** Spec Kit (`/speckit.*`), extended with our own *preset* so that specs, plans and tasks follow our rules for tests, plain English and architecture.
- **Proof comes from the top of the test pyramid.** Each acceptance scenario in a spec must map to a Playwright end-to-end test or an integration test. Tests are written and seen to fail *before* the code exists, by a different agent from the one that writes the code.
- **Architecture as code:** a FINOS CALM model in `architecture/`, validated in CI, updated in the plan step, and drawn as a diagram in every PR that changes it.
- **People read quickly:** specs and PRs open with a summary box, a diagram and an evidence table. Prose follows the ISO 24495-1 plain language principles and is linted.
- **Fit with the architecture** (PR #1) is in [alignment.md](alignment.md). It takes precedence where the documents differ.
- **Guardrails against over-engineering and the wider guardrail strategy** are in [guardrails.md](guardrails.md). Code intelligence (impact analysis tied to CALM) and the security analysis stack are in [code-intelligence-and-security.md](code-intelligence-and-security.md).
- **Start small:** phase 1 gives us the spine (spec → tests → code → review → merge). Stewards, release checks and audits come in phases 2 and 3.

## 1. The flow at a glance

```mermaid
flowchart LR
    A[Idea] --> B[Scope<br/>/factory.scope]
    B --> C[Spec<br/>/speckit.specify<br/>+ clarify]
    C --> D[Plan + CALM update<br/>/speckit.plan]
    D --> E[Tasks + test map<br/>/speckit.tasks + analyze]
    E --> F[Red tests<br/>test-author agent]
    F --> G[Implement<br/>/speckit.implement]
    G --> H[Converge + verify<br/>/speckit.converge]
    H --> I[Visual PR<br/>pr-steward]
    I --> J[Review panel<br/>5 reviewers]
    J --> K[Merge steward<br/>merge queue]
    K --> L[Release checks<br/>release-captain]

    M[Scheduled audits:<br/>architecture, tech debt,<br/>security, docs] -.-> B
```

Each arrow is a **gate**. A gate is a check that must pass before the next step starts. Gates are enforced by scripts and CI, not by an agent promising it did the work.

| Step | Who does it | Gate to move on | Output |
| --- | --- | --- | --- |
| Scope | `scout` agent + you | You approve the one-page brief | `specs/NNN-name/brief.md` |
| Spec | Spec Kit `specify`, `clarify` | No open `[NEEDS CLARIFICATION]`; every scenario has an ID; plain-English lint passes | `spec.md` |
| Plan | Spec Kit `plan` + `architect` agent | `calm validate --strict` passes; ADR written for any new decision | `plan.md`, CALM diff, ADR |
| Tasks | Spec Kit `tasks`, `analyze` | Every scenario ID maps to at least one E2E or integration test task | `tasks.md`, `test-map.md` |
| Red tests | `test-author` agent | New tests run and **fail for the right reason** | Test commit |
| Implement | Spec Kit `implement` | Red tests now pass; implementer did not edit those tests | Code commits |
| Converge | Spec Kit `converge` + `verifier` agent | Full suite green; trace matrix complete | Evidence bundle |
| PR | `pr-steward` agent | PR template complete with screenshots and diagrams | Draft PR |
| Review | 5 reviewer agents + you | No blocking findings; human approval for higher-risk PRs | Approved PR |
| Merge | `merge-steward` | Merge queue green on latest `main` | Merged commit |
| Release | `release-captain` | Release checklist all green | Tag + notes |

## 2. Why Spec Kit, and what we change

Spec Kit (v1.x) gives us a solid core pipeline: `constitution → specify → clarify → plan → checklist → tasks → analyze → implement → converge`. It also has **presets** (change existing templates and commands), **extensions** (add commands), and **hooks** (run before or after a core command).

What it does not give us out of the box:

1. Tests are optional and often written after the code.
2. Nothing proves that each requirement has a test.
3. Specs are long and text-heavy.
4. No architecture model, review panel or release process.

**Proposal:** keep Spec Kit core untouched and add one local preset plus one local extension that we own.

| Piece | Type | What it does |
| --- | --- | --- |
| `tavola-preset` | Preset (wraps core templates) | Spec template with summary box, user-journey diagram, numbered Given/When/Then scenarios (`S-001`…), and plain-English rules. Plan template with a CALM section, ADR links and a test strategy table. Tasks template that puts test tasks before code tasks. |
| `tavola-factory` | Extension | New commands: `/factory.scope`, `/factory.red`, `/factory.verify`, `/factory.pr`. Hooks: after `tasks` → build test map; before `implement` → require red tests; after `implement` → run verify. |

**On community extensions:** the catalogue has 200+ entries and the maintainers do not audit them. I suggest we read a few as **inspiration only** (Test-First Governance, Architecture Guard, Quality Gates, Security Review, Pull Request Workflow) and write our own small versions. That keeps the supply chain short and the behaviour ours.

## 3. Testing: proof from the top of the pyramid

```mermaid
flowchart TB
    subgraph Proves the feature works
      E2E["E2E — Playwright<br/>real browser, real viewer<br/>doc view, deck view, visuals"]
      INT["Integration<br/>parser → renderer → HTML,<br/>CLI validate, search index"]
    end
    subgraph Guards against regressions
      PROP["Property and fuzz tests<br/>parser and sanitiser"]
      UNIT["Unit tests<br/>small, fast, optional per task"]
    end
    E2E --- INT --- PROP --- UNIT
```

**Rules (written into the constitution):**

1. **Every scenario has a test.** Each `S-xxx` in a spec maps to at least one Playwright or integration test. The test name includes the ID, for example `test('S-004 deck view shows one section per slide')`. A script builds a **trace matrix** and CI fails if any scenario has no test.
2. **Red before green.** The `test-author` agent writes the tests in their own commit. CI checks out that commit and confirms the new tests fail. A test that passes before the code exists proves nothing.
3. **Separation of duties.** The implementer may not change a test marked for a scenario. A hook blocks those edits during `/speckit.implement`; a CI check flags any change to those tests that has no matching change to the spec.
4. **No skipping, no quarantining** to get green. `test.skip`, `.only` and `fixme` fail CI.
5. **Visual evidence.** Playwright saves screenshots (and video for deck flows) for every E2E scenario. Visual regression snapshots guard the look of charts, diagrams and themes.
6. **Safety is tested in the browser.** Tavola promises that nothing in a file can run. We keep a hostile-input corpus (XSS payloads, `javascript:` links, SVG scripts, remote images, CSS exfiltration). Playwright opens each one and asserts: no script ran, no network request left the page, no dialog opened. Fuzz tests run the parser with random input.
7. **Unit tests are welcome** for tricky logic and regressions, but they never satisfy a scenario on their own.
8. **Mutation testing** (Stryker) runs weekly on the parser and sanitiser to show the tests actually catch bugs.

## 4. Architecture as code with FINOS CALM

CALM (Common Architecture Language Model) is a JSON model of nodes, relationships, interfaces, flows and controls. The CLI validates it, draws it and turns it into docs. It has agent support for Claude Code (`calm init-ai -p claude`, then the `/calm` skill), and an **architecture discovery skill** that drafts a model from code.

```mermaid
flowchart LR
    P[plan.md] -->|architect agent edits| M[architecture/tavola.arch.json]
    M --> V{calm validate --strict<br/>against our patterns}
    V -->|pass| D[calm docify → diagrams]
    D --> PR[Diagram + diff in PR]
    V -->|fail| X[PR blocked]
    M --> T[calm timeline<br/>one moment per release]
```

**Proposed layout**

```
architecture/
  tavola.arch.json        # the model: parser, renderer, viewer, sandbox, CLI, search
  patterns/               # rules the model must follow
  controls/               # e.g. "no-network-by-default", "extension-sandbox"
  flows/                  # e.g. "open untrusted document", "agent validates doc"
  timeline.json           # one moment per release
docs/adr/                 # decisions, linked from the model
```

**How agents use it**

- `/speckit.plan` must update the model when a change adds or changes a component, interface or data flow. The `architect` agent does this.
- **Controls carry the safety promises.** Tavola's principles become CALM controls on the right nodes. The architecture reviewer checks that a PR does not, for example, add a network path from the viewer without a declared, approved control.
- CI runs `calm validate --strict -f junit` and renders the before and after diagrams into the PR.
- The weekly architecture audit runs the discovery skill over the code and compares its draft with the committed model. Gaps become **drift** issues.

## 5. Plain English and visual outputs

**ISO 24495-1:2023** has four principles: readers can find what they need (**findable**), it is what they need (**relevant**), they can understand it (**understandable**), and they can use it (**usable**). The standard judges success by whether readers can use the document, not by readability scores.

| ISO principle | Rule for our specs, PRs and docs | How we check |
| --- | --- | --- |
| Relevant | State the reader and the decision needed at the top | Template field; reviewer checks |
| Findable | Summary box first; headings that are questions or tasks; tables over long lists | Template structure lint |
| Understandable | Short sentences, active voice, common words, terms defined once in a glossary | Vale rules + `docs-reviewer` agent |
| Usable | Every spec and PR ends with what the reader must do next | Template field; reviewer checks |

Readability scores are **advisory only**, as the standard suggests. We use Australian English.

**Spec layout (top of every spec):**

```
> Summary — 3 bullets: what, who it helps, how we'll know it works
[Mermaid user journey]
| ID | Given | When | Then | Test |
```

**PR layout:**

```
## TL;DR            1–3 lines and a risk badge (low / medium / high)
## What changed     Mermaid diagram of touched components (from CALM)
## Before / after   Playwright screenshots, side by side
## Evidence         Scenario → test → result table, coverage of scenarios
## Architecture     CALM diff, ADR links
## Security         Sanitiser corpus result, new dependencies, controls touched
## Reviewer notes   Where to look first
## Next step        What the human must decide
```

Screenshots are uploaded as CI artefacts and linked or embedded by the `pr-steward`.

**Dogfooding Tavola.** Tavola itself is a "Markdown plus visuals" format. Once the viewer can render charts and diagrams, specs and PR summaries become Tavola documents. That is a free, continuous test of our own product. Until then, we use GitHub Markdown with Mermaid, which also renders on GitHub.

## 6. The agent team

Agents live in `.claude/agents/` and skills in `.claude/skills/`. Each agent has a narrow job, its own tool permissions, and a written definition of done.

| Agent | Job | Can it write code? |
| --- | --- | --- |
| `scout` | Turns an idea into a one-page brief: problem, user, value, risks, rough size | No |
| `architect` | Updates CALM, writes ADRs, checks patterns | Architecture files only |
| `test-author` | Writes failing E2E and integration tests from spec scenarios | Tests only |
| `implementer` | Makes red tests green | Source only |
| `verifier` | Runs the full suite, builds the trace matrix and evidence | No |
| `pr-steward` | Opens and maintains the visual PR, answers review comments, keeps CI green | Yes, on its PR |
| **Review panel:** | | |
| `review-correctness` | Logic bugs, edge cases, error handling | No |
| `review-tests` | Do the tests prove the scenarios? Any weak assertions or mocks hiding the real thing? | No |
| `review-security` | Safety model, sanitiser, supply chain, secrets, OWASP | No |
| `review-architecture` | CALM conformance, coupling, tech debt added | No |
| `review-docs` | Plain English, PR and spec layout | No |
| `review-simplicity` | What can be deleted? Over-engineering and scope creep (see [guardrails.md](guardrails.md)) | No |
| `merge-steward` | Checks gates and approvals, queues the merge | No |
| `release-captain` | Runs release checks, writes plain-English release notes | Release files only |
| `auditor` | Scheduled audits (section 8) | No, opens issues |

**High-quality review** comes from three things:

1. **Several narrow reviewers instead of one broad one.** Each gets a focused checklist.
2. **Every finding is checked.** A second pass tries to disprove each finding, and only confirmed ones are posted. This cuts noise.
3. **Findings are ranked** (blocking, should fix, nit) and posted as inline comments with a suggested fix.

## 7. Gates in CI (GitHub Actions)

| Check | Runs on | Blocks merge? |
| --- | --- | --- |
| Lint, type check, build | Every push | Yes |
| Unit + integration tests | Every push | Yes |
| Playwright E2E (Chromium; full browser matrix nightly) | Every push | Yes |
| Hostile-input safety corpus | Every push | Yes |
| Trace matrix (every scenario has a passing test) | PR | Yes |
| Red-first check (new scenario tests failed before the code) | PR | Yes |
| Protected-test check (scenario tests changed without a spec change) | PR | Yes |
| `calm validate --strict` | PR | Yes |
| Vale plain-English lint on `specs/`, `docs/`, PR body | PR | Warn first, block later |
| Dependency review, CodeQL, secret scan | PR | Yes |
| Claude review panel | PR | Yes on blocking findings |
| Human approval | PR rated medium or high risk | Yes |

The merge uses a GitHub **merge queue**, so checks run again on the latest `main` before merging.

## 8. Periodic audits

| Audit | How often | Output |
| --- | --- | --- |
| Architecture drift (discovery skill vs. committed CALM) | Weekly | Issue with diagram of the gaps |
| Tech debt register (complexity, duplication, TODOs, slow tests, flaky tests) | Weekly | Updated `docs/tech-debt.md` with a trend chart |
| Security (dependencies, licences, sanitiser fuzzing run of an hour) | Weekly | Issue per finding |
| Mutation score on parser and sanitiser | Weekly | Trend in tech-debt doc |
| Docs freshness (specs that no longer match code, broken links) | Monthly | Issue list |
| Factory health (gate failure rates, review false positives, time from spec to merge) | Monthly | Short report with charts |

Audits only **open issues**. A person decides which ones become specs.

## 9. Release checks

- Full E2E matrix (Chromium, Firefox, WebKit) and visual regression green.
- Safety corpus and a longer fuzz run green.
- Format conformance suite: every example in the spec renders, and every invalid example fails with a plain-English error.
- Changelog via Changesets; semantic version matches the kind of change.
- SBOM, licence check, signed build provenance for npm packages.
- CALM timeline moment recorded for the release.
- Release notes in plain English, with screenshots of what changed.

## 10. Phases

| Phase | Scope | You get |
| --- | --- | --- |
| **1. Spine** (build first) | `CLAUDE.md`, constitution, Spec Kit + `tavola-preset`, test harness (Playwright, integration, Vitest, fuzz), trace-matrix and red-first scripts, CI gates, CALM baseline, PR template, Vale, `test-author`, `implementer`, `verifier`, review panel | A first feature can go from spec to merged PR with proof |
| **2. Stewards** | `scout`, `pr-steward`, `merge-steward`, merge queue, risk rating, security reviewer tuned to Tavola's safety model | Less hand-holding per PR |
| **3. Operations** | `release-captain`, release checks, scheduled audits, mutation testing, factory health report, dogfooding Tavola for specs and PRs | A factory that watches itself |

## 11. Decisions

| # | Decision | Status | Answer |
| --- | --- | --- | --- |
| 1 | Language and repo type | Decided by the architecture (PR #1) | TypeScript core in a pnpm monorepo; Go and Python wrappers over one native binary; `mise` for tasks. See [alignment](alignment.md). |
| 2 | Claude in CI | Decided (Dec 12) | Short term: your Claude subscription OAuth token (`claude setup-token`) stored as the `CLAUDE_CODE_OAUTH_TOKEN` secret. Move to a Console API key or a cloud provider when usage grows or more people join. |
| 3 | Merge policy | Decided (Dec 12) | Auto-merge low-risk PRs that pass every gate; your approval for medium and high risk. This changes ENG-14 in the architecture: risk is set by code-owned paths ([alignment §6](alignment.md)). |
| 4 | Spec Kit customisation | Decided (Dec 12) | Write our own `tavola-preset` and `tavola-factory` extension; community ones for ideas only |
| 5 | Code graph for agents | Decided (Dec 12) | Our own factory graph on SCIP, CALM and SARIF, plus Serena; time-boxed trial of CodeGraphContext |
| 6 | Plain-English lint | Changed (Dec 12) | Use the architecture's `docs/STANDARD.md` and `tools/doccheck` instead of Vale |
| 7 | Spec Kit folder | Decided (Dec 12) | `features/NNN-name/`, so `spec/` means only the format specification |
| 8 | Branch order | Decided (Dec 12) | Merge the architecture (PR #1) first, then align this branch |

**Notes on the OAuth token**

- The token belongs to your subscription. CI runs use your usage limits, and runs stop if the token expires or the plan changes.
- The repo is public. GitHub does not pass secrets to workflows triggered by PRs from forks, and we will not use `pull_request_target` with the token. That way, outside contributors' code never runs with your token.
- Only the review and steward workflows get the token. They also get the smallest GitHub permissions that work.

## Sources

- [GitHub Spec Kit](https://github.github.com/spec-kit/), [extensions](https://github.github.com/spec-kit/extensions/overview.html), [presets](https://github.github.com/spec-kit/presets/overview.html), [community presets](https://github.github.com/spec-kit/community/presets.html)
- [FINOS CALM AI tools](https://calm.finos.org/working-with-calm/calm-ai-tools), [CALM CLI](https://calm.finos.org/working-with-calm/cli/), [architecture discovery skill](https://calm.finos.org/tutorials/build-a-calm-architecture/architecture-discovery-skill-tutorial.md), [Thoughtworks Radar on CALM](https://www.thoughtworks.com/en-ca/radar/languages-and-frameworks/calm)
- [ISO 24495-1:2023 Plain language](https://www.iso.org/standard/78907.html), [AS ISO 24495.1:2024](https://store.standards.org.au/product/as-iso-24495-1-2024)
