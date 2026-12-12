# Tavola documentation index

> **Summary**
> - **What:** each file in `docs/`, its layer, and the file for each common question.
> - **Who:** people and AI agents.
> - **Decision:** open one file from the tables below. Stop at the first layer that answers you.

## Layers

```mermaid
flowchart LR
  L0["L0: index"] --> L1["L1: overview"]
  L1 --> L2["L2: topic file"]
  L2 --> L3["L3: records and spec"]
  L3 --> L4["L4: archive"]
```

L1, L2 and `spec/` are the design. The archive is evidence only.

## Files

| File | Layer | Content |
|---|---|---|
| [architecture/README.md](architecture/README.md) | L1 | Overview, key decisions, topic map |
| [requirements.md](requirements.md) | Input | The owner's requirements |
| [STANDARD.md](STANDARD.md) | L2 | Writing rules |
| [glossary.md](glossary.md) | L2 | Every term and id family |
| [architecture/format.md](architecture/format.md) | L2 | Syntax, front matter, ids, writer rules |
| [architecture/packaging.md](architecture/packaging.md) | L2 | File, assets, versions, extension names |
| [architecture/components.md](architecture/components.md) | L2 | Built-in blocks, extension contract |
| [architecture/views-and-deck.md](architecture/views-and-deck.md) | L2 | Doc and deck views, slide rules |
| [architecture/themes-and-pdf.md](architecture/themes-and-pdf.md) | L2 | Theme file and PDF export |
| [architecture/browser.md](architecture/browser.md) | L2 | Native rendering, browser modes |
| [architecture/security.md](architecture/security.md) | L2 | Safety claim, hidden content, signatures |
| [architecture/data-policy.md](architecture/data-policy.md) | L2 | External data, consent, organisation policy |
| [architecture/validator.md](architecture/validator.md) | L2 | Validator, fixes, Agent Skill |
| [architecture/search-and-citations.md](architecture/search-and-citations.md) | L2 | Search, citations, indexer |
| [architecture/implementation.md](architecture/implementation.md) | L2 | Core, packages, install, conformance |
| [architecture/engineering.md](architecture/engineering.md) | L2 | Tests, pull request gates, releases |
| [architecture/roadmap.md](architecture/roadmap.md) | L2 | Milestones M0 to M5, exit criteria, risks |
| [architecture/pins.md](architecture/pins.md) | L2 | Every version, budget and limit |
| [architecture/decision-register.md](architecture/decision-register.md) | L3 | Decision ids, U1 to U12 |
| [architecture/conflict-log.md](architecture/conflict-log.md) | L3 | Conflicts C01 to C43 |
| [architecture/experiments.md](architecture/experiments.md) | L3 | Experiments EXP-01 to EXP-21 |
| [architecture/open-items.md](architecture/open-items.md) | L3 | Open items and owners |
| [architecture/traceability.md](architecture/traceability.md) | L3 | Requirement to design and proof |
| [architecture/examples/quarterly-review.tavola.md](architecture/examples/quarterly-review.tavola.md) | Example | Conformance case |
| [spec/README.md](spec/README.md) | L3 | Grammars, schemas, rule registry |
| [archive/README.md](archive/README.md) | L4 | Evidence only |

## Question to file

| Question | Open |
|---|---|
| What is the chart block syntax? | [components](architecture/components.md), [chart schema](spec/schemas/chart.schema.json) |
| How does the browser viewer stop script? | [browser](architecture/browser.md), then [security](architecture/security.md) |
| Which Mermaid version does Tavola pin? | [pins](architecture/pins.md) |
| What does a Go developer install? | [implementation](architecture/implementation.md) |
| How does an admin block external data? | [data-policy](architecture/data-policy.md) |
| What decides where a slide starts? | [views-and-deck](architecture/views-and-deck.md) |
| Which decisions are open, and who owns them? | [open-items](architecture/open-items.md) |
| Why native rendering, not a converter? | [browser](architecture/browser.md) |
| Where are rule ids such as `ref.column-unknown` listed? | [rule registry](spec/rules.md) |
| Which test frameworks and pull request gates apply? | [engineering](architecture/engineering.md) |
| What does a term or an id mean? | [glossary](glossary.md) |
