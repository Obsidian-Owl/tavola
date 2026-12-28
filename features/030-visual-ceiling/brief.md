# Brief: Visual ceiling against the best

> **Summary**
> - **What:** no one knows how good a Tavola document can look next to the best web work, or where the format stops.
> - **Who:** the project lead, who approves this brief, and the sessions that plan the theme, chart, layout and extension slices.
> - **Decision:** the Experiment lane, six days of effort, and no code or config on `main`. Slice SL-77, experiment EXP-23.

**Status:** current. **Read next:** [EXP-22](../../docs/architecture/experiments.md#1-product-experiments), [components](../../docs/architecture/components.md#4-the-chart-block), [theme file](../../docs/architecture/themes-and-pdf.md#2-theme-file).

## 1. Problem

Tavola competes with HTML for documents, not apps (U70). It has no author CSS, no author script, six chart types and a token-only theme. Those limits buy safety, but nobody has measured what they cost in looks. The SL-64 audit counted what v1 can express, not how good it looks. EXP-22 compares Tavola with typical agent HTML, not the best, and runs only in M2 and M3.

**Question.** On the same content, where does Tavola sit on a ladder that runs from raw HTML to an award-class React app? Which gaps are "not built yet", and which does the format rule out?

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-77 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Experiment ([factory §2](../../docs/factory/README.md#2-lanes)). No CALM change. |
| Appetite | Six days. 0 lines of code and config merge to `main`. Builds, renders and the judge harness stay on the branch `claude/sl-77-harness`. |
| Forecast | Code and config 0, tests 0 and test data 0 on `main`. The closest finished slice is SL-64. On the branch: about 400 lines of harness and 56 builds. |
| Risk class | Low for the report in `features/`. High for the rows in `docs/architecture/`. |

### 2.1 Test cases: eight briefs, seven builds each

Each brief is original content with a fixed fact list and a list of visual needs. One public exemplar per brief sets the bar. Judges see the exemplar, but we never copy it.

| # | Brief | Kind | What it stresses |
|---|---|---|---|
| B1 | Quarterly business review | Document | KPI tiles, mixed charts, tables, brand theme |
| B2 | Incident review with system diagram | Document | Diagram, timeline, callouts, code |
| B3 | Data story on a public data set | Document | Annotated charts, narrative pacing, small multiples |
| B4 | Product launch pitch | Deck | Slides, big type, imagery, rhythm |
| B5 | Research paper | Document | Maths, footnotes, figures, citations |
| B6 | Team handbook | Document | Contents, collapsible sections, cards, long text |
| B7 | Live operations dashboard | App, control | Filters, cross-linked charts, live state |
| B8 | Pricing planner | App, control | Inputs, reactive totals, scenario state |

The ladder gives each brief seven builds, from the same content:

| Rung | Build | Who builds it |
|---|---|---|
| R1 | Raw semantic HTML, browser styles only | Agent |
| R2 | Crafted HTML and CSS, no script | Agent, then a polish pass |
| R3 | R2 plus vanilla script and a chart library | Agent, then a polish pass |
| R4 | React app with motion, a chart library and reactive state | Agent, then a polish pass |
| T0 | Tavola file in today's viewer on `main` | Agent |
| T1 | The same file, drawn by a spec-bound mock of v1 | Separate session |
| T2 | T1 plus a mocked extension, only where the spec gives that path | Separate session |

Claude Code and Codex build, on Daniel's subscriptions on his Mac. Each R build gets one prompt that asks for award-class work, then a fixed polish pass of three review rounds. The T1 mock draws only from the file and a theme. Every CSS rule in it cites the spec line that allows it. A second session audits those citations and never sees the R builds.

### 2.2 Separating "not built" from "can't"

Each brief lists its visual needs, such as "annotated line chart" or "drag to filter". Each need gets one class:

| Class | Meaning |
|---|---|
| Now | Today's viewer draws it |
| Planned | The spec has it, and a named slice builds it (such as SL-22, SL-23, SL-24, SL-33 or SL-63) |
| Extension | Only a Wasm extension (SL-41) can draw it |
| Gap | The spec could add it without author code. The report proposes the change. |
| Out | It needs author script or state, so the format rules it out by design |

### 2.3 Metrics

| Metric | How we measure it |
|---|---|
| Visual quality | Blind 1 to 7 rubric on six dimensions: first impression, type, layout, data graphics, polish and brand. Screens at 1440 and 390 px, light and dark. |
| Ladder rank | Judges rank the seven builds of each brief, blind and shuffled |
| Dynamic experience | A 20-second clip of each build, judged on one 1 to 7 score |
| Fact parity | Share of the brief's facts that each build shows |
| Need coverage | Share of visual needs in each class of §2.2 |
| Cost of the best | axe-core serious issues, bytes, script, first render time, and whether it opens with script off |

**Judges.** A model panel of Claude and GPT, run by `claude -p` and `codex exec` on Daniel's Mac. Each pair is judged twice, in both orders. Daniel rates 16 pairs blind, so the report gives model and person agreement.

### 2.4 Success criteria

On the six document briefs:

1. T1 ranks at or above R2 in 45% or more of judgements. That matches the EXP-22 target.
2. T1's mean rubric score is within 1 point of R3's.
3. 80% or more of visual needs are Now, Planned or Extension. 10% or fewer are Out.
4. T0 to T2 have no serious axe-core issue and run no author script.

The two app briefs are controls and count apart. There we expect R4 to win, and the result shows where the line falls.

**Verdict.** Green if all four criteria hold. Amber if they hold only with the listed Gap changes. Red if criterion 1 or 2 fails with no listed change that closes it.

### 2.5 How this relates to EXP-22 and SL-67

This experiment stands apart and feeds both. EXP-22 asks readers about typical agent HTML, in M2 and M3. EXP-23 asks judges about the best, now, with mocks. Its briefs and rubric can seed SL-67. Its Gap list goes to SL-22, SL-23 and SL-63 before they fix their rules.

## 3. Non-goals

- Do not copy an exemplar, its text, its art or its look. Exemplars stay as links.
- Do not change the format. Gap changes are proposals for the lead.
- Do not build the viewer features. The T1 mock is throwaway and never merges.
- Do not use API keys. All model runs use subscriptions.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| The T1 mock flatters Tavola | The projection is too kind | Every rule cites the spec, a second session audits it, and the R builds stay hidden from it |
| Agent builds fall short of award work | The bar is too low | Exemplars score on the same rubric, so the report shows the gap between R4 and the bar |
| Model judges favour one style | Biased scores | Both orders, two model families, and Daniel's 16 pairs give the agreement |
| Static screens hide motion | Script rungs lose credit | The clip score judges motion and state apart |
| Eight briefs are few | Wide intervals | The result is an early read, with intervals, not a gate |

## 5. Next step

The project lead approves the lane, the appetite, the briefs and the success criteria. Then run `/speckit-specify`.
