# Software factory

> **Summary**
> - **What:** how AI agents and people take a change from idea to release, with a gate at each step.
> - **Who:** the project lead, maintainers, and the agents that scope, build, review and merge.
> - **Decision:** Spec Kit drives the work. Browser and conformance tests prove each scenario. Paths set the risk class, and only low-risk changes merge with no person.

**Status:** current. **Read next:** [guardrails](guardrails.md#1-where-guardrails-sit), [code intelligence](code-intelligence.md#2-the-factory-graph), [engineering §6](../architecture/engineering.md#6-pull-request-gates).

## 1. The flow

```mermaid
flowchart LR
  accTitle: Factory flow from idea to release
  accDescr: An idea becomes a brief, a spec, a plan and tasks. A test agent writes red tests. An agent makes them pass. The PR steward opens the pull request, the review panel reviews it, and the merge steward merges it. Audits feed new ideas.
  A["Idea"] --> B["Brief"]
  B --> C["Spec"]
  C --> D["Plan and CALM update"]
  D --> E["Tasks and test map"]
  E --> F["Red tests"]
  F --> G["Code"]
  G --> H["Verify"]
  H --> I["Pull request"]
  I --> J["Review panel"]
  J --> K["Merge queue"]
  K --> L["Release checks"]
  M["Scheduled audits"] -.-> B
```

A gate is a check that must pass before the next step starts. Scripts and CI enforce each gate. An agent's own report never opens a gate.

## 2. Lanes

The lane sets how much process a change gets. The brief sets the lane.

| Lane | Use for | Required |
|---|---|---|
| Fix | A bug or a small change with no new behaviour | An issue, a failed test, then the fix. No spec. |
| Small | New behaviour with 1 to 3 scenarios and no architecture change | A spec of one page, then tests and code |
| Feature | More scenarios, or any architecture change | The full flow of §3, a CALM update and a decision record |
| Experiment | An experiment slice of the [delivery roadmap](../architecture/delivery-roadmap.md#shapes-in-the-diagrams) | A brief, a spec of one page and a report. The report proves each scenario, so the spec stays draft. The code stays on a branch. |

The brief also states an appetite: the lane and a target size of code and config, such as "Small, 300 changed lines". The appetite is a target for parsimony, not a gate (U36). Over it, the agent records a warning, a reason and the simplest cut that it considered. Over twice the appetite, the change goes back to the project lead.

The appetite counts the changed lines of code and config, not tests or test data (U52). No count includes `features/`, `docs/`, `.specify/`, `.claude/skills/`, lockfiles or other generated files, such as a ratchet baseline. The brief also gives a forecast of code, tests, test data and review fixes. [Slice size](sizing.md#2-forecast-steps) says how, and the plan checks it against the spec. A brief with more than three separate parts proposes a split into slices. [Guardrails §2](guardrails.md#2-guardrails-against-excess-complexity) gives the other limits.

## 3. Steps and gates

| Step | Who | Gate to the next step | Output |
|---|---|---|---|
| Scope | `/speckit-factory-scope` and the project lead | The project lead approves the brief | `features/NNN-name/brief.md` |
| Spec | `/speckit-specify`, `/speckit-clarify` | No open question; each scenario has an id; `doccheck` passes | `spec.md` |
| Plan | `/speckit-plan`, `architect` agent | `calm validate --strict` passes; a decision record for each new decision; a Names row for each new public name ([names §6](names.md#6-names-in-the-factory-flow)) | `plan.md`, CALM change |
| Tasks | `/speckit-tasks`, `/speckit-analyze` | Each scenario id has a test task in layer 3, 5 or 6 | `tasks.md`, test map |
| Red tests | `test-author` agent | The new tests fail for the stated reason | One test commit |
| Code | `/speckit-implement`, `implementer` agent | The red tests pass. The scenario tests did not change. | Code commits |
| Verify | `/speckit-factory-verify`, `verifier` agent | All gates of [engineering §6](../architecture/engineering.md#6-pull-request-gates) and §5 pass | Evidence |
| Pull request | `pr-steward` agent | The template of §7 is complete | Draft pull request |
| Review | Review panel (§9) | The review closes by its exit route | Review record |
| Merge | `merge-steward` agent | The risk class rules of §10 hold | Merge to `main` |

## 4. Spec Kit

Spec Kit gives the commands `constitution`, `specify`, `clarify`, `plan`, `checklist`, `tasks`, `analyze`, `implement` and `converge`. The factory keeps its core as published. Two local parts change its behaviour (U17).

| Part | Kind | What it does |
|---|---|---|
| `tavola-preset` | Preset | Puts feature work in `features/NNN-name/` (U19). Adds the brief, lanes, non-goals and the complexity ledger. Gives specs a summary box, a journey diagram and a scenario table. Puts test tasks before code tasks. |
| `tavola-factory` | Extension | Adds `/speckit-factory-scope`, `/speckit-factory-red`, `/speckit-factory-verify` and `/speckit-factory-pr`. Its hooks offer the brief before `specify`, require red tests before `implement`, and run the verify step after `implement`. `/speckit-tasks` writes the test map. |

The project reads community extensions for ideas only, and installs none of them. The maintainers of the Spec Kit catalogue do not audit its entries.

The constitution states the rules of §5 and [guardrails §2.2](guardrails.md#22-trace-each-addition-plan-step). It links [STANDARD](../STANDARD.md#2-the-four-plain-language-principles) for the rules of text.

## 5. Proof by tests

End-to-end tests and integration tests prove a feature. Unit tests guard against regressions (U22). The factory maps these names to the test layers of [engineering §5.1](../architecture/engineering.md#51-test-layers).

| Factory name | Test layer | Example |
|---|---|---|
| End-to-end | 5 Browser, 6 Visual and accessibility | Playwright opens a file in a Browser Viewer profile |
| Integration | 3 Conformance | A conformance case runs through the Node, binary, Go and Python adapters |
| Regression | 1 Unit, 2 Property | Vitest, `go test`, pytest, fast-check |

Rules:

1. **Each scenario has a proof.** Each scenario id in a spec, such as `S-004`, maps to a conformance case or a browser test. A factory tool scenario maps to a layer 3 test that runs the command on a fixture folder (U34). A test of a fact about this repository MAY run on the real repository (U38). The test name holds the id. A script builds the trace matrix, and CI fails when a scenario has no test that passes.
2. **Red before green.** The `test-author` agent commits the tests before any product code. A setup commit MAY come before the red commit ([U40](../architecture/decision-register.md#owner-decisions-u)). The red commit changes only tests, the test map and the spec status, from draft to current. CI runs the tests on that commit and expects a failure.
3. **Separate duties.** The implementer never edits a scenario test. A hook blocks the edit. A CI check fails a change to a scenario test unless its spec changes after the red commit.
   CI checks rules 2 and 3 on the commits of a pull request. The merge queue squashes them into one commit, so it skips these two checks.
4. **No skipped tests.** `test.skip`, `.only` and `fixme` fail CI.
5. **Visual evidence.** Each browser test saves a screenshot. The PR steward puts the screenshots in the pull request.
6. **One trace.** The trace matrix extends [traceability](../architecture/traceability.md). It links requirement, decision, rule id, scenario and test.

## 6. Architecture as code

The CALM model in `calm/` describes the nodes, trust zones, flows and controls of Tavola (ENG-24). CALM is the FINOS Common Architecture Language Model, in JSON.

| CALM part | Source |
|---|---|
| Nodes | The packages of [engineering §2](../architecture/engineering.md#2-repository-layout), the native binary, the wrappers, the indexer and the MCP server |
| Trust zones | The zones of [security §1](../architecture/security.md#1-trust-boundaries) |
| Flows | Open an untrusted file; validate a file; show a deck; index a folder |
| Controls | The SEC decisions, such as "the core does no I/O" |
| Metadata | Owner role and decision ids |

- The `architect` agent updates the model in the plan step. It uses the CALM agent skill from `calm init-ai`.
- CI runs `calm validate --strict` as a job of `ci-ok`. The PR steward puts the CALM diagram of each change in the pull request.
- [Code intelligence §3](code-intelligence.md#3-calm-conformance) checks that the code matches the model.
- Each release adds a CALM timeline moment.

## 7. Plain language and visual output

Specs, plans, briefs and pull request bodies follow [STANDARD](../STANDARD.md#2-the-four-plain-language-principles). `tools/doccheck` checks `features/` and each pull request body.

| Document | Top of the document |
|---|---|
| Spec | Summary box; a Mermaid journey diagram; the scenario table: id, given, when, then, test |
| Pull request | Summary: what changed, the risk class and the decision the reader must make |
| | A Mermaid diagram of the changed CALM nodes |
| | Screenshots before and after the change |
| | Evidence: scenario, test, result |
| | Architecture: CALM change and decision records |
| | Security: tool findings, new dependencies, changed controls |
| | Next step: what a person must do, or "none" |

When the Tavola viewer can show charts and diagrams, specs and pull request summaries move to Tavola files.

## 8. Agents

Agents live in `.claude/agents/` and skills in `.claude/skills/`. Each agent has one job, the tools of that job only, and a definition of done.

The factory supports four agent harnesses (U39, U42). Each calls `edit-guard` from its own hook file. All but Antigravity also call `names --hook` (ENG-31).

| Harness | Hook file | Notes |
|---|---|---|
| Claude Code | `.claude/settings.json` | Reads `AGENTS.md`, `.claude/skills/` and `.claude/agents/` |
| Codex | `.codex/hooks.json` | Reads project hooks only in a trusted project, and from the main checkout in a worktree. Review each change in `/hooks`. |
| OpenCode | `.opencode/plugins/factory-guard.ts`, and `opencode.json` for the denies | Reads `AGENTS.md` and `.claude/skills/`, and loads the plugin on its own |
| Antigravity | `.agents/hooks.json` | Denies an edit when the guard cannot run. The App skips workspace hooks until you trust the folder. The Antigravity docs do not say that remote agents run them. Reads `.claude/skills/` through `.agents/skills.json`. A remote agent runs `.agents/environment.json`. |

Cursor, Copilot and Gemini read `AGENTS.md` and some skill folders, and have no factory hook files yet. Agents for OpenCode, Codex and Antigravity wait for a later slice.

| Agent | Job | Writes |
|---|---|---|
| `scout` | Write the brief: problem, user, lane, appetite, non-goals, risks | `brief.md` |
| `architect` | Update CALM, write decision records, check patterns | `calm/`, records |
| `test-author` | Write failed tests from the scenarios | Tests |
| `implementer` | Make the red tests pass | Source code |
| `verifier` | Run all gates, build the trace matrix and evidence | Nothing |
| `pr-steward` | Open and maintain the pull request; answer review threads; keep CI green | Its own branch |
| `review-correctness`, `review-tests`, `review-security`, `review-architecture`, `review-docs`, `review-simplicity` | The review panel (§9) | Nothing |
| `refuter` | Try to refute each finding before triage | Nothing |
| `merge-steward` | Apply the risk class rules; queue the merge | Nothing |
| `release-captain` | Run the release checks; write the release notes | Release files |
| `auditor` | Run the scheduled audits (§11) | Issues only |

The review and steward workflows use the project lead's Claude subscription token for now (U15). Only those workflows get the token. They get the smallest GitHub permissions that work. They never run on `pull_request_target`.

## 9. Reviews

The panel follows the [review standard](../REVIEW-STANDARD.md#11-ai-reviewers): evidence for each finding, a refuter, no finding quota, and caps. This section tailors it for factory pull requests (U21).

| Review standard item | Factory pull request |
|---|---|
| Profile | Light for low risk. Standard for medium risk. Audit for high risk. |
| Charter | A class charter for each risk class. The project lead approves each one once. The pull request body names the charter and the baseline. |
| Reviewers | The six panel agents, each with one lens. Each reads only the diff and the files that the factory graph names. |
| Model | As [U26](../architecture/decision-register.md#owner-decisions-u) says. The panel job passes the alias `opus` or `sonnet`. The pinned Claude Code version decides which model each alias names. |
| Coordinator | The `merge-steward` agent |
| Fixer | The `pr-steward` agent. It never verifies its own fix. |
| Verifier | The `refuter` agent |
| Approver, low risk | The class charter. The review closes only by Route A. A design question, a risk acceptance or a Route B close goes to a person. |
| Approver, medium and high risk | A code owner who is not the author. While one maintainer works alone, that maintainer approves when they add the pull request to the merge queue (U25). |

The review workflow runs the panel in CI, in three jobs. No job runs code from the pull request.

| Job | Holds | Does |
|---|---|---|
| Bundle | A read-only GitHub token | Copies the changed files at the head into an artifact. It skips drafts and forks. |
| Panel | The Claude token, in the `factory-review` environment | Runs the panel over the bundle. Claude can only read files. The job blocks every host but the named ones. |
| Post | A short-lived GitHub App token | Checks each finding and its quote against the bundle, then posts one comment review. It withholds output that looks like a secret. If the panel fails, it posts a note with a link to the run. |

A pull request starts a review when it leaves draft, or when someone adds the `review` label.

## 10. Risk classes and merge

Paths set the risk class (ENG-21, U16). The diff and the agent can raise the class, but never lower it. `tools/factory/factory.config.json` holds the exact paths, and `mise run factory:codeowners` writes CODEOWNERS from them.

| Class | Paths | Merge |
|---|---|---|
| High | `.github/`, `mise.toml`, `patches/`, `packages/core`, `packages/view`, `packages/exthost`, `schemas/`, `spec/`, `calm/`, `tools/factory/`, `tools/review-runner/`, `tools/doccheck/`. Lint, type, format and agent settings, including `opencode.json`, `opencode.jsonc`, `.mcp.json`, `.opencode/`, `.codex/`, `.gemini/`, and the hook, environment, skills and bootstrap files of `.agents/`. `docs/spec/`, `docs/factory/`, the decision register, the conflict log and the two standards. The `spec.md` and `test-map.json` of each feature folder (U41). | A code owner approves |
| Medium | Other folders in `packages/` and `tools/`; `go/`, `python/`, `extensions/`; expected results in `conformance/`; agents, skills, other `.agents/` files, Spec Kit files; `package.json` and the lockfile | A code owner approves |
| Low | Other files in `docs/`; `examples/`; other files in `features/`; new tests that change no expected result | Automatic, after every gate passes and the review closes by Route A |

The ruleset needs no approval count. With a second maintainer, it needs a code owner review, and CODEOWNERS lists only the high and medium paths. Thus a person approves each high or medium change. While one maintainer works alone, code owner review is off (U25). The maintainer approves a change when they add it to the merge queue. The merge queue and the three required checks of [engineering §6](../architecture/engineering.md#6-pull-request-gates) stay as they are.

## 11. Audits and release checks

| Audit | When | Output |
|---|---|---|
| Architecture drift: discovered model against CALM | Weekly | An issue with a diagram of each gap |
| Simplicity: dead code, duplication, unused dependencies | Weekly | One Fix lane issue for each item |
| Security: tool trends and a long fuzz run | Weekly | An issue for each finding |
| Docs: specs that no longer match the code; broken links; code words with no glossary row ([names §6](names.md#6-names-in-the-factory-flow)) | Monthly | An issue list |
| Factory health: gate failure rates, false findings, time from spec to merge | Monthly | A report with charts |

Audits only open issues. The project lead chooses which issues become briefs.

Release checks add two items to [engineering §8](../architecture/engineering.md#8-releases). The trace matrix is complete, and the release adds a CALM timeline moment.

## 12. Phases

| Phase | Content | Result |
|---|---|---|
| 1. Spine | Spec Kit with the preset, the extension and the constitution. CI jobs for the test map, red-first and the trace matrix. The CALM baseline, the review panel, the ENG-21 ruleset and the `mise` factory tasks. The name checks (SL-50, SL-51). | A first feature goes from spec to merge with proof |
| 2. Stewards | `scout`, `pr-steward`, `merge-steward`, risk class script, impact report, Serena | Less work for a person on each pull request |
| 3. Operations | `release-captain`, audits, metrics history, factory health report, Tavola files for specs | The factory checks itself |

Phase 1 adds the factory tool versions to [pins §7](../architecture/pins.md#7-tools).

## 13. Decisions

| Id | Title |
|---|---|
| [ENG-21](../architecture/decision-register.md#09-engineering-platform-eng) | Risk classes set who approves a merge |
| [ENG-22](../architecture/decision-register.md#09-engineering-platform-eng) | Spec Kit with a local preset and extension |
| [ENG-23](../architecture/decision-register.md#09-engineering-platform-eng) | Each scenario proven by a browser or conformance test |
| [ENG-24](../architecture/decision-register.md#09-engineering-platform-eng) | CALM model of the architecture in CI |
| [ENG-25](../architecture/decision-register.md#09-engineering-platform-eng) | Agent team and review panel |
| [ENG-26](../architecture/decision-register.md#09-engineering-platform-eng) | Simplicity guardrails |
| [ENG-27](../architecture/decision-register.md#09-engineering-platform-eng) | Factory graph on open formats |
| [ENG-28](../architecture/decision-register.md#09-engineering-platform-eng) | Tavola security queries and threat model |
| [ENG-29](../architecture/decision-register.md#09-engineering-platform-eng) | Scheduled audits that open issues |
| [ENG-30](../architecture/decision-register.md#09-engineering-platform-eng) | Name rules and lexicon checks |
| [ENG-31](../architecture/decision-register.md#09-engineering-platform-eng) | Edit guard in every agent harness |
| [C70](../architecture/conflict-log.md) | Automatic merge for low-risk changes |
| [C71](../architecture/conflict-log.md) | Format keys in kebab-case |
| [U15 to U22](../architecture/decision-register.md#owner-decisions-u) | Owner decisions on the factory |
| [U25](../architecture/decision-register.md#owner-decisions-u) | No required approval while solo |
| [U26](../architecture/decision-register.md#owner-decisions-u) | Latest Opus for Audit reviews, latest Sonnet for the rest |
| [U27 to U30, U32, U33, U35, U37](../architecture/decision-register.md#owner-decisions-u) | Owner decisions on names |
| [U34](../architecture/decision-register.md#owner-decisions-u) | Layer 3 proof for factory tools |
| [U38](../architecture/decision-register.md#owner-decisions-u) | Layer 3 proof of a repository fact |
| [U36](../architecture/decision-register.md#owner-decisions-u) | Appetite as a guide |
| [U39](../architecture/decision-register.md#owner-decisions-u) | Supported agent harnesses |
| [U40](../architecture/decision-register.md#owner-decisions-u) | Setup commit before the red commit |
| [U41](../architecture/decision-register.md#owner-decisions-u) | A feature's spec and test map are high risk |
| [U42](../architecture/decision-register.md#owner-decisions-u) | Antigravity as a fourth agent harness |
| [U52](../architecture/decision-register.md#owner-decisions-u) | Appetite of code and config, with a forecast |

## 14. Read next

- [Guardrails](guardrails.md#1-where-guardrails-sit): scope, simplicity and the guardrail matrix.
- [Code intelligence](code-intelligence.md#2-the-factory-graph): the factory graph, CALM conformance and security tools.
- [Names](names.md#2-the-lexicon): the lexicon, the verb lexicon and the name checks.
- [Slice size](sizing.md#2-forecast-steps): the forecast of a slice and the classes that it counts.
- [Review standard](../REVIEW-STANDARD.md#2-profiles): profiles, roles and exit routes.
