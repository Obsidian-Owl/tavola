# Factory code intelligence and security

> **Summary**
> - **What:** the factory graph for impact analysis, the check of code against CALM, the `mise` factory tasks and the security tools that the factory adds.
> - **Who:** agents that change code, reviewers, and maintainers of CI.
> - **Decision:** build one graph from SCIP, CALM and SARIF with our own scripts. Agents and CI run the same tasks. No third-party graph tool is a gate.

**Status:** current. **Read next:** [factory overview](README.md#6-architecture-as-code), [engineering §9](../architecture/engineering.md#9-provenance-and-supply-chain).

## 1. Tool choice

Code graph tools for agents changed fast in 2025 and 2026, and none is a standard yet. The factory builds on open formats and mature tools, so it can swap an agent tool later with no change to CI (U18).

| Option | What it is | State in December 2026 | Use |
|---|---|---|---|
| SCIP indexers | An open index format: the definition and each use of each symbol | Mature; Sourcegraph and GitLab use it | Base of the factory graph |
| Package graph tools | dependency-cruiser, `go list`, import-linter | Mature | CALM conformance in CI |
| CodeQL | A database of the code that queries can search, with data flow | Mature; already in [engineering §7](../architecture/engineering.md#7-ci-on-github-actions) | Security gate and deep queries |
| Serena | An MCP server that gives agents language-server tools: find a symbol, find its references | Active; MIT licence | Agent navigation. It has no stored graph. |
| CodeGraphContext | An MCP server with a graph database and impact queries | Young; MIT licence | One trial in phase 2, against the questions of §2 |
| GitNexus | An MCP server with impact and change tools | Young; reported as a non-commercial licence | None |

## 2. The factory graph

```mermaid
flowchart TB
  accTitle: Sources and uses of the factory graph
  accDescr: The SCIP index, the package graph, the CALM model, git history and test coverage feed one graph file. Agents query it on a laptop. CI uses it for gates, the impact report and metrics.
  CODE["Source code"] --> IDX["SCIP index and package graph"]
  IDX --> G[("Factory graph JSON")]
  CALM["CALM model: each node names its folders"] --> G
  GIT["Git history: files that change together"] --> G
  COV["Coverage of each scenario test"] --> G
  G --> LOCAL["Agents: mise run factory:impact"]
  G --> CI["CI: conformance, ratchets, impact report, metrics"]
```

A script that the project owns rebuilds the graph for each commit. The graph links symbol, file, CALM node and scenario.

| Question | Who asks | Example answer |
|---|---|---|
| What can this change break? | An agent before an edit; the pull request | "`renderChart` has 3 callers in the CALM node `view`. Scenarios S-004 and S-011 cover it." |
| Which tests must run? | CI, an agent | The browser and conformance tests of the affected scenarios |
| Does the code match the architecture? | CI | "`view` imports `index`. No CALM relationship declares this." |
| What is not in use? | CI ratchet, weekly audit | Dead exports, unused dependencies, code that no scenario runs |
| Which names use this term? | An agent before a new export; `review-docs` | "`validateDocument` and `DocumentDiagnostic` use `document`. No symbol uses `doc`." |
| What changes with this file? | An agent, a reviewer | Files that changed with it in 60% or more of past commits |

Call graphs miss files that change together. Git history adds that link.

### 2.1 Tasks

Each task is a `mise` task ([engineering §3](../architecture/engineering.md#3-languages-and-tools)), so a laptop and CI give the same result.

| Task | On a laptop or in an agent session | In CI |
|---|---|---|
| `mise run factory:impact TARGET` | Before an edit. The plan records the result. | The impact report in each pull request, with a diagram of the affected CALM nodes |
| `mise run factory:check` | Changed files only | All files. A job of `ci-ok`. |
| `mise run factory:security` | Sink lint and Tavola queries on changed files | The full set of §4 |
| `mise run factory:metrics` | None | Saves the metrics of each `main` commit |
| `mise run factory:names [TERM]` | With a term: lists each symbol that uses it. With no term: the name checks on changed files. | The name checks of [names §7](names.md#7-checks) on all files. A job of `ci-ok` from SL-50. |

The metrics file holds dependency count, dead code, duplication, complexity, CALM conformance, scenario coverage, test time and open security findings. The ratchets of [guardrails §2.4](guardrails.md#24-measure-and-ratchet-ci) compare with it. The factory health report draws its trends.

## 3. CALM conformance

Each CALM node names the folders that hold its code, such as `packages/view/**`. The check then compares two graphs:

1. The package graph from the code: which package imports which.
2. The relationships in the CALM model.

| Result | Severity |
|---|---|
| A code dependency with no CALM relationship | Blocking |
| A folder that no CALM node names | Blocking |
| A CALM relationship with no code dependency | Warning, for the drift audit |
| A control that the code breaks, such as an I/O import in `@tavola/core` | Blocking |

The lint rules of `@tavola/core` already ban I/O imports. The CALM check proves the same rule at the package level, and covers each future control.

No CALM tool maps nodes to code today. A FINOS community talk in 2026 proposed the same folder map. The factory writes its own small script.

## 4. Security additions

[Engineering §9](../architecture/engineering.md#9-provenance-and-supply-chain) and [engineering §7](../architecture/engineering.md#7-ci-on-github-actions) hold the security tools. The factory adds three items only (ENG-28).

| Addition | What it does | Where |
|---|---|---|
| Tavola CodeQL queries | Prove by data flow that file content reaches no HTML sink, `srcdoc` or URL with no sanitiser on the path | `security.yml`, with the CodeQL jobs |
| Threat model in CALM | STRIDE threats on each trust zone and flow; each threat links a control | `calm/`, checked when CALM changes |
| `review-security` agent | Reads the SARIF results and the diff, and checks the diff against the SEC decisions | Review panel |

Each Tavola safety rule then has three forms:

- a sink lint rule for fast local feedback;
- a CodeQL query for data flow in CI;
- a browser test in the leak matrix that proves the behaviour.

The factory adds no Semgrep and no gitleaks. Sink lint and CodeQL cover the code rules. Push protection blocks secrets on the server.

## 5. Decisions

| Id | Title |
|---|---|
| [ENG-27](../architecture/decision-register.md#09-engineering-platform-eng) | Factory graph on open formats |
| [ENG-24](../architecture/decision-register.md#09-engineering-platform-eng) | CALM model of the architecture in CI |
| [ENG-28](../architecture/decision-register.md#09-engineering-platform-eng) | Tavola security queries and threat model |

## 6. Read next

- [Factory overview](README.md#12-phases): the phase of each part.
- [Guardrails](guardrails.md#3-guardrail-matrix): the guardrail matrix.
- Sources: [code graph tools compared](https://repowise.dev/blog/comparisons/best-code-graph-mcp-servers), [SCIP](https://sourcegraph.com/blog/announcing-scip), [CALM](https://calm.finos.org/introduction/what-is-calm), [CALM talk at OSFF London 2026](https://hosted-files.sched.co/osfflondon2026/69/osff-london-calm%20%20-%20%20Repaired.pdf).
