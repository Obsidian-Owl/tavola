# Tavola documentation index

> **Summary**
> - **What:** one row for each topic file in `docs/`, with the sections that answer common questions.
> - **Who:** a person or agent with one question.
> - **Decision:** find the topic row, then open the linked section. Stop at the first layer that answers. L1, L2 and `spec/` are the design.

**Status:** current. **Read next:** [architecture overview](architecture/README.md), [layers](STANDARD.md#1-who-reads-these-docs-and-how).

## Route by topic

| Topic file | Layer | Questions, with the section that answers |
|---|---|---|
| [Overview](architecture/README.md) | L1 | Key decisions: [§2](architecture/README.md#2-the-15-key-decisions). Why no PowerPoint: [§1](architecture/README.md#1-what-tavola-is). |
| [format](architecture/format.md) | L2 | Write a file: [§4](architecture/format.md#4-rich-blocks), [§6](architecture/format.md#6-front-matter), [minimal file](spec/conformance.md#1-specification-example), [example](architecture/examples/quarterly-review.tavola.md). Raw HTML: [§8](architecture/format.md#8-raw-html-and-comments). |
| [packaging](architecture/packaging.md) | L2 | Assets: [§3](architecture/packaging.md#3-asset-section). Missing extension: [§5](architecture/packaging.md#5-unknown-content-and-fallback). |
| [components](architecture/components.md) | L2 | Chart syntax: [§4](architecture/components.md#4-the-chart-block). Mermaid isolation: [§6](architecture/components.md#6-render-paths-in-the-browser). |
| [views-and-deck](architecture/views-and-deck.md) | L2 | Slide start: [§2](architecture/views-and-deck.md#2-slide-boundaries). Speaker notes: [§3](architecture/views-and-deck.md#3-default-placement), [§4](architecture/views-and-deck.md#4-view-markers). |
| [themes-and-pdf](architecture/themes-and-pdf.md) | L2 | Theme file: [§2](architecture/themes-and-pdf.md#2-theme-file). PDF: [§5](architecture/themes-and-pdf.md#5-pdf-export). |
| [browser](architecture/browser.md) | L2 | Native rendering: [§2](architecture/browser.md#2-native-rendering). Script blocks: [§3](architecture/browser.md#3-rules-that-the-renderer-enforces). Frames: [§1](architecture/browser.md#1-frames-and-data-flow). |
| [security](architecture/security.md) | L2 | Safety claim: [§2](architecture/security.md#2-the-safety-claim). Hidden characters: [§8](architecture/security.md#8-hidden-content-and-agent-input). Signature: [§9](architecture/security.md#9-signature). |
| [data-policy](architecture/data-policy.md) | L2 | Admin control of external data: [§6](architecture/data-policy.md#6-organisation-policy), [§7](architecture/data-policy.md#7-what-v1-ships). |
| [validator](architecture/validator.md) | L2 | Severities and stages: [§1](architecture/validator.md#1-stages), [§3](architecture/validator.md#3-diagnostics). Fence repair: [§6](architecture/validator.md#6-fence-repair). |
| [search-and-citations](architecture/search-and-citations.md) | L2 | Search chunks: [§2.1](architecture/search-and-citations.md#21-search-chunk-rules). Cite a passage: [§4](architecture/search-and-citations.md#4-citations). |
| [implementation](architecture/implementation.md) | L2 | Validate from Go or Python: [§3.4](architecture/implementation.md#34-validate-a-file-from-python-or-go). Licences: [§5.2](architecture/implementation.md#52-licences-and-name). |
| [engineering](architecture/engineering.md) | L2 | Pull request gates: [§6](architecture/engineering.md#6-pull-request-gates). CI: [§7](architecture/engineering.md#7-ci-on-github-actions). |
| [roadmap](architecture/roadmap.md) | L2 | What closes a milestone: [§2](architecture/roadmap.md#2-exit-criteria). Risks: [§3](architecture/roadmap.md#3-main-risks). |
| [pins](architecture/pins.md#1-what-this-file-holds) | L2 | Versions and tools: [§4](architecture/pins.md#4-runtimes), [§7](architecture/pins.md#7-tools). Limits: [§10](architecture/pins.md#10-resource-limits). |
| [glossary](glossary.md) | L2 | Terms, ids and abbreviations |
| [STANDARD](STANDARD.md) | L2 | Writing rules and checks |
| [requirements](requirements.md) | Input | The owner's requirements |

## Records, reference and archive

| File | Layer | Content |
|---|---|---|
| [decision-register](architecture/decision-register.md) | L3 | Decision ids and titles; owner decisions U1 to U14 |
| [conflict-log](architecture/conflict-log.md) | L3 | Conflicts C01 to C52 |
| [experiments](architecture/experiments.md) | L3 | EXP-01 to EXP-21, X-ENG-1 to X-ENG-8 |
| [open-items](architecture/open-items.md) | L3 | Open items O1 to O29 |
| [traceability](architecture/traceability.md) | L3 | Requirement to proof |
| [spec/README.md](spec/README.md) | L3 | Grammars, schemas, [rule ids](spec/rules.md) |
| [example file](architecture/examples/quarterly-review.tavola.md) | Example | Must-pass case |
| [archive/README.md](archive/README.md) | L4 | Evidence only |
