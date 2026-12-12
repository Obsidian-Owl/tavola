# Code intelligence and security analysis

Dec 12, 2026 · Status: **for review** · Extends [proposal.md](proposal.md) and [guardrails.md](guardrails.md)

## In one minute

- **The code-graph tools for agents are useful but not yet stable.** Many new ones appeared in 2025–26, with frequent releases and mixed licences, and none is a clear standard. We should **not** make any of them a CI gate.
- **The stable base is open formats and mature tools:**
  - **SCIP**, an open code-index format;
  - each language's own dependency and dead-code tools;
  - **CodeQL**, which is itself a queryable code graph and is free for public repos like ours.
- **We tie code to CALM ourselves, with a small script.** Each CALM node lists the folders that implement it. A script builds the real dependency graph from the code, then checks that every dependency between nodes is declared in CALM. Nothing ready-made does this today.
- **Agents and CI share the same commands.** `factory impact`, `factory check` and `factory security` run the same way on a laptop, in an agent session and in CI. CI is stricter (it blocks) and stores the numbers for trend charts.
- **Security analysis becomes an explicit layered stack.** It covers code, dependencies, secrets, the GitHub Actions workflows, build provenance, and browser-level safety tests for Tavola's "nothing can run" promise.

## 1. Code intelligence: what is stable today

| Option | What it is | Stability | Licence | Fit |
| --- | --- | --- | --- | --- |
| **SCIP** indexers | Open format for "where is this defined and used", with indexers for TS, Go, Python, Rust | Mature; used by Sourcegraph and GitLab | Apache-2.0 | **Base layer.** One index serves agents and CI |
| **Language-native graph tools** (dependency-cruiser, knip; `go list`, deadcode; import-linter, vulture) | Module dependency graphs, dead code, layer rules | Mature, widely used | MIT / BSD | **CI gates.** Precise and fast |
| **CodeQL** | Builds a database of the code (data flow, calls) that you query | Mature; GitHub-native | Free for public repos | **Security gate and deep queries** |
| **Serena** (MCP) | Language-server tools for agents: find symbol, find references, safe edits | Established, active | MIT | **Agent navigation.** No stored graph, so no impact scores |
| **CodeGraphContext** (MCP) | Graph database built from tree-sitter and optional SCIP; impact queries | Young, changing fast | MIT | **Trial only** for agent impact questions |
| **GitNexus** (MCP) | Precomputed graph with impact, trace and detect-changes tools | Popular, young | Reported as PolyForm Noncommercial | **Avoid** unless the licence is confirmed to fit |
| Small SCIP impact tools (Ariadne, CodeMCP/CKB, scip-cli) | Blast radius, affected tests, PR risk | Small projects | Mixed | Ideas to borrow, not dependencies |

**Why not a GraphRAG tool as the backbone?** Most tools in this space are under a year old. Several reviews note that call graphs miss what changes together, and that results are only as good as how fresh the index is. If we build on open formats (SCIP, CALM JSON, SARIF), we can swap the agent-facing tool later without changing CI.

## 2. Proposed design: one graph, two uses

```mermaid
flowchart TB
    subgraph Sources
      CODE[Source code]
      CALM[CALM model<br/>nodes list their folders]
      GIT[Git history<br/>files that change together]
      TESTS[E2E and integration<br/>coverage per scenario]
    end
    CODE --> IDX[SCIP index +<br/>module dependency graph]
    IDX --> G[(Factory graph<br/>JSON, rebuilt per commit)]
    CALM --> G
    GIT --> G
    TESTS --> G
    G --> LOCAL["Agents (local)<br/>factory impact &lt;symbol|file&gt;<br/>+ Serena for navigation"]
    G --> CI["CI (strict)<br/>conformance, dead code,<br/>impact report in PR, trend metrics"]
```

**The factory graph** is a small JSON file. A script we own rebuilds it from the sources above. It links four levels: **symbol → file → CALM node → scenario**.

**What it answers**

| Question | Used by | Example output |
| --- | --- | --- |
| What could this change break? | Agent before editing; PR report | "Touches `renderChart` → used by 3 modules in CALM node `viewer` → covered by scenarios S-004, S-011" |
| Which tests must run? | CI (fast lane), agent | The list of E2E and integration tests linked to affected scenarios |
| Does the code match the architecture? | CI gate | "`viewer` imports `search-index`: no CALM relationship declares this" |
| What is unused? | CI ratchet, weekly audit | Dead exports, unused dependencies, code no scenario reaches |
| What else usually changes with this file? | Agent, reviewer | Files that changed together in ≥ 60% of past commits |

**Local and CI use the same commands**

