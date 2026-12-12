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
| [analysis/08-browser-rendering-architecture.md](analysis/08-browser-rendering-architecture.md) | Analysis WS8, decisions BRW | 11 Dec 2026 | [browser](../architecture/browser.md) |
| [analysis/09-engineering-platform.md](analysis/09-engineering-platform.md) | Analysis WS9, decisions ENG | 12 Dec 2026 | [engineering](../architecture/engineering.md), [pins](../architecture/pins.md), [roadmap](../architecture/roadmap.md) |
| [review.md](review.md) | Independent review, REV-01 to REV-17, and its resolution log | 11 Dec 2026 | [decision register](../architecture/decision-register.md), [conflict log](../architecture/conflict-log.md) |

The [decision register](../architecture/decision-register.md) gives the final status of each decision id in these files. The [glossary](../glossary.md) maps retired ids to current ids.
