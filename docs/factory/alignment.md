# Factory and architecture alignment

> **Summary**
> - **What:** how the factory proposal fits the architecture on PR #1 (`claude/file-format-architecture-7a9uo0`).
> - **Who:** the project lead, and the agents that build phase 1.
> - **Decision / result:** the architecture is the base. The factory adopts its layout, tools, test layers, CI and doc standard. The factory adds only what the architecture lacks. One architecture rule changes: low-risk pull requests can merge without a person.

**Status:** draft, until PR #1 merges. **Read next:** [proposal](proposal.md), [guardrails](guardrails.md), [code intelligence and security](code-intelligence-and-security.md).

## 1. What the architecture already decides

| Topic | Architecture decision | Home on PR #1 |
| --- | --- | --- |
| Languages | One TypeScript core, `@tavola/core`. Go and Python wrap one native `tavola` binary. | PKG-18, ENG-01 |
| Repository | One repository: `packages/` (pnpm workspace), `go/`, `python/`, with one owner role per top-level folder | ENG-09, `engineering.md` §2 |
| Tasks | One `mise.toml` defines every tool and task. `mise run ci` on a laptop gives the CI result. | ENG-08 |
| Tests | Eight test layers, a conformance suite with five adapters, Playwright in three browser engines, 12 fuzz targets | ENG-10 to ENG-13 |
| CI | Seven workflows; required checks `ci-ok`, CodeQL and `dependency-review`; merge queue | ENG-14, C45 |
| Supply chain | Dependency admission checklist, Renovate, exact pins, SBOM, provenance, signed releases | ENG-05, ENG-17, ENG-18 |
| Docs | `docs/STANDARD.md`: ISO 24495-1 and ASD-STE100, layers L0 to L4, `tools/doccheck` | STANDARD |

## 2. Factory item by item

| Factory item | Action | Detail |
| --- | --- | --- |
| Language and repo choice | **Adopt** | TypeScript monorepo with Go and Python wrappers. The tool columns in [guardrails §4](guardrails.md) reduce to the rows in §3 below. |
| `factory` commands | **Adapt** | Become `mise` tasks: `mise run factory:check`, `factory:impact`, `factory:security`, `factory:metrics`. No separate CLI. |
| E2E tests | **Adopt** | E2E means layers 5 and 6: Playwright, the leak matrix and visual tests in `conformance/browser/`. |
| Integration tests | **Adopt** | Integration means layer 3: the conformance suite, run through the Node, binary, Go and Python adapters. |
| Unit tests | **Adopt** | Layer 1 keeps its coverage targets in `pins.md` §12.1. A scenario never counts as proven by unit tests alone. |
| Scenario trace matrix | **Extend** | `traceability.md` maps requirements to decisions and experiments. The factory adds: feature scenario → rule id → conformance case or browser test. |
| Red-first and protected tests | **Add** | New jobs under `ci-ok` |
| Spec Kit | **Add** | Feature work lives in `features/NNN-name/`, so `spec/` keeps one meaning: the format specification. |
| CALM model | **Add** | `architecture/` at the root. See §4. |
| Plain-English lint | **Replace** | Use `docs/STANDARD.md` and `tools/doccheck`, not Vale. Extend `doccheck` to `features/` and to pull request bodies. |
| Security stack | **Mostly adopt** | See §5. |
| Review panel and stewards | **Add** | Claude agents, with the OAuth token in the review workflows only. They follow the workflow controls of `engineering.md` §7. |
| Merge policy | **Change ENG-14** | See §6. |
| Factory docs | **Rewrite** | After PR #1 merges, rewrite these factory docs to STANDARD: header block, STE sentences, L2 word budget. |

## 3. Simplicity and code graph tools for this stack

| Check | TypeScript (`packages/`) | Go (`go/`) | Python (`python/`) |
| --- | --- | --- | --- |
| Dead code, unused exports | knip (already in ENG-06) | golangci-lint `unused` | ruff `F401`, vulture |
| Duplication | jscpd | jscpd | jscpd |
| Complexity | oxlint complexity rules, or a small script if oxlint lacks one | golangci-lint `gocognit` | ruff `C901` |
| Layer rules that match CALM | dependency-cruiser | `go list` graph check | import-linter |
| Code index | `scip-typescript` | `scip-go` | `scip-python` |