| Command | Local (agent or person) | CI |
| --- | --- | --- |
| `factory impact <target>` | Run before an edit; result goes into the plan | Impact summary posted in the PR, with a diagram of affected CALM nodes |
| `factory check` | Fast, changed files only | Whole repo; blocks on: conformance failures, new dead code, worse duplication or complexity |
| `factory security` | Semgrep and secret scan on changed files | Full stack (section 3) |
| `factory metrics` | — | Saves the numbers per `main` commit for trend charts and benchmarks |

**Benchmarking.** On every merge to `main`, CI stores a metrics file: dependency count, dead code, duplication, complexity, CALM conformance, scenario coverage, test time and security findings. The ratchets compare against it, and the monthly factory health report charts it.

## 3. Security analysis stack

| Layer | Tool | Local | CI | Blocks merge? |
| --- | --- | --- | --- | --- |
| **Code (SAST): deep** | CodeQL, plus our own queries for Tavola (for example, untrusted document text reaching `innerHTML`, `eval` or a URL without passing the sanitiser) | — | Every PR + weekly | Yes, on high and critical |
| **Code (SAST): fast** | Semgrep Community Edition with our own rules | Pre-commit hook and agent | Every PR | Yes, on our own rules |
| **Secrets** | gitleaks; GitHub secret scanning with push protection | Pre-commit | Every push | Yes |
| **Dependencies** | OSV-Scanner, GitHub dependency review, Renovate or Dependabot | On install | Every PR | Yes on known vulnerabilities; new dependencies need a complexity-ledger entry |
| **Licences** | Licence allow-list check | — | Every PR | Yes |
| **CI workflows** | zizmor (GitHub Actions security); actions pinned to commit hashes; least-privilege tokens | — | Every PR | Yes |
| **Repo hygiene** | OpenSSF Scorecard | — | Weekly | No; trend only |
| **Build and release** | SBOM (Syft), signed build provenance (npm provenance / SLSA attestations) | — | Release | Yes |
| **Fuzzing** | fast-check or Jazzer.js (TS), native fuzzing (Go), Atheris (Python); ClusterFuzzLite in CI | Short runs | Short per PR, long weekly | Yes on a crash |
| **Browser safety (DAST-like)** | Playwright hostile-input corpus: no script runs, no network leaves, no dialog opens. Strict CSP and Trusted Types in the viewer, tested. | Yes | Every PR | Yes |
| **Threat model** | STRIDE threats recorded against CALM nodes and flows; controls in CALM | — | Checked when CALM changes | Via review |
| **Agent security** | Read-only review agents; untrusted PR text treated as data; no secrets in agent sessions | — | Workflow config | Yes |

Findings are saved in **SARIF**, a standard format, so they all appear in GitHub's Security tab. The `review-security` agent reads them, so it reviews what the tools found instead of guessing.

**Tavola-specific rules** are the most valuable part, because the product's main promise is safety. They are written once and run in three places:

- **Semgrep rules** give fast local feedback.
- **CodeQL queries** do deep data-flow checks in CI.
- **Playwright tests** prove the behaviour in a real browser.

## 4. What depends on the language decision

- SCIP indexer and native graph tools (see the table in guardrails.md §4).
- CodeQL and Semgrep language packs. Both cover TS, Go and Python.
- Fuzzing tool.
- Serena language servers. It supports all three.

## 5. Changes to the proposal

- **Phase 1:**
  - SCIP index;
  - native graph tools;
  - CALM-to-folder mapping and the conformance check;
  - the `factory check` and `factory security` commands;
  - CodeQL, Semgrep, gitleaks, OSV-Scanner, dependency review, zizmor;
  - the browser safety corpus.
- **Phase 2:**
  - `factory impact` with the PR impact report;
  - affected-test selection;
  - Serena for agents;
  - a time-boxed trial of CodeGraphContext against the same questions.
- **Phase 3:**
  - files-that-change-together analysis;
  - metrics history and benchmarks;
  - Scorecard;
  - long fuzz runs;
  - SBOM and provenance on release.

## Sources

- Code graph tools for agents: [repowise comparison](https://repowise.dev/blog/comparisons/best-code-graph-mcp-servers), [trace-mcp comparison](https://trace-mcp.com/comparisons.html), [Sverklo comparison](https://sverklo.com/blog/practical-guide-mcp-code-intelligence/), [GitNexus review](https://andrew.ooo/posts/gitnexus-review-code-knowledge-graph-mcp-agents/)
- SCIP: [announcement](https://sourcegraph.com/blog/announcing-scip), [GitLab code intelligence](https://docs.gitlab.com/user/project/code_intelligence/), [Ariadne](https://github.com/simonrueba/ariadne), [CodeMCP impact analysis](https://gh.r-mj.com/SimplyLiz/CodeMCP/wiki/Impact-Analysis)
- CALM and code: [What is CALM](https://calm.finos.org/introduction/what-is-calm), [OSFF London 2026 CALM talk](https://hosted-files.sched.co/osfflondon2026/69/osff-london-calm%20%20-%20%20Repaired.pdf)
