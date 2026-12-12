# Tavola documentation index

> **Summary**
> - **What:** each file in `docs/`, and the section that answers each common question.
> - **Who:** a person or agent with one question.
> - **Decision:** open one link below. Stop at the first layer that answers. L1, L2 and `spec/` are the design.

**Status:** current. **Read next:** [architecture overview](architecture/README.md), [layers](STANDARD.md#1-who-reads-these-docs-and-how).

## Question to section

| Question | Open |
|---|---|
| How do I write a Tavola file? | [format §4](architecture/format.md#4-rich-blocks), [example](architecture/examples/quarterly-review.tavola.md) |
| What is the chart block syntax? | [components §4](architecture/components.md#4-the-chart-block), [chart schema](spec/schemas/chart.schema.json) |
| What happens to raw HTML in a file? | [format §8](architecture/format.md#8-raw-html-and-comments) |
| How does the viewer stop script? | [browser §3](architecture/browser.md#3-rules-that-the-renderer-enforces), [security §2](architecture/security.md#2-the-safety-claim) |
| Why native rendering, not a converter? | [browser §2](architecture/browser.md#2-native-rendering) |
| Why no PowerPoint export? | [overview §1](architecture/README.md#1-what-tavola-is) |
| Which version, budget or limit applies? | [pins](architecture/pins.md) |
| How does Go or Python validate a file? | [implementation §3.4](architecture/implementation.md#34-validate-a-file-from-python-or-go) |
| How does an admin control external data? | [data-policy §6](architecture/data-policy.md#6-organisation-policy) |
| What decides where a slide starts? | [views-and-deck §2](architecture/views-and-deck.md#2-slide-boundaries) |
| Where is the signature? | [security §9](architecture/security.md#9-signature) |
| How does an agent cite a passage? | [search-and-citations §4](architecture/search-and-citations.md#4-citations) |
| What does a rule id mean? | [rule registry](spec/rules.md) |
| What does a decision say? | [decision register](architecture/decision-register.md) |
| Which checks gate a pull request? | [engineering §6](architecture/engineering.md#6-pull-request-gates) |
| What is open, and by when? | [open items](architecture/open-items.md) |

## Files

| File | Layer | Content |
|---|---|---|
| [architecture/README.md](architecture/README.md) | L1 | Overview, key decisions |
| [requirements.md](requirements.md) | Input | The owner's requirements |
| [STANDARD.md](STANDARD.md) | L2 | Writing rules |
| [glossary.md](glossary.md) | L2 | Terms, ids, abbreviations |
| [architecture/format.md](architecture/format.md) | L2 | Syntax, ids, raw HTML |
| [architecture/packaging.md](architecture/packaging.md) | L2 | File, assets, versions |
| [architecture/components.md](architecture/components.md) | L2 | Blocks, extensions |
| [architecture/views-and-deck.md](architecture/views-and-deck.md) | L2 | Doc and deck views |
| [architecture/themes-and-pdf.md](architecture/themes-and-pdf.md) | L2 | Theme file, PDF export |
| [architecture/browser.md](architecture/browser.md) | L2 | Native rendering, browser modes |
| [architecture/security.md](architecture/security.md) | L2 | Safety, signatures |
| [architecture/data-policy.md](architecture/data-policy.md) | L2 | External data, policy |
| [architecture/validator.md](architecture/validator.md) | L2 | Validator, Agent Skill |
| [architecture/search-and-citations.md](architecture/search-and-citations.md) | L2 | Search, citations |
| [architecture/implementation.md](architecture/implementation.md) | L2 | Packages, conformance |
| [architecture/engineering.md](architecture/engineering.md) | L2 | Tests, releases |
| [architecture/roadmap.md](architecture/roadmap.md) | L2 | Milestones, risks |
| [architecture/pins.md](architecture/pins.md) | L2 | Versions, budgets, limits |
| [architecture/decision-register.md](architecture/decision-register.md) | L3 | Decision ids, U1 to U12 |
| [architecture/conflict-log.md](architecture/conflict-log.md) | L3 | Conflicts C01 to C47 |
| [architecture/experiments.md](architecture/experiments.md) | L3 | EXP-01 to EXP-21, X-ENG-1 to X-ENG-8 |
| [architecture/open-items.md](architecture/open-items.md) | L3 | Open items O1 to O29 |
| [architecture/traceability.md](architecture/traceability.md) | L3 | Requirement to proof |
| [architecture/examples/quarterly-review.tavola.md](architecture/examples/quarterly-review.tavola.md) | Example | Must-pass case |
| [spec/README.md](spec/README.md) | L3 | Grammars, schemas, rules |
| [archive/README.md](archive/README.md) | L4 | Evidence only |
