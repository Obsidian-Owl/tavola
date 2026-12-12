# Archive index

**Status:** archive. Evidence, not design. **Read next:** [the documentation index](../README.md), [the architecture overview](../architecture/README.md).

The archive holds the research, the analyses and the review that led to the current design. It is evidence, not design. Newer files replace parts of its text. Never answer from it or cite it as a rule. The current design is in `docs/architecture/` and `docs/spec/`. Search the archive on purpose with `rg --no-ignore PATTERN docs/archive`.

| File | What it was | Date | Replaced by |
|---|---|---|---|
| [research/notes/01-markdown-extension-syntax.md](research/notes/01-markdown-extension-syntax.md) | Research: syntax for named rich blocks | 10 Dec 2026 | [format](../architecture/format.md) |
| [research/notes/02-charts-tables-diagrams.md](research/notes/02-charts-tables-diagrams.md) | Research: charts, data tables and diagrams as text | 10 Dec 2026 | [components](../architecture/components.md) |
| [research/notes/03-doc-deck-views-theming-export.md](research/notes/03-doc-deck-views-theming-export.md) | Research: doc and deck views, themes, export | 10 Dec 2026 | [views-and-deck](../architecture/views-and-deck.md), [themes-and-pdf](../architecture/themes-and-pdf.md) |
| [research/notes/04-security-sandboxing-provenance.md](research/notes/04-security-sandboxing-provenance.md) | Research: threats, sandboxes, consent, provenance | 10 Dec 2026 | [security](../architecture/security.md) |
| [research/notes/05-agent-authoring-retrieval.md](research/notes/05-agent-authoring-retrieval.md) | Research: agent authoring and retrieval | 10 Dec 2026 | [validator](../architecture/validator.md), [search-and-citations](../architecture/search-and-citations.md) |
| [research/notes/06-packaging-versioning-governance.md](research/notes/06-packaging-versioning-governance.md) | Research: packaging, versions, governance | 10 Dec 2026 | [packaging](../architecture/packaging.md), [implementation](../architecture/implementation.md) |
| [research/notes/07-declarative-safe-content-precedents.md](research/notes/07-declarative-safe-content-precedents.md) | Research: catalogues of safe components | 10 Dec 2026 | [components](../architecture/components.md), [security](../architecture/security.md) |
| [research/report.md](research/report.md) | Research report: prior art for each v1 feature | 10 Dec 2026 | [architecture overview](../architecture/README.md) |
| [analysis/00-brief.md](analysis/00-brief.md) | Brief for the analysis workstreams | 11 Dec 2026 | [STANDARD](../STANDARD.md) |
| [analysis/01-syntax-and-document-model.md](analysis/01-syntax-and-document-model.md) | Analysis WS1, decisions SYN | 11 Dec 2026 | [format](../architecture/format.md), [grammar](../spec/tavola-grammar.md) |
| [analysis/02-components.md](analysis/02-components.md) | Analysis WS2, decisions CMP | 11 Dec 2026 | [components](../architecture/components.md) |
| [analysis/03-views-theming-export.md](analysis/03-views-theming-export.md) | Analysis WS3, decisions VIE | 11 Dec 2026 | [views-and-deck](../architecture/views-and-deck.md), [themes-and-pdf](../architecture/themes-and-pdf.md) |
| [analysis/04-security-and-trust.md](analysis/04-security-and-trust.md) | Analysis WS4, decisions SEC | 11 Dec 2026 | [security](../architecture/security.md), [data-policy](../architecture/data-policy.md) |
| [analysis/05-agent-authoring-validation-retrieval.md](analysis/05-agent-authoring-validation-retrieval.md) | Analysis WS5, decisions AGT | 11 Dec 2026 | [validator](../architecture/validator.md), [search-and-citations](../architecture/search-and-citations.md), [rule registry](../spec/rules.md) |
| [analysis/06-packaging-governance-implementation.md](analysis/06-packaging-governance-implementation.md) | Analysis WS6, decisions PKG | 11 Dec 2026 | [packaging](../architecture/packaging.md), [implementation](../architecture/implementation.md) |
| [analysis/07-powerpoint-export-review.md](analysis/07-powerpoint-export-review.md) | Record that removed PowerPoint export, decisions PPT | 11 Dec 2026 | [decision register](../architecture/decision-register.md) |
| [analysis/08-browser-rendering-architecture.md](analysis/08-browser-rendering-architecture.md) | Analysis WS8, decisions BRW | 11 Dec 2026 | [browser](../architecture/browser.md), [renderer interface](../spec/renderer-api.md) |
| [analysis/09-engineering-platform.md](analysis/09-engineering-platform.md) | Analysis WS9, decisions ENG | 12 Dec 2026 | [engineering](../architecture/engineering.md), [pins](../architecture/pins.md), [roadmap](../architecture/roadmap.md) |
| [review.md](review.md) | Independent review, REV-01 to REV-17, and its resolution log | 11 Dec 2026 | [decision register](../architecture/decision-register.md), [conflict log](../architecture/conflict-log.md) |

The [decision register](../architecture/decision-register.md) gives the final status of each decision id in these files. The [glossary](../glossary.md) lists the current id families.

## Ids used in the archive

Records (L3) cite some of these ids as history. Current topic files and spec files do not.

| Id | Meaning | Where |
|---|---|---|
| REV-01 to REV-17 | Findings of the independent review | [review.md](review.md) |
| RQ1 to RQ6 | The review's questions to the project owner. The register maps each one to its answer. | [review.md](review.md) |
| WS1 to WS9 | Workstreams that wrote analyses 01 to 06, 08 and 09 | The analyses |
| BRW-T1 to BRW-T8 | The WS8 browser tests | [analysis 08](analysis/08-browser-rendering-architecture.md) |
| PPT-A01 to PPT-A12 | Audit items of the PowerPoint decision record | [analysis 07](analysis/07-powerpoint-export-review.md) |
| SYN E1, CMP E1, VIE X1, AGT X1, SEC-E2, E-PKG-1, E-BRW-1 and similar | Experiment ids inside the analyses. The current experiments name them as sources. | The analyses |

## Retired id families

- M1, M2, M3 for browser modes → embedded mode, standalone mode, pre-rendered mode
- C1 to C6 (criteria) → the criterion name, such as "safety"
- B1 to B8 (WS8 browser criteria) → the criterion name, such as "bundle size"
- P1 to P8 (WS8 tests) → BRW-T1 to BRW-T8
- R1 to R5 (SYN-12 rules) → SYN-R1 to SYN-R5
- R1 to R7 (risks) → RK1 to RK7
- L1 to L18 (leak channels) → LC1 to LC18
- A1, A2, N1, N2, H1, H2 → BRW-A1 to BRW-H2
- U1 to U6 in the archived review → RQ1 to RQ6
- Q1 to Q5 → U6, U7, U10, U8, U9, in that order
- `C-01` → `C01`
- `EX:n`, `REQ:n`, `README:n` → line references in the archived review, at commit `90a9630`
