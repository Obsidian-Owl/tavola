# Guardrails: keeping agents simple, in scope and safe

Dec 11, 2026 · Status: **for review** · Extends [proposal.md](proposal.md)

## In one minute

- **The risk is real.** AI-heavy codebases show more copy-paste and less refactoring (GitClear 2026: duplicated blocks up 81% since 2023; moved code, a sign of refactoring, down from 21% to 3.8% of changed lines). Agents also add layers "for later" that nobody asked for.
- **The process can over-engineer too.** Reviews of Spec Kit and similar tools found they produce more Markdown than people want to read. If reading the spec takes longer than reading the code would, the process is working against us.
- **Our answer has four parts:**
  1. Size the work before writing anything.
  2. Make every addition trace back to a scenario.
  3. Measure complexity in CI and never let it get worse.
  4. Give one reviewer the job of asking "what can we delete?"
- **Rules that matter must be enforced in CI.** Instructions and hooks give fast feedback, but agents can ignore instructions, and hooks can be skipped in some modes.

## 1. Where guardrails sit

```mermaid
flowchart LR
    A["Instructions<br/>CLAUDE.md, constitution, skills<br/><i>advisory</i>"] --> B["Hooks<br/>block edits, run checks locally<br/><i>fast, can be bypassed</i>"]
    B --> C["CI required checks<br/><i>authoritative</i>"]
    C --> D["Branch protection +<br/>human approval<br/><i>final say</i>"]
```

| Layer | Good for | Not enough on its own because |
| --- | --- | --- |
| Instructions | Telling agents *how* we work | Agents sometimes ignore them |
| Hooks | Stopping a bad edit as it happens | Some modes and subagent calls can skip them |
| CI checks | Proving rules were followed | Feedback arrives later |
| Human approval | Judgement on risk and design | Slow, so we save it for medium and high risk |

**Rule:** every guardrail that protects quality or safety has a CI check. A hook may duplicate it for speed.

## 2. Guardrails against over-engineering

### 2.1 Size the work first (scope step)

- **Three lanes, so small work stays small.** The factory itself must not be over-engineered.

| Lane | When | What is required |
| --- | --- | --- |
| **Fix** | Bug or small change, no new behaviour | Issue + failing test + fix. No spec. |
| **Small** | New behaviour, 1–3 scenarios, no architecture change | Short spec (one page) + tests + code |
| **Feature** | Several scenarios or any architecture change | Full Spec Kit flow, CALM update, ADR |

- **An appetite, not just an estimate.** The `scout` brief states the most we are willing to spend: a lane plus a rough size (for example "Small, about 300 changed lines"). Going over it means stopping and asking, not pushing on.
- **Non-goals are required.** Every brief and spec lists what we are *not* doing. Reviewers use this list to reject extras.
- **Spec length budget.** A Small spec is one page, a Feature spec at most three. The summary box, diagram and scenario table carry most of the meaning.

### 2.2 Every addition must be traced (plan step)

Spec Kit's method describes a **Simplicity gate** (few projects, no future-proofing) and an **Anti-abstraction gate** (use the framework directly, one model per concept). We write both into our constitution and add a **complexity ledger** to `plan.md`:

| Added | Why (scenario ID) | Simpler option considered |
| --- | --- | --- |
| New dependency | `S-003` needs Mermaid parsing | Write our own parser: no, too large |
| New interface | — | **Rejected:** only one implementation exists |

Anything without a scenario ID is removed unless a person approves it. The following always need a ledger entry:

- a new dependency, package or service;
- an interface or abstract class;
- a config option or feature flag;
- a plugin point, generic helper or new layer.

### 2.3 Stay inside the task (implement step)

- Each task in `tasks.md` lists the files it expects to touch. A hook warns when the agent edits a file outside that list, and CI reports those files in the PR.
- **Diff budget per lane.** The PR shows changed lines against the appetite. Going over it needs a one-line reason in the PR, and reviewers check it.
- **No speculative code.** No "for later" options, unused parameters, commented-out code or empty extension points.

### 2.4 Measure it and never let it get worse (CI)

These checks use a **ratchet**: a PR may not make a number worse than it is on `main`. That avoids an arbitrary target on day one.

| Check | What it catches | TypeScript tool (if chosen) |
| --- | --- | --- |
| Dead code and unused exports | Code nobody calls | knip |
| Duplication | Copy-paste instead of reuse | jscpd |
| Complexity per function | Functions that are too hard to follow | ESLint complexity rules |
| Dependency rules | Layers calling the wrong way; new dependencies | dependency-cruiser (matches CALM) |
| Single-implementation interfaces | Abstraction with nothing to abstract | Custom script |
| **Code no test reaches** | Code that no E2E or integration test runs is probably not needed | Coverage from the Playwright and integration runs only |

The last check ties simplicity to the test strategy. If no scenario needs a branch of code, it should probably not exist.

