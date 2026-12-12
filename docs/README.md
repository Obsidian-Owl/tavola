# Tavola documentation index

> **Summary**
> - **What:** one row for each topic file in `docs/`, with the sections that answer common questions.
> - **Who:** a person or agent with one question.
> - **Decision:** find the topic row, then open the linked section. Stop at the first layer that answers. L1, L2 and `spec/` are the design.

**Status:** current. **Read next:** [architecture overview](architecture/README.md), [layers](STANDARD.md#1-who-reads-these-docs-and-how).

## Route by topic

| Topic file | Layer | Questions, with the section that answers |
|---|---|---|
| [Overview](architecture/README.md) | L1 | What are the key decisions? [§2](architecture/README.md#2-the-15-key-decisions). Why no PowerPoint? [§1](architecture/README.md#1-what-tavola-is). |
| [format](architecture/format.md) | L2 | How do I write a file? [§4](architecture/format.md#4-rich-blocks), [§6](architecture/format.md#6-front-matter), [minimal file](spec/conformance.md#1-specification-example), [example](architecture/examples/quarterly-review.tavola.md). How do heading ids work? [§7](architecture/format.md#7-ids). What happens to raw HTML and `<script>`? [§8](architecture/format.md#8-raw-html-and-comments). |
| [packaging](architecture/packaging.md) | L2 | Where do assets go? [§3](architecture/packaging.md#3-asset-section). What if a file has a newer version? [§4](architecture/packaging.md#4-versions). What shows when an extension is absent? [§5](architecture/packaging.md#5-unknown-content-and-fallback). |
| [components](architecture/components.md) | L2 | How do I write a dataset? [§3](architecture/components.md#3-the-dataset-block). How do I write a chart? [§4](architecture/components.md#4-the-chart-block). Which Mermaid diagrams can a file use? [§5](architecture/components.md#5-the-mermaid-block). How is Mermaid isolated? [§6](architecture/components.md#6-render-paths-in-the-browser). |
| [views-and-deck](architecture/views-and-deck.md) | L2 | Where does a slide start? [§2](architecture/views-and-deck.md#2-slide-boundaries). Where do speaker notes go? [§3](architecture/views-and-deck.md#3-default-placement), [§4](architecture/views-and-deck.md#4-view-markers). What if a slide has too much content? [§6](architecture/views-and-deck.md#6-canvas-and-overflow). |
| [themes-and-pdf](architecture/themes-and-pdf.md) | L2 | How does a theme file work? [§2](architecture/themes-and-pdf.md#2-theme-file). How does the PDF export work? [§5](architecture/themes-and-pdf.md#5-pdf-export). |
| [browser](architecture/browser.md) | L2 | Which code runs in a frame? [§1](architecture/browser.md#1-frames-and-data-flow). How does a browser show a file? [§2](architecture/browser.md#2-native-rendering). Which rules does the renderer enforce? [§3](architecture/browser.md#3-rules-that-the-renderer-enforces). How do I show a file in my app or site? [§4.1](architecture/browser.md#41-five-ways-in). |
| [security](architecture/security.md) | L2 | Why is a file safe to open? [§2](architecture/security.md#2-the-safety-claim). What happens to a link? [§3](architecture/security.md#3-links). How do hidden characters show? [§8](architecture/security.md#8-hidden-content-and-agent-input). How does signing work? [§9](architecture/security.md#9-signature). |
| [data-policy](architecture/data-policy.md) | L2 | How does an admin control external data? [§6](architecture/data-policy.md#6-organisation-policy), [§7](architecture/data-policy.md#7-what-v1-ships). |
| [validator](architecture/validator.md) | L2 | What do the stages and severities mean? [§1](architecture/validator.md#1-stages), [§3](architecture/validator.md#3-diagnostics). How does fence repair work? [§6](architecture/validator.md#6-fence-repair). |
| [search-and-citations](architecture/search-and-citations.md) | L2 | How does search split a file? [§2.1](architecture/search-and-citations.md#21-search-chunk-rules). How do I cite a passage? [§4](architecture/search-and-citations.md#4-citations). |
| [implementation](architecture/implementation.md) | L2 | Which `tavola` commands exist? [§3.2](architecture/implementation.md#32-the-binary). How do I validate from Go or Python? [§3.4](architecture/implementation.md#34-validate-a-file-from-python-or-go). Which licences apply? [§5.2](architecture/implementation.md#52-licences-and-name). |
| [engineering](architecture/engineering.md) | L2 | What gates a pull request? [§6](architecture/engineering.md#6-pull-request-gates). What runs in CI? [§7](architecture/engineering.md#7-ci-on-github-actions). How are releases built and signed? [§8](architecture/engineering.md#8-releases). |
| [roadmap](architecture/roadmap.md) | L2 | What closes a milestone? [§2](architecture/roadmap.md#2-exit-criteria-and-platform-gates). What are the main risks? [§3](architecture/roadmap.md#3-main-risks). |
| [pins](architecture/pins.md#1-what-this-file-holds) | L2 | Which version or tool? [§4](architecture/pins.md#4-runtimes), [§7](architecture/pins.md#7-tools). Which limit? [§10](architecture/pins.md#10-resource-limits). |
| [glossary](glossary.md) | L2 | What does a term, an id or an abbreviation mean? |
| [STANDARD](STANDARD.md) | L2 | How do I write and check a document? |
| [requirements](requirements.md) | Input | The owner's requirements |

## Records, reference and archive

| File | Layer | Content |
|---|---|---|
| [decision-register](architecture/decision-register.md) | L3 | Decision ids and titles; owner decisions U1 to U14 |
| [conflict-log](architecture/conflict-log.md) | L3 | Conflicts C01 to C57 |
| [experiments](architecture/experiments.md) | L3 | EXP-01 to EXP-21, X-ENG-1 to X-ENG-8 |
| [open-items](architecture/open-items.md) | L3 | Open items O1 to O30 |
| [traceability](architecture/traceability.md) | L3 | Requirement to proof |
| [spec/README.md](spec/README.md) | L3 | Grammars, schemas, [rule ids](spec/rules.md) |
| [example file](architecture/examples/quarterly-review.tavola.md) | Example | Must-pass case |
| [archive/README.md](archive/README.md) | L4 | Evidence only |
