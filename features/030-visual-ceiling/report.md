# Report: Visual ceiling against the best (SL-77, EXP-23)

> **Summary**
> - **What:** eight briefs built seven ways, scored blind by two model judges and the project lead, with each visual need put in one class.
> - **Who:** the project lead, and the sessions that plan SL-23, SL-63, SL-33 and SL-67.
> - **Decision:** none in this pull request. The verdict is red: Tavola v1, as specified, scores 3.2 of 7 against 5.8 to 6.0 for crafted web pages.

**Status:** current. **Read next:** [spec](spec.md#3-rules), [brief §2.4](brief.md#24-success-criteria), [EXP-23](../../docs/architecture/experiments.md#1-product-experiments).

## 1. Verdict

S-007. The verdict is **red**. Criteria 1, 2 and 3 fail, and no listed change closes criterion 1 or 2.

| # | Criterion on B1 to B6 | Target | Result | Holds |
|---|---|---|---|---|
| 1 | T1 ranks at or above R2 | 45% of judgements | 0 of 24 (0%) | No |
| 2 | T1 mean within 1 point of R3 | 1.00 | 3.22 against 5.77, a gap of 2.55 | No |
| 3 | Needs that are Now, Planned or Extension; needs that are Out | 80% or more; 10% or fewer | 70%; 1% | No; yes |
| 4 | T0 to T2: serious axe-core issues; author script | 0; none | 0; none | Yes |

The lead agrees. Daniel picked T1 in 1 of 16 blind pairs. He agreed with each model judge on 15 of 16 pairs.

What red means here:

- A v1 document is clean, readable and accessible. It is not yet a crafted piece. Judges call it a tidy template.
- The gap is not script. Plain HTML and CSS with no script scored 5.95, the same as React.
- The weakest score is brand and character: 2.42 for T1, against about 6 for the web builds. Layout, type and data graphics sit near 3.5.
- In an exploratory run, the five theme items that SL-22 has now merged close about 20% of the gap to R2. A cover image takes that to about 28% (§7).

So v1 can carry the content of these documents. To look like the best web pages, it needs art direction that the v1 theme and layout rules do not allow. §6 lists the changes and the slice that would own each.

## 2. Briefs

S-001. The harness is in `bench/visual-ceiling/` on the branch `claude/sl-77-harness`. It never merges. Each brief froze before the first build. Each holds made-up content, 10 facts, its visual needs and one exemplar link.

| Brief | Kind | Exemplar (award) | Seen |
|---|---|---|---|
| B1 Quarterly business review | Document | [BFCM Live](https://bfcm.shop), Shopify (Webby) | 2026-12-28 |
| B2 Incident review with a system diagram | Document | [Our AI journey](https://ai.google/ai-milestones), Google (Webby) | 2026-12-28 |
| B3 Data story | Document | [Energy Profits](https://energy-profits.org/), Jory&Co (Webby winner, 2024) | 2026-12-29 |
| B4 Product launch pitch deck | Document | [iMac](https://www.apple.com/imac/), Apple (Webby) | 2026-12-28 |
| B5 Research paper | Document | [Searching for Birds](https://searchingforbirds.visualcinnamon.com/), Visual Cinnamon (Webby) | 2026-12-28 |
| B6 Team handbook | Document | [Dropbox Brand](https://brand.dropbox.com/), Dropbox (Webby) | 2026-12-29 |
| B7 Live operations dashboard | App control | [Air pollution](https://climatetrace.org/air-pollution/), Climate TRACE (Webby nominee, 2026) | 2026-12-29 |
| B8 Pricing planner | App control | [Trade quiz](https://www.reuters.com/graphics/USA-TARIFFS/TRADE-QUIZ/myvmxynnrpr/), Reuters (Webby) | 2026-12-28 |

Two first choices blocked the capture browser, so B3 and B7 changed exemplar before any judging. The screens of each exemplar stay off the branch.

## 3. Builds

S-002. All 56 builds exist, and every one was judged.

| Rung | What | Built by |
|---|---|---|
| R1 | Semantic HTML, browser styles only | Claude Code (B1, B3, B5, B7), Codex (B2, B4, B6, B8) |
| R2 | R1 plus CSS, no script | Same |
| R3 | R2 plus plain script and one chart library | Same |
| R4 | React app with motion, a chart library and reactive state | Same |
| T0 | One Tavola file, drawn by the viewer on `main` | Tavola session |
| T1 | The same file, drawn as the v1 spec says, with one theme file | Mock renderer |
| T2 | T1 plus a mocked extension, only for Extension needs | Mock renderer |

Each R build took one fixed build prompt and three fixed polish rounds. Codex ran on the lead's Mac with `codex-cli` 0.180.0, effort high, sandbox on. Its 16 builds ran clean from 03:44 to 10:21 UTC on 29 December.

FR-016 gates, from `judging/results/gates.json`:

| Rung | Builds with serious or critical axe issues | Median size | Author script | Text with script off |
|---|---|---|---|---|
| R1 | 0 of 8 | 27 KiB | No | All 8 |
| R2 | 3 of 8 (82 nodes) | 232 KiB | No | 7 of 8 |
| R3 | 3 of 8 (118 nodes) | 211 KiB | Yes | 6 of 8 |
| R4 | 5 of 8 (125 nodes) | 607 KiB | Yes | None |
| T0 | 0 of 8 | 429 KiB with the file | No | None |
| T1 | 0 of 8 | 6.5 MiB | No | None |
| T2 | 0 of 8 | 6.5 MiB | No | None |

- The web issues are colour contrast, scroll regions that take no focus, and banned ARIA attributes.
- T1 and T2 are a mock with an unminified bundle per brief, so their size and render time say nothing about the real viewer.
- The viewer draws with script, so no Tavola rung shows text with script off. The `.tavola.md` file itself stays readable as plain text.

## 4. Mock audit

S-003. Every T1 and T2 style rule and behaviour cites the spec line that allows it. A separate session, which never saw the web builds, checked each one against `main` at `0210572`.

| Class | Style rules | Behaviours | All |
|---|---|---|---|
| Valid | 67 | 49 | 116 |
| Valid as a viewer default | 94 | 4 | 98 |
| Invalid, removed before judging | 3 | 3 | 6 |

The audit removed a large block quote, two fixed tone colours, a measure in the wrong unit, a larger title slide and a small deck label. The detail is in `mock/AUDIT.md`.

## 5. Scores and agreement

S-004 and S-005. Each model judge saw the exemplar, then all seven builds of a brief, twice in two seeded orders. Scores run from 1 (unstyled) to 7 (matches the exemplar). Intervals are 95% over 24 judgements for documents and 8 for apps.

### 5.1 Documents, B1 to B6

| Rung | Mean of 6 | First impression | Type | Layout | Data graphics | Polish | Brand | Motion | Mean rank |
|---|---|---|---|---|---|---|---|---|---|
| R1 | 2.23 ± 0.48 | 2.08 | 2.21 | 2.38 | 2.54 | 1.79 | 2.38 | 1.71 | 6.21 |
| R2 | 5.95 ± 0.27 | 6.08 | 6.00 | 5.92 | 5.67 | 5.92 | 6.12 | 4.46 | 2.33 |
| R3 | 5.77 ± 0.26 | 5.92 | 5.79 | 5.75 | 5.67 | 5.62 | 5.88 | 4.88 | 2.08 |
| R4 | 5.95 ± 0.25 | 6.12 | 6.00 | 5.92 | 5.83 | 5.88 | 5.96 | 5.08 | 1.58 |
| T0 | 2.44 ± 0.10 | 2.38 | 3.12 | 3.04 | 1.29 | 2.96 | 1.83 | 1.88 | 6.38 |
| T1 | 3.22 ± 0.18 | 3.12 | 3.42 | 3.46 | 3.42 | 3.50 | 2.42 | 2.79 | 4.96 |
| T2 | 3.27 ± 0.19 | 3.17 | 3.50 | 3.46 | 3.50 | 3.54 | 2.46 | 2.79 | 4.46 |

### 5.2 App controls, B7 and B8

| Rung | Mean of 6 | Data graphics | Brand | Motion | Mean rank |
|---|---|---|---|---|---|
| R2 | 5.73 ± 0.28 | 5.25 | 5.62 | 4.38 | 2.62 |
| R4 | 6.06 ± 0.30 | 5.62 | 6.25 | 5.38 | 1.00 |
| T1 | 3.35 ± 0.27 | 3.12 | 2.38 | 1.88 | 5.12 |

R4 won every app judgement, as expected. In B4 and B6, R1 with browser styles ranked above T1 in two judgements.

### 5.3 Agreement

| Check | Result |
|---|---|
| Claude against GPT, rank order of the same packet | Mean Spearman 0.96, lowest 0.89, over 16 packets |
| One judge, two orders | Mean Spearman 0.93, lowest 0.79 |
| Lead against Claude, 16 pairs | 15 of 16 |
| Lead against GPT, 16 pairs | 15 of 16 |
| Lead picked T1 | 1 of 16 (B3, against R4) |

GPT scores higher than Claude on every web rung, by about 0.8, but the order is the same. T1 against R3 is 3.07 to 5.35 with Claude, and 3.38 to 6.19 with GPT.

## 6. Limits map

S-006. Two sessions classed each need. They agreed on 98 of 123 (79.7%, kappa 0.72), and `needs/resolution.md` closes the rest.

| Class | Documents (96) | Apps (27) |
|---|---|---|
| Now | 26 (27%) | 4 (15%) |
| Planned | 38 (40%) | 4 (15%) |
| Extension | 3 (3%) | 1 (4%) |
| Gap | 28 (29%) | 1 (4%) |
| Out | 1 (1%) | 17 (63%) |

Most app needs are Out: they need input, live data or stored state. That matches the position that Tavola competes for documents, not apps.

### 6.1 Gaps where a planned chart lacks only its marks

A planned chart draws, but its annotation, band or label does not. SL-80, chart annotations (U82), is approved and would close all five. With it, documents reach 75% reachable.

| Need | Missing mark | Owner |
|---|---|---|
| B1 N06 | Annotation on a two-series line | SL-80 |
| B2 N06 | Shaded band on a line | SL-80 |
| B3 N03 | Annotation on a bar | SL-80 |
| B3 N06 | Point labels on a scatter | SL-80 |
| B5 N06 | Annotation on a multi-series line | SL-80 |

The change: chart keys for a text mark, a reference line and a band, keyed to data values.

### 6.2 Other gaps and their proposed changes

| Owner | Needs | Proposed change |
|---|---|---|
| SL-80 or a later chart slice | B1 N07, B2 N07, B3 N04, B3 N08, B5 N07, B5 N14, B1 N16 | Reference marks and bands, a trend line, a peak mark and shared scales for small multiples. Legend filter and entry motion stay later. |
| SL-63 layout | B1 N12, B4 N09, B8 N01 | Being built (U83): a kpi `trend` sparkline and a highlighted card, which also marks a recommended plan. |
| Layout, no slice yet | B2 N05, B4 N10, B3 N12 | A timeline block. A sticky step figure is a large change, so it waits for evidence. |
| SL-33 deck | B4 N02, B4 N12, B4 N13 | A title slide background image or gradient token. Transitions and builds stay out of v1. |
| SL-21 viewer | B2 N10, B5 N08, B5 N10, B6 N12, B2 N16 | Syntax colour, figure numbers, side notes and a copy-link control on headings. |
| SL-24 diagrams | B2 N04 | One highlight style for a node, without opening `style` or `classDef`. |
| SL-37 web app | B6 N11 | Search within the document. |
| No slice | B5 N04 | Inline maths. It is reserved and not in v1. |

The only document need that is Out is B2 N13: linking two blocks needs author script.

## 7. Exploratory themes

Outside the design, at the coordinator's ask. X1 is T1 plus five theme items: open fonts, display type, a title band with a gradient, status colours and corner radius. X2 adds a cover image. The Claude judge alone scored B1, B3 and B5, in two orders, from the whole-page packets.

| Build | Mean of 6 |
|---|---|
| R3 | 5.33 |
| R2 | 5.28 |
| X2 | 3.33 |
| X1 | 3.11 |
| T1 | 2.58 |

The order was the same in all 6 judgements. The gap from T1 to R2 is 2.70. X1 closes 0.53 of it (20%), and X2 closes 0.75 (28%). SL-22 has since merged the five X1 items, not the cover image. What is left is chart styling, one generic body layout, little art direction and raw LaTeX.

## 8. Method notes

These changed after the spec, and none changes the verdict.

- **Capture.** The first screens caught scroll-reveal sections blank. All 56 builds were shot again after a full scroll. The first runs stay in `judging/results-v1/`.
- **Whole page.** The first packets cropped each page at about 2,800 px. The judged packets show the whole page in up to three columns. R2 rose from 5.25 to 5.50 for Claude, and T1 from 3.12 to 3.25. The cropped runs stay in `judging/results-v2/`.
- **Claude judge.** Claude ran as one blind agent per packet in a Claude Code session, on the subscription, not as `claude -p`. The prompt, packet and output shape are the same.
- **GPT judge.** Its wrapper prompt still describes the desktop image as light and dark side by side. The judge prompt it carries describes the columns.
- **The lead's view.** Daniel saw plain screenshots, one pair at a time, side by side. The judges saw composites of the same screens.
- **Fonts.** The container prefers Inter for `sans-serif`, which flatters Tavola rungs. T rungs were shot with Liberation fonts in its place.

## 9. Re-run after SL-63

S-008 is not proven yet. After SL-63, the same Tavola files will be drawn by the real viewer and scored by the same judges. The report will then add those scores beside T1, and say whether the mock was too kind.