### 2.5 One reviewer asks "what can we delete?"

We add `review-simplicity` to the review panel. Its checklist:

1. Is every new file, type, option and dependency traced to a scenario?
2. Could this be done with fewer moving parts or existing code?
3. Is anything duplicated that already exists in the codebase?
4. Does the diff stay inside the brief's non-goals and appetite?
5. What can be deleted from this PR without failing a scenario test?

It must **name a specific deletion or simplification** for each finding, not give general advice. Like the other reviewers, its findings are checked by a second pass before they are posted.

### 2.6 Regular clean-up (audits)

- **Weekly deletion pass:** the auditor lists dead code, unused dependencies, unreached code and duplicated blocks, and opens one small "Fix lane" issue per item.
- **Trend chart** in `docs/tech-debt.md`: duplication, dead code, complexity and dependency count over time.
- **Process check (monthly):** spec length against code size, and time spent in each gate. If a gate adds time and rarely catches anything, we remove or shrink it.

## 3. Broader guardrails

| Area | Guardrail | Enforced by |
| --- | --- | --- |
| **Scope** | Lanes, appetite, non-goals, task file lists | Template + hook + CI report |
| **Testing** | Scenario trace matrix, red-first, protected tests, no skip | CI (see proposal §3) |
| **Simplicity** | Ledger, ratchets, simplicity reviewer | CI + review panel |
| **Architecture** | CALM patterns and controls; dependency rules match CALM | `calm validate --strict` + dependency checks |
| **Drift** | Spec vs code (trace matrix); CALM vs code (weekly discovery) | CI + audit |
| **Security: agent permissions** | Each agent gets only the tools it needs. Reviewers are read-only. No production credentials in agent sessions. Network allow-list. | `.claude/settings.json`, environment config |
| **Security: untrusted input** | PR text, issues, comments and fetched pages are data, not instructions. Review agents run with read-only tokens, so a malicious comment cannot make them push. | Workflow permissions + agent prompts |
| **Security: supply chain** | New dependencies need a ledger entry; dependency review, licence check, lockfile only, pinned GitHub Actions | CI |
| **Security: secrets** | Secret scanning; hook blocks reading `.env` and key files | CI + hook |
| **Product safety** | Hostile-input corpus and fuzzing (nothing in a Tavola file can run) | CI |
| **Cost and runaway** | Turn and time limits per agent; limit retries on a red gate before handing to a person. Research found up to about a fifth of agent cost goes on repeated searches, near-duplicate scripts and re-running tests. Short, hand-written skills cut that cost more than agent-written ones. | Agent config + workflow limits |
| **Human control** | Merge policy by risk; nothing on GitHub can tell an agent to approve or merge | Branch protection, CODEOWNERS |

## 4. What waits on the language and repo decision

Everything above is the same whatever the language. These choices depend on it:

| Decision | TypeScript | Go | Python |
| --- | --- | --- | --- |
| Dead code | knip | `deadcode`, staticcheck | vulture |
| Duplication | jscpd | jscpd / dupl | jscpd / pylint |
| Complexity | ESLint | gocyclo / gocognit | ruff (C901) |
| Layer rules | dependency-cruiser | go-arch-lint | import-linter |
| Integration tests | Vitest + real services | `go test` + testcontainers | pytest + testcontainers |

E2E stays on Playwright in every option, because the viewer runs in a browser.

**Repo type** (one monorepo or several repos) changes:

- whether the CALM model is one file or one per repo, linked together;
- whether the diff budget and ratchets apply per package or across the whole repo;
- how the merge queue and release checks are set up.

## 5. Changes to the proposal

- Add `review-simplicity` to the review panel (phase 1).
- Add lanes, appetite, non-goals and the complexity ledger to the `tavola-preset` templates (phase 1).
- Add ratchet checks and the "code no test reaches" report to CI (phase 1, after the language is chosen).
- Add the weekly deletion pass and the monthly process check to the audits (phase 3).

## Sources

- [GitClear via The New Stack: duplication up, refactoring down (2026)](https://thenewstack.io/ai-coding-duplication-rose/), [LeadDev on maintainability in the AI era](https://leaddev.com/ai/code-maintainability-plummets-in-the-ai-coding-era)
- [Böckeler: Understanding spec-driven development: Kiro, spec-kit and Tessl](https://www.martinfowler.com/articles/exploring-gen-ai/sdd-3-tools.html)
- [Hu et al.: Analyzing and mitigating cost-inefficient behaviours in coding agents](https://arxiv.org/pdf/2609.30725)
- [boring-engineering: a YAGNI/KISS decision skill for agents](https://github.com/alvindemesadev/boring-engineering)
- [What Claude Code hooks can and cannot enforce](https://dev.to/boucle2026/what-claude-code-hooks-can-and-cannot-enforce-148o), [Anthropic: the AI-native SDLC playbook](https://claude.com/blog/the-ai-native-sdlc-playbook)
