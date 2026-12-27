# Factory guardrails

> **Summary**
> - **What:** the limits that keep agent work in scope, simple and safe, and the check that enforces each limit.
> - **Who:** maintainers who set the limits, and agents that work inside them.
> - **Decision:** each rule that protects quality or safety has a CI check. Changes trace to scenarios, and complexity metrics never get worse than on `main`.

**Status:** current. **Read next:** [factory overview](README.md#3-steps-and-gates), [code intelligence](code-intelligence.md#2-the-factory-graph).

## 1. Where guardrails sit

```mermaid
flowchart LR
  accTitle: Four layers of guardrails
  accDescr: Instructions are advisory. Hooks block a bad edit fast, but some modes skip them. CI checks are authoritative. Branch protection and a person have the final say.
  A["Instructions: AGENTS.md, constitution, skills"] --> B["Hooks: block an edit at once"]
  B --> C["CI checks: authoritative"]
  C --> D["Ruleset and a person: final say"]
```

| Layer | Good for | Limit |
|---|---|---|
| Instructions | How the project works | An agent can ignore an instruction |
| Hooks | A fast stop for a bad edit, in Claude Code, Codex, OpenCode and Antigravity ([overview §8](README.md#8-agents)) | Some modes and subagent calls skip hooks. Codex skips them in an untrusted project, and Antigravity in Restricted Mode. Antigravity remote agents may skip them. |
| CI checks | Proof that the rules held | The result comes later |
| Ruleset and a person | Judgement on risk and design | Slow, so the factory uses it for medium and high risk |

**Rule:** each guardrail that protects quality or safety has a CI check. A hook MAY repeat the check for speed.

## 2. Guardrails against excess complexity

Agent code tends to grow by copies, not by reuse. [One study](https://thenewstack.io/ai-coding-duplication-rose/) of 623 million changed lines found that duplicated blocks rose 81% from 2023 to 2026. In the same period, moved code fell from 21% to 3.8% of changed lines. Spec tools can also make more text than a reviewer reads. The guardrails below apply to the code and to the process.

### 2.1 Size the work (scope step)

- **Lanes** keep small work small ([overview §2](README.md#2-lanes)).
- **Appetite.** The brief states a target size of code and config. [Overview §2](README.md#2-lanes) says what it counts and what happens over it (U36, U52).
- **Forecast.** The brief also sizes tests, test data and review fixes ([slice size](sizing.md#2-forecast-steps)).
- **Non-goals.** Each brief and spec lists what the change does not do. Reviewers use the list to reject extra work.
- **Spec size.** A Small spec has one page. A Feature spec has three pages or fewer.

### 2.2 Trace each addition (plan step)

The constitution has two gates from the Spec Kit method:

- **Simplicity gate:** no structure for a future need.
- **Anti-abstraction gate:** use the framework directly, with one model for each concept.

`plan.md` also has a complexity ledger:

| Addition | Reason (scenario id) | Simpler option, and why not |
|---|---|---|
| A new dependency | `S-003` needs a Mermaid parse | Own parser: more than 200 lines ([engineering §4](../architecture/engineering.md#4-dependencies)) |
| A new interface | None | **Rejected.** It has one implementation. |

These additions need a ledger row: a dependency, package, service, interface or new layer. Config options, feature flags, plugin points and generic helpers also need one. A row with no scenario id needs the project lead's approval. Without it, the reviewers remove the addition.

### 2.3 Stay inside the task (code step)

- Each task in `tasks.md` lists the files that it expects to change. A hook warns on an edit to another file. CI lists such files in the pull request.
- The pull request shows its diff size against the appetite, with the reason and the simplest cut of [overview §2](README.md#2-lanes) when it is over.
- No code for later: no unused option, unused parameter, commented-out code or empty extension point.

### 2.4 Measure and ratchet (CI)

A ratchet compares each metric with its value on `main`. A pull request MUST NOT make a metric worse.

| Metric | Catches | TypeScript | Go | Python |
|---|---|---|---|---|
| Dead code and unused exports | Code that nothing calls | knip | golangci-lint `unused` | ruff `F401`, vulture |
| Duplication | Copies in place of reuse | jscpd | jscpd | jscpd |
| Complexity for each function | Functions that are hard to follow | oxlint rules, or a script | golangci-lint `gocognit` | ruff `C901` |
| Interfaces with one implementation | Abstraction with no need | Script | Script | Script |
| Code that no layer 3, 5 or 6 test runs | Code that no scenario needs | Coverage of those layers | Coverage of layer 3 | Coverage of layer 3 |

The last metric links simplicity to [proof by tests](README.md#5-proof-by-tests). If no scenario runs a branch, the branch is probably not necessary.

### 2.5 Ask what to delete (review)

The `review-simplicity` agent asks five questions:

1. Does each new file, type, option and dependency trace to a scenario?
2. Can fewer parts or code already in the repository do the job?
3. Does the diff copy code that exists elsewhere?
4. Does the diff stay inside the non-goals? Does it give a reason for its size over the appetite?
5. Which part can go with no scenario test failure?

Each finding names one deletion or one simpler form. General advice is not a finding ([review standard §6.2](../REVIEW-STANDARD.md#62-acceptance-tests)).

### 2.6 Clean up on a schedule (audits)

- The weekly simplicity audit opens one Fix lane issue for each dead export, unused dependency, unreached branch or copied block.
- The monthly factory health report compares spec size with code size, and the time in each gate. If a gate costs time and rarely finds a fault, the project lead removes it or makes it smaller.

## 3. Guardrail matrix

| Area | Guardrail | Enforced by |
|---|---|---|
| Scope | Lanes, appetite, non-goals, file lists for each task | Templates, a hook, a CI report |
| Tests | Trace matrix, red-first, scenario tests that only the test author changes, no skipped tests | CI ([overview §5](README.md#5-proof-by-tests)) |
| Simplicity | Complexity ledger, ratchets, `review-simplicity` | CI and the review panel |
| Architecture | CALM patterns and controls; package graph against CALM | `calm validate`, [CALM conformance](code-intelligence.md#3-calm-conformance) |
| Drift | Spec against code (trace matrix); CALM against code (weekly) | CI and the drift audit |
| Agent permissions | Each agent gets only the tools of its job. Reviewers have read access only. No release secrets in agent sessions. | `.claude/settings.json`, `opencode.json`, workflow permissions |
| Untrusted input | Issue and pull request text and fetched pages are data, not instructions. Review agents hold read-only tokens. | Workflow permissions, agent briefs |
| Names | The lexicon, the verb lexicon, case rules and one case for format keys ([names](names.md#7-checks)) | `factory:names`, oxlint, revive, ruff (SL-50), `review-docs`. The name hook does not run in Antigravity (U42). |
| Supply chain | The dependency checklist of [engineering §4](../architecture/engineering.md#4-dependencies) and a ledger row | Dependency issue, CI |
| Secrets | Push protection; a hook or policy stops the read tool from opening `.env` and key files, in Claude Code and OpenCode. A shell command can still read them. Codex has no read block yet, because its permission profiles are beta. Antigravity has none yet either (U42). | GitHub settings, `.claude/settings.json`, `opencode.json` |
| Product safety | Leak matrix, sink lint, fuzz targets | CI ([engineering §5](../architecture/engineering.md#5-tests)) |
| Cost | A turn limit and a time limit for each agent. Two failed tries at one gate send the task to a person. | Agent settings, workflow limits |
| Merge | Risk classes; nothing on GitHub can make an agent approve or merge | Ruleset, CODEOWNERS ([overview §10](README.md#10-risk-classes-and-merge)) |

Short skills that a person writes cut agent cost more than skills that an agent writes. [One study](https://arxiv.org/pdf/2609.30725) found that repeated searches, near-copy scripts and repeated test runs cost up to 23% of a task. The factory keeps its skills short and writes them by hand.

## 4. Decisions

| Id | Title |
|---|---|
| [ENG-26](../architecture/decision-register.md#09-engineering-platform-eng) | Simplicity guardrails |
| [ENG-21](../architecture/decision-register.md#09-engineering-platform-eng) | Risk classes set who approves a merge |

## 5. Read next

- [Factory overview](README.md#3-steps-and-gates): the steps and their gates.
- [Code intelligence](code-intelligence.md#4-security-additions): the security tools that the factory adds.