The wrappers are thin and have zero runtime dependencies (ENG-07). Most of the factory graph value is in `packages/`.

## 4. CALM model from the architecture

| CALM part | Source in the architecture |
| --- | --- |
| Nodes | Each package in `packages/`, the binary, the Go and Python wrappers, the indexer and MCP server |
| Trust zones | Trusted viewer code in the page; the Diagram frame; the Scene frame and Worker; the host page (`browser.md`, `security.md` §1) |
| Relationships | Package imports; standard I/O between the wrappers and the binary; `srcdoc` frames; MCP |
| Flows | Open an untrusted file; agent validates a file; render a deck; index a folder |
| Controls | SEC decisions: no I/O in `@tavola/core`, Trusted Types, frame CSP, sink bans, consent for remote data |
| Metadata | Owner role (from CODEOWNERS), decision ids |

The folder binding from [code intelligence §2](code-intelligence-and-security.md) maps each node to its folder. The lint rules of `@tavola/core` already ban I/O. The CALM conformance check proves the same rule at the package graph level.

## 5. Security stack: adopt, add, drop

| Item | Action | Reason |
| --- | --- | --- |
| CodeQL `security-extended`, dependency review, zizmor, actionlint, OSV-Scanner, govulncheck, pip-audit, Scorecard, harden-runner, secret scanning with push protection, SBOM, provenance | **Adopt** | Already in ENG-14, ENG-15 and ENG-18 |
| Sink lint (`eslint-plugin-no-unsanitized`, banned imports), `gosec`, ruff `S` | **Adopt** | Already in `engineering.md` §3 |
| Fuzzing in the private `tavola-fuzz` repository | **Adopt** | Replaces ClusterFuzzLite from the factory draft |
| Renovate | **Adopt** | Replaces Dependabot pull requests |
| Custom CodeQL queries for Tavola sinks | **Add** | Data-flow proof that file content reaches no sink unsanitised |
| Threat model in CALM | **Add** | STRIDE threats on trust zones and flows |
| `review-security` agent that reads SARIF | **Add** | It reviews tool findings and the diff against the SEC decisions |
| Semgrep | **Drop for now** | Sink lint and CodeQL cover the same ground. Revisit if a rule needs fast local data flow. |
| gitleaks | **Drop** | Push protection blocks secrets on the server |

## 6. Merge policy: change to ENG-14

You chose to let low-risk pull requests merge without a person. GitHub rulesets cannot require an approval for one pull request and not another. The proposal uses code owners to make the rule depend on the paths a pull request changes.

| Setting | Now (ENG-14) | Proposed |
| --- | --- | --- |
| Required approvals | 1 | 0 |
| Code owner review | Required | Required, so a person approves any change to an owned path |
| Approval of the last push by another person | Required | Required where a review is required |
| Owned paths | Every top-level folder | High and medium risk paths only (list below) |
| Merge queue, required checks, no bypass | As now | As now |

| Risk | Paths (proposed) | Merge |
| --- | --- | --- |
| High | `.github/`, `CODEOWNERS`, `mise.toml`, `packages/core`, `packages/view`, `packages/exthost`, `schemas/`, `spec/`, `architecture/` controls, the risk classifier | A person (code owner) |
| Medium | Other `packages/`, `go/`, `python/`, `extensions/`, `conformance/` expected results | A person (code owner) |
| Low | `docs/` (not `spec/`), `examples/`, new tests that change no expected result, `features/` | Auto-merge when every gate passes and the review panel has no blocking finding |

Safety conditions:

- A change to `CODEOWNERS` or the risk classifier is high risk. An agent cannot move a path into the low-risk class without a person.
- Path rules decide the risk, not the agent's own rating. The agent's rating can only raise it.
- A new decision record, ENG-21, and a conflict log row record the change once PR #1 merges.

## 7. Order of work

1. Merge PR #1 (architecture) to `main`.
2. Merge `main` into the factory branch. Rewrite the factory docs to STANDARD and record ENG-21.
3. Start factory phase 1 on that base.

## 8. Read next

- [Proposal](proposal.md): the full factory flow.
- [Guardrails](guardrails.md): over-engineering and the guardrail strategy.
- [Code intelligence and security](code-intelligence-and-security.md): the factory graph and the security layers.
