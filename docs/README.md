# Tavola documentation index

> **Summary**
> - **What:** the one route table of the docs: each common question, with the section that answers it.
> - **Who:** a person or agent with one question.
> - **Decision:** find the question, then open its section. Stop at the first layer that answers.

**Status:** current. **Read next:** [architecture overview](architecture/README.md), [layers](STANDARD.md#1-who-reads-these-docs-and-how).

## Route by topic

| Topic file | Questions, with the section that answers |
|---|---|
| Overview | What are the key decisions? [§2](architecture/README.md#2-the-15-key-decisions). Is PowerPoint export in v1? [§1](architecture/README.md#1-what-tavola-is). |
| format | Which Markdown features are in v1 (footnotes, alerts)? [§2](architecture/format.md#2-base-syntax). When is a file in Tavola mode? [§3](architecture/format.md#3-tavola-mode). How do I write a rich block? [§4](architecture/format.md#4-rich-blocks), [example](architecture/examples/quarterly-review.tavola.md). |
| format | Which front matter fields must a file have? [§6](architecture/format.md#6-front-matter). How do heading ids work? [§7](architecture/format.md#7-ids). What happens to raw HTML and `<script>`? [§8](architecture/format.md#8-raw-html-and-comments). How does a tool write canonical output? [§11](architecture/format.md#11-canonical-writer-rules). |
| packaging | Which suffix and media type? [§2](architecture/packaging.md#2-suffix-media-type-and-system-types). Where do assets go? [§3](architecture/packaging.md#3-asset-section). What if a file has a newer version? [§4](architecture/packaging.md#4-versions). What does a viewer do with unknown content? [§5](architecture/packaging.md#5-unknown-content-and-fallback). Which name and pin does an extension need? [§6](architecture/packaging.md#6-extensions). |
| components | How do I write a dataset? [§3](architecture/components.md#3-the-dataset-block). A chart? [§4](architecture/components.md#4-the-chart-block). Which Mermaid diagrams can a file use? [§5](architecture/components.md#5-the-mermaid-block). How is Mermaid isolated? [§6](architecture/components.md#6-render-paths-in-the-browser). |
| components | What does a placeholder show? [§7](architecture/components.md#7-placeholder). What text alternative does a block need? [§8](architecture/components.md#8-accessibility). How does an extension run? [§10](architecture/components.md#10-extensions). |
| views-and-deck | Where does a slide start? [§2](architecture/views-and-deck.md#2-slide-boundaries). Where do speaker notes go? [§3](architecture/views-and-deck.md#3-default-placement). Which view markers exist? [§4](architecture/views-and-deck.md#4-view-markers). Which slide layouts exist? [§5](architecture/views-and-deck.md#5-cells-and-layouts). What if a slide overflows? [§6](architecture/views-and-deck.md#6-canvas-and-overflow). How do the doc and deck views behave? [§8](architecture/views-and-deck.md#8-page-contract-doc-view-and-deck-view). |
| themes-and-pdf | How does a theme file work? [§2](architecture/themes-and-pdf.md#2-theme-file). How does a file choose its theme? [§3](architecture/themes-and-pdf.md#3-theme-names-and-resolution). How does the PDF export work? [§5](architecture/themes-and-pdf.md#5-pdf-export). Which options does `tavola pdf` take? [§5.1](architecture/themes-and-pdf.md#51-the-tavola-pdf-command). |
| browser | How does a browser show a file? Which code runs in a frame? [§2](architecture/browser.md#2-native-rendering), [§1](architecture/browser.md#1-frames-and-data-flow). Which rules does the renderer apply? [§3](architecture/browser.md#3-rules-that-the-renderer-applies). How do I show a file in my app or site? [§4.1](architecture/browser.md#41-five-ways-in). |
| browser | When does the renderer use restricted mode? [§4.4](architecture/browser.md#44-restricted-mode). Which CSP does each browser mode need? [§5.1](architecture/browser.md#51-directives-for-each-browser-mode). Which bundle chunk loads when? [§6](architecture/browser.md#6-bundle-chunks). What does each test profile check? [§8](architecture/browser.md#8-tests-for-each-browser-mode). |
| security | Which code does Tavola trust? [§1](architecture/security.md#1-trust-boundaries). Why is a file safe to open? Which leak channels does the test cover? [§2](architecture/security.md#2-the-safety-claim), [§2.1](architecture/security.md#21-leak-channels). What happens to a link or image? [§3](architecture/security.md#3-links), [§4](architecture/security.md#4-images). What contains an extension? What shows at a resource limit? [§6](architecture/security.md#6-extension-runtime), [§7](architecture/security.md#7-resource-limits). How do hidden characters show? [§8](architecture/security.md#8-hidden-content-and-agent-input). How does signing work? [§9](architecture/security.md#9-signature). |
| data-policy | Does a viewer fetch live data? [§2](architecture/data-policy.md#2-who-fetches). How does a file declare a data source? [§3](architecture/data-policy.md#3-declare-a-data-source). When does a reader see a data prompt? [§5](architecture/data-policy.md#5-consent). How does an admin control it? [§6](architecture/data-policy.md#6-organisation-policy). How does a policy control extensions? [§6.5](architecture/data-policy.md#65-extension-rules). |
| validator | What if a file is not UTF-8 or does not parse? [§1](architecture/validator.md#1-stages). What do the stages and severities mean? [§1](architecture/validator.md#1-stages), [§3](architecture/validator.md#3-diagnostics). Who applies a fix? [§4](architecture/validator.md#4-fixes). How does fence repair work? [§6](architecture/validator.md#6-fence-repair). What does the Agent Skill hold? [§7](architecture/validator.md#7-agent-skill). What does an agent get in place of the file bytes? [§8](architecture/validator.md#8-agent-view). |
| search-and-citations | How does search split a file? [§2.1](architecture/search-and-citations.md#21-search-chunk-rules). Which fields does a search chunk have? [Record](spec/search-records.md#search-chunk-record). How do I link to a section or a passage? [§3](architecture/search-and-citations.md#3-fragments). |
| search-and-citations | How do I cite a passage? [§4](architecture/search-and-citations.md#4-citations). What does the reference indexer do? [§5](architecture/search-and-citations.md#5-reference-indexer). How does an agent search a library over MCP? [§6](architecture/search-and-citations.md#6-mcp-server). |
| implementation | Which `tavola` commands exist? [§3.2](architecture/implementation.md#32-the-binary). How do I install the binary? [§3.3](architecture/implementation.md#33-install). How do I validate from Go or Python? [§3.4](architecture/implementation.md#34-validate-a-file-from-python-or-go). How do I export a PDF from Python or Go? [§3.5](architecture/implementation.md#35-export-a-pdf-from-python-or-go). |
| implementation | Which conformance classes exist? [§4.1](architecture/implementation.md#41-classes). Which licences apply? [§5.2](architecture/implementation.md#52-licences-and-name). Who maintains which code? [§5.3](architecture/implementation.md#53-roles). |
| engineering | Which tests run? [§5](architecture/engineering.md#5-tests). What gates a pull request? [§6](architecture/engineering.md#6-pull-request-gates). What runs in CI? [§7](architecture/engineering.md#7-ci-on-github-actions). How does the project build and sign a release? [§8](architecture/engineering.md#8-releases). |
| roadmap | What does each milestone build? [§1](architecture/roadmap.md#1-milestones). What closes a milestone? [§2](architecture/roadmap.md#2-exit-criteria-and-platform-gates). Which open items gate a step? [Gates](architecture/open-items.md). What are the risks? [§3](architecture/roadmap.md#3-main-risks). Next slice? [Slices](architecture/delivery-roadmap.md). |
| pins | Which version of a standard, library, tool? [§3](architecture/pins.md#3-standards) to [§7](architecture/pins.md#7-tools). Which budget: bundle size [§8](architecture/pins.md#8-bundle-chunk-budgets), time [§9](architecture/pins.md#9-time-budgets) or deck [§14](architecture/pins.md#14-deck-budgets)? Which limit? [§10](architecture/pins.md#10-resource-limits). Which quality target or coverage? [§11](architecture/pins.md#11-quality-targets-for-v1), [§12](architecture/pins.md#12-quality-gates). Which view or theme size? [§15](architecture/pins.md#15-view-and-theme-sizes). |
| factory | How does a change go from idea to merge? [§3](factory/README.md#3-steps-and-gates). How do I name code or files? [Names](factory/names.md#2-the-lexicon) |
| glossary | What does a term, an id or an abbreviation mean? [§1](glossary.md#1-how-to-use-this-glossary) |
| STANDARD | How do I write and check a doc? [§5](STANDARD.md#5-rules-for-sentences-asd-ste100), [§8](STANDARD.md#8-checks) |
| REVIEW-STANDARD | How does a review run, and when does it end? [§4](REVIEW-STANDARD.md#4-flow), [§9](REVIEW-STANDARD.md#9-rounds-and-exit) |
| requirements | What did the owner ask for? [Requirements](requirements.md) |

## Records, reference and archive

| File | Layer | Content |
|---|---|---|
| decision-register | L3 | Each decision: title, status, statement. What did the owner decide? [U ids](architecture/decision-register.md#owner-decisions-u) |
| conflict-log | L3 | [Conflicts C01 to C71](architecture/conflict-log.md), cited by register rows |
| experiments | L3 | Which experiment checks a target, in which milestone? [EXP-01 to EXP-21](architecture/experiments.md#1-product-experiments), [X-ENG-1 to X-ENG-8](architecture/experiments.md#2-platform-experiments) |
| open-items | L3 | [Open items O1 to O46, O49](architecture/open-items.md) |
| traceability | L3 | [Requirement to proof](architecture/traceability.md) |
| spec | L3 | Grammars, schemas, [rule ids](spec/rules.md): [index](spec/README.md) |
| example | Example | [Must-pass case](architecture/examples/quarterly-review.tavola.md) |
| archive | L4 | [Evidence only](archive/README.md) |
