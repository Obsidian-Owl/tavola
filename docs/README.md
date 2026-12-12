# Tavola documentation index

> **Summary**
> - **What:** the one route table of the docs: each common question, with the section that answers it.
> - **Who:** a person or agent with one question.
> - **Decision:** find the question, then open its section. Stop at the first layer that answers.

**Status:** current. **Read next:** [architecture overview](architecture/README.md), [layers](STANDARD.md#1-who-reads-these-docs-and-how).

## Route by topic

Each topic file is L2, except the overview (L1) and the requirements (the owner's input).

| Topic file | Questions, with the section that answers |
|---|---|
| Overview | What are the key decisions? [§2](architecture/README.md#2-the-15-key-decisions). Is PowerPoint export in v1? [§1](architecture/README.md#1-what-tavola-is). |
| format | How do I write a file? [§4](architecture/format.md#4-rich-blocks), [§6](architecture/format.md#6-front-matter), [example](architecture/examples/quarterly-review.tavola.md). How do heading ids work? [§7](architecture/format.md#7-ids). What happens to raw HTML and `<script>`? [§8](architecture/format.md#8-raw-html-and-comments). |
| packaging | Where do assets go? [§3](architecture/packaging.md#3-asset-section). What if a file has a newer version? [§4](architecture/packaging.md#4-versions). What shows when an extension is absent? [§5](architecture/packaging.md#5-unknown-content-and-fallback). |
| components | How do I write a dataset? [§3](architecture/components.md#3-the-dataset-block). A chart? [§4](architecture/components.md#4-the-chart-block). Which Mermaid diagrams can a file use? [§5](architecture/components.md#5-the-mermaid-block). How is Mermaid isolated? [§6](architecture/components.md#6-render-paths-in-the-browser). How does an extension run? [§10](architecture/components.md#10-extensions). |
| views-and-deck | Where does a slide start? [§2](architecture/views-and-deck.md#2-slide-boundaries). Where do speaker notes go? [§3](architecture/views-and-deck.md#3-default-placement). What if a slide has too much content? [§6](architecture/views-and-deck.md#6-canvas-and-overflow). |
| themes-and-pdf | How does a theme file work? [§2](architecture/themes-and-pdf.md#2-theme-file). How does the PDF export work? [§5](architecture/themes-and-pdf.md#5-pdf-export). |
| browser | Which code runs in a frame? [§1](architecture/browser.md#1-frames-and-data-flow). How does a browser show a file? [§2](architecture/browser.md#2-native-rendering). Which rules does the renderer apply? [§3](architecture/browser.md#3-rules-that-the-renderer-enforces). How do I show a file in my app or site? [§4.1](architecture/browser.md#41-five-ways-in). |
| security | Why is a file safe to open? [§2](architecture/security.md#2-the-safety-claim). What happens to a link or an image? [§3](architecture/security.md#3-links), [§4](architecture/security.md#4-images). How do hidden characters show? [§8](architecture/security.md#8-hidden-content-and-agent-input). How does signing work? [§9](architecture/security.md#9-signature). |
| data-policy | Does a viewer fetch live data? [§2](architecture/data-policy.md#2-who-fetches). How does an admin control it? [§6](architecture/data-policy.md#6-organisation-policy). |
| validator | What do the stages and severities mean? [§1](architecture/validator.md#1-stages), [§3](architecture/validator.md#3-diagnostics). How does fence repair work? [§6](architecture/validator.md#6-fence-repair). |
| search-and-citations | How does search split a file? [§2.1](architecture/search-and-citations.md#21-search-chunk-rules). How do I cite a passage? [§4](architecture/search-and-citations.md#4-citations). |
| implementation | Which `tavola` commands exist? [§3.2](architecture/implementation.md#32-the-binary). How do I validate from Go or Python? [§3.4](architecture/implementation.md#34-validate-a-file-from-python-or-go). Which licences apply? [§5.2](architecture/implementation.md#52-licences-and-name). |
| engineering | What gates a pull request? [§6](architecture/engineering.md#6-pull-request-gates). What runs in CI? [§7](architecture/engineering.md#7-ci-on-github-actions). How are releases built and signed? [§8](architecture/engineering.md#8-releases). |
| roadmap | What closes a milestone? [§2](architecture/roadmap.md#2-exit-criteria-and-platform-gates). What are the main risks? [§3](architecture/roadmap.md#3-main-risks). |
| pins | Which version of a standard, library or tool? [§3](architecture/pins.md#3-standards) to [§7](architecture/pins.md#7-tools). Which time budget? [§9](architecture/pins.md#9-time-budgets). Which limit? [§10](architecture/pins.md#10-resource-limits). |
| glossary | What does a term, an id or an abbreviation mean? [§1](glossary.md#1-how-to-use-this-glossary) |
| STANDARD | How do I write and check a doc? [§5](STANDARD.md#5-rules-for-sentences-asd-ste100), [§8](STANDARD.md#8-checks) |
| requirements | What did the owner ask for? [Requirements](requirements.md) |

## Records, reference and archive

| File | Layer | Content |
|---|---|---|
| decision-register | L3 | Decision ids and titles. What did the project owner decide? [U1 to U14](architecture/decision-register.md#owner-decisions-u) |
| conflict-log | L3 | [Conflicts C01 to C65](architecture/conflict-log.md) |
| experiments | L3 | Which experiment checks a target, and in which milestone? [EXP-01 to EXP-21](architecture/experiments.md#1-product-experiments), [X-ENG-1 to X-ENG-8](architecture/experiments.md#2-platform-experiments) |
| open-items | L3 | [Open items O1 to O31](architecture/open-items.md) |
| traceability | L3 | [Requirement to proof](architecture/traceability.md) |
| spec | L3 | Grammars, schemas, [rule ids](spec/rules.md): [index](spec/README.md) |
| example | Example | [Must-pass case](architecture/examples/quarterly-review.tavola.md) |
| archive | L4 | [Evidence only](archive/README.md) |
