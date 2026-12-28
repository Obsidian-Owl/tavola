# Requirements traceability

**Status:** current. **Purpose:** each requirement (18 features, 6 users, 5 principles, the v1 scope and the open questions) mapped to its design and proof. **Owner:** specification editor.

This file maps each item in the [requirements](../requirements.md) to the topic file that holds the design, the decisions that meet it and the proof. The [decision-register](decision-register.md) defines each decision id, and its U table says where each owner decision applies. The [experiments](experiments.md) file defines each experiment. "Designed (EXP-nn)" means that the design covers the item and that the named proof has not run yet. "Met" means that the proof has passed. The Feature and User names quote the requirements, and the Group names quote its headings without the users in brackets.

## 1. Features

The requirements list 18 features in five groups.

| Group | Feature | Topic files | Decisions | Proof | Status |
|---|---|---|---|---|---|
| "Writing" | "Markdown at heart" | [format](format.md) | SYN-01, SYN-03, SYN-08, PKG-06 | EXP-02, EXP-18 | Reported with faults: O35 to O38 ([EXP-02 and EXP-18 report](../../features/011-plain-tools-yaml/report.md#1-runs)) |
| "Writing" | "Rich blocks by name" | [format](format.md), [components](components.md) | SYN-02, SYN-04, CMP-02, CMP-06, CMP-11 | EXP-01 | Designed (EXP-01) |
| "Writing" | "Check before sharing" | [validator](validator.md) | AGT-01 to AGT-07, SEC-16, SEC-17 | EXP-01 | Designed (EXP-01) |
| "Writing" | "Predictable for agents" | [validator](validator.md), [format](format.md) | SYN-11, AGT-06, AGT-08, CMP-01 | EXP-01 | Designed (EXP-01) |
| "Visuals" | "Charts and data tables" | [components](components.md) | CMP-02 to CMP-10, BRW-05 | EXP-07, EXP-11 | Designed (EXP-07, EXP-11) |
| "Visuals" | "Diagrams" | [components](components.md), [browser](browser.md) | CMP-11 to CMP-13, CMP-19, SEC-12, BRW-04 | EXP-08 | Designed (EXP-08) |
| "Visuals" | "Doc and deck from one file" | [views-and-deck](views-and-deck.md) | VIE-01 to VIE-09, BRW-06 | EXP-09 | Designed (EXP-09) |
| "Visuals" | "Consistent look" | [themes-and-pdf](themes-and-pdf.md) | VIE-10 to VIE-14 | EXP-20 | Designed (EXP-20) |
| "Finding and reusing knowledge" | "Searchable by meaning" | [search-and-citations](search-and-citations.md) | AGT-09, AGT-13, CMP-18 | EXP-05 | Partly designed (EXP-05). U56 chose the default embedding model. |
| "Finding and reusing knowledge" | "Precise citations" | [search-and-citations](search-and-citations.md) | SYN-06, AGT-10 to AGT-12 | EXP-15, EXP-17 | Designed (EXP-15, EXP-17) |
| "Finding and reusing knowledge" | "Self-describing" | [format](format.md), [search-and-citations](search-and-citations.md) | SYN-07, AGT-09 | EXP-05 | Partly designed (EXP-05). Of the three fields that the requirement names (topic, audience and date), Tavola mode requires only `date`. An absent `topics` or `audience` gives a warning (O18). |
| "Safety" | "Safe to open from anyone" | [security](security.md), [browser](browser.md) | SEC-01 to SEC-06, SEC-16, SEC-19, BRW-02 | EXP-03 (18 channels) | Designed (EXP-03) |
| "Safety" | "Self-contained by default" | [security](security.md), [data-policy](data-policy.md), [packaging](packaging.md) | SEC-07, SEC-08, PKG-01, PKG-03, BRW-04; C39, C49, U13 | EXP-03, EXP-04 | Designed (EXP-03, EXP-04). A remote image also needs a `sources` entry (C49). In v1, only embedded mode fetches an approved data source. The public standalone viewer never fetches (C39, U13). |
| "Safety" | "Organisation control" | [data-policy](data-policy.md) | SEC-08, U11, U13 | v1: the M2 test of the decision report. v1.1: EXP-21. | Designed (EXP-21). v1 ships decision reports, and v1.1 ships enforcement. |
| "Safety" | "Your host, your access" | [browser §4.6](browser.md#46-pre-rendered-mode), [security](security.md) | U69, SEC-14, SEC-19 | EXP-13, EXP-15 | Designed (EXP-13, EXP-15). O54 asks about an encrypted file after v1. |
| "Safety" | "Share like a document, not a website" | [browser §4.1](browser.md#41-five-ways-in) | U71 | EXP-16 | Designed (EXP-16) |
| "Extending" | "New components, same safety" | [components](components.md), [security](security.md) | CMP-14, CMP-15, SEC-09 to SEC-11, PKG-10 to PKG-12 | EXP-12 | Designed (EXP-12) |
| "Extending" | "Graceful fallback" | [packaging](packaging.md), [components](components.md) | CMP-16, PKG-08, PKG-09 | EXP-11 | Designed (EXP-11) |

## 2. Users

| User | Topic files | Decisions | Proof |
|---|---|---|---|
| "Authors" | [format](format.md), [views-and-deck](views-and-deck.md), [validator](validator.md) | SYN-11, VIE-01 to VIE-05, AGT-01, BRW-07 | EXP-09 |
| "Writing agents" | [validator](validator.md), [components](components.md) | SYN-02, AGT-02, AGT-05, AGT-06, AGT-08, CMP-02 | EXP-01 |
| "Retrieval agents" | [search-and-citations](search-and-citations.md) | AGT-09 to AGT-13, SEC-16, BRW-01 | EXP-05, EXP-17 |
| "Readers" | [browser](browser.md), [views-and-deck](views-and-deck.md) | VIE-08, VIE-09, BRW-05 to BRW-07, CMP-16, CMP-17, SEC-15 | EXP-11, EXP-16 |
| "Security and platform owners" | [security](security.md), [data-policy](data-policy.md), [engineering](engineering.md) | SEC-01 to SEC-19, BRW-02, BRW-08, PKG-13, ENG-05, ENG-15, ENG-17, ENG-18 | EXP-03, EXP-04, EXP-14 |
| "Extension builders" | [components](components.md), [packaging](packaging.md) | CMP-14 to CMP-16, SEC-09 to SEC-11, PKG-10 to PKG-13, ENG-13, ENG-19 | EXP-12 |

## 3. Principles, scope and open questions

| Requirement | Topic files | Decisions | Proof |
|---|---|---|---|
| P1 Safe by construction | [security](security.md) | SEC-03, SEC-04, CMP-04, CMP-15, VIE-14, BRW-05 | EXP-03 |
| P2 Plain text first | [format](format.md), [packaging](packaging.md) | SYN-01, SYN-06, VIE-04, PKG-01, PKG-02 | EXP-02 |
| P3 Agents are first-class users | [validator](validator.md), [search-and-citations](search-and-citations.md) | AGT-01, AGT-08, AGT-10, BRW-01 | EXP-01, EXP-05 |
| P4 One source, many views | [views-and-deck](views-and-deck.md) | SYN-10, VIE-07, CMP-18, BRW-01 | EXP-15 |
| P5 Browser first | [browser](browser.md) | BRW-01 to BRW-08, PKG-19, PPT-02, PPT-05 | EXP-03, EXP-06, EXP-07 |
| Open format | [implementation](implementation.md), [engineering](engineering.md) | PKG-14, PKG-16, PKG-17, PKG-20 | The conformance suite. One external implementer runs it in M5. |
| v1 scope: PDF is the only export | [themes-and-pdf](themes-and-pdf.md) | VIE-15, SEC-18, PPT-03 | EXP-10 |
| v1 scope: no PowerPoint or Word export | [overview §1](README.md#1-what-tavola-is) | U2, PPT-01, PPT-04, PPT-05, PPT-06 | A check of the decision register |
| v1 scope: the five GitHub alerts are v1 callouts | [format](format.md) | SYN-01, U8 | EXP-02 |
| v1 scope: layout blocks, except tabs | [format](format.md#9-reserved-containers) | U68, SYN-09 | SL-62 cases; SL-63 in the doc view; SL-33 in the deck view |
| Later scope: tabs | [format](format.md#9-reserved-containers) | SYN-09 | v1 reserves `:::` containers. |
| Open question 1: optional signing | [security](security.md#9-signature) | SEC-14, SEC-15, U6 | EXP-13 |
| Open question 2: exports at launch | [themes-and-pdf](themes-and-pdf.md#5-pdf-export) | VIE-15, U5 | EXP-10 |
| Open question 3: search | [search-and-citations](search-and-citations.md) | AGT-09, AGT-13, U7 | EXP-05 |
