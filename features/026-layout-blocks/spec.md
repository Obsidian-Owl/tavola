# Spec: layout block rules

> **Summary**
> - **What:** the six layout blocks of U68 get their syntax, tree, limits, rules and fallback. `parse` checks each one and sets its status.
> - **Who:** agents and people who write Tavola files, the sessions that build SL-63, SL-27 and SL-33, and the project lead, who reviews this spec.
> - **Decision:** the five forms of [brief §3](brief.md#3-the-syntax). A layout block that breaks its rules shows its content in place, as any reserved container does today.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [format §9](../../docs/architecture/format.md#9-reserved-containers), [plan](plan.md).

## 1. Journey

```mermaid
journey
  accTitle: An agent writes a report with layout blocks
  accDescr: An agent writes a grid of option cards, a row of KPI tiles, a titled warning, a closed appendix and a contents list. The parser checks each block. GitHub and the viewer both show readable content.
  title An agent writes a report with layout blocks
  section Write
    Write a grid whose headings are cards: 5: Agent
    Write one kpi block with three tiles: 5: Agent
    Write a warning alert with a bold title line: 5: Agent
    Write a closed details section and a toc: 4: Agent
  section Read
    Parse sets each block status: 5: Agent
    GitHub shows headings, code and an alert: 4: Reader
```

## 2. Scenarios

Each scenario has a layer 3 test in `tools/factory/test/scenarios/layout-blocks.test.ts`. S-001 to S-006 run the `lay` parser cases through the Node adapter. The cases are `example` fences in `docs/spec/layout-blocks.md`. S-005 and S-006 also call `parse` on inline texts, and S-007 on generated files.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | Tavola mode grids: with level 3 card headings, with a lead paragraph, with no headings, with `columns` 1 and 4, nested in a list, a block quote, an alert and a `details`. Also grids that break R-LAY-202 to R-LAY-205: a bad `columns`, no children, a grid in a grid, 25 cards, and `columns=2` with no children or inside a grid. | `parse` reads each file | Each valid `grid` is a `container` with `status` `ok`. Each broken one has `status` `invalid`. The pass leaves the children of each as they were. | 3, from the plan |
| S-002 | `details` sections: closed, `open=true`, `open=false`, `open=yes`, with a grid inside, with no label, with an empty label, with a blank label, `open=false` with no label | `parse` reads each file | Each labelled one with no `open`, or `open` of `true` or `false`, has `status` `ok` and keeps its `open` attribute. `open=yes`, no label, an empty label and a blank label give `status` `invalid`, whatever `open` says. | 3, from the plan |
| S-003 | `toc` blocks: empty, with `depth` 2, 6, 1 and 7, with a label, with content inside, five in one file | `parse` reads each file | Empty ones with no depth or a depth from 2 to 6 have `status` `ok`. Depths 1 and 7, the one with content and the fifth in a file have `status` `invalid`. Content stays as children. | 3, from the plan |
| S-004 | Tavola mode `kpi` blocks: two tiles with a `description`, one tile, a tile with `change` and `tone`, a value `4.20`, no `tiles`, nine tiles, a bad `tone` | `parse` reads each file | Each is a `richBlock` with `kind` `mapping`. Valid ones have `status` `ok`. `4.20` stays the string `"4.20"`. The last three have `status` `invalid`. | 3, from the plan |
| S-005 | Alerts whose first content line is: all bold, with emphasis or code inside; all bold, with text on the next line; all bold with a link; all bold with CRLF line ends; bold then plain text; two bold spans; bold split by a soft or a hard break; emphasis only. An alert whose first child is a list. The same title in plain mode. | `parse` reads each file | Only an all-bold first content line gives a `title`, in both modes, and the first paragraph loses it. Each other alert gets none. The link stays inside `title`. | 3, from the plan |
| S-006 | The same blocks in plain mode, a `kpi` fence included; `columns=7`; an unknown attribute; an unknown name such as `:::card` | `parse` reads each file | Plain mode blocks have no `status`, and the `kpi` fence stays a `code` node. `columns=7` gives `status` `invalid`. An unknown attribute leaves `status` as it was. `:::card` stays a container with no `status`. | 3, from the plan |
| S-007 | Files near the limits: one grid of 10,000 cards, a 200 KB bold title, 32 nested `details` sections and 1,000 titled alerts | `parse` reads each file | Each parse ends within the 2 s of [pins §9](../../docs/architecture/pins.md#9-time-budgets). A grid with four times the cards takes less than 9 times as long. | 3, from the plan |

## 3. Rules

The rows below say what `parse` does. `docs/spec/layout-blocks.md` is the home of each rule, as an `R-LAY` requirement row with its cases beside it, and the rows link to it.

| Id | Rule |
|---|---|
| FR-001 | In Tavola mode, a `container` named `grid`, `details` or `toc` MUST have `status` `ok` or `invalid`. Every other container, and every container in plain mode, MUST have no `status`. |
| FR-002 | A `grid` MUST have `status` `invalid` when it breaks R-LAY-201 to R-LAY-205 ([layout blocks §2](../../docs/spec/layout-blocks.md#2-grid-and-cards)). |
| FR-003 | Cards, the lead and cells follow [layout blocks §2](../../docs/spec/layout-blocks.md#2-grid-and-cards) and R-LAY-205. |
| FR-004 | A `details` MUST have `status` `invalid` when it breaks R-LAY-301 to R-LAY-303 ([layout blocks §3](../../docs/spec/layout-blocks.md#3-collapsible-sections)). With no `open` attribute, the section starts closed. |
| FR-005 | A `toc` MUST have `status` `invalid` when it breaks R-LAY-401 to R-LAY-404 ([layout blocks §4](../../docs/spec/layout-blocks.md#4-contents-list)). |
| FR-006 | `kpi` MUST be a v1 built-in name by R-LAY-501 to R-LAY-504 ([layout blocks §5](../../docs/spec/layout-blocks.md#5-kpi-tiles)), with the body of [kpi.schema.json](../../docs/spec/schemas/kpi.schema.json). |
| FR-007 | An alert MUST get `title` by R-LAY-601 and R-LAY-602 ([layout blocks §6](../../docs/spec/layout-blocks.md#6-titled-callouts)). |
| FR-008 | An alert MUST get no `title` by R-LAY-603. The alert title rule applies in both modes (R-LAY-604). |
| FR-009 | A layout block with `status` `invalid` MUST keep all its children. The viewer then shows it by [format §9](../../docs/architecture/format.md#9-reserved-containers): the label as a paragraph, then the children in place. |
| FR-010 | A notice about the whole document, such as the signature state, MUST NOT appear inside a layout block. The hidden-carrier markers of security §8 stay in place inside layout blocks and alert titles. A title, label, summary or tile text is document text, drawn in the document's own type ([security §8](../../docs/architecture/security.md#8-hidden-content-and-agent-input)). |
| FR-011 | A closed `details` section MUST NOT count as hidden content. Its summary always shows. Find in page, print, the PDF export, the deck, the indexer and the agent view all show its content. |
| FR-012 | The pass MUST be linear in the body length, and MUST use no regular expression with a repeated group. It walks every container, list item, block quote and alert. |

The doc changes also hold these rules, which no parser case tests:

- W20 allows `grid`, `details` and `toc`, with a blank line after the opening fence line and before the closing one. W20 also puts a callout title alone on the alert's second line.
- Views-and-deck §5: the cards of a grid become the cells of one slide part, so the cell count picks `split`, `columns` or `grid`. A `kpi` block is one visual cell. The deck shows a `details` section open, and leaves out a `toc`.
- The `grid` block is a doc layout of cards. The `grid` slide layout holds four cells. Neither one implies the other.
- Two new `syntax` rule rows for SL-27. One reports a layout block that breaks FR-002, FR-004 or FR-005. One reports a stray `:::card`, with a fix to a heading.

## 4. Non-goals

- No drawing: SL-63 draws the blocks, and SL-33 the deck cells.
- No tabs. U68 keeps them later.
- No validator code. SL-27 reports the new rule rows.
- No change to the agent skill until SL-63 can show the blocks.
- No new tree node types. A card is a reading of a grid's children, not a node.

## 5. Edge cases

- `:::grid` with equal-colon nested containers closes at the first `:::`, by R-SYN-601. Headings make cards, so a writer never nests a card container.
- A grid starts with a level 4 heading, and a level 3 heading follows. Level 3 is the card heading level, so the level 4 heading sits in the lead.
- `{open=yes}` gives `status` `invalid`. Attribute values are not YAML, so `yes` is not `true`.
- A `kpi` tile value `12%` stays `"12%"`, and an unquoted `-5` stays `"-5"`, by the schema types of grammar §8.
- An alert title line ending in a hard line break still gives a title. A title with a footnote reference keeps the reference.
- A `details` label holds escaped brackets, such as `\[draft\]`. The label follows R-SYN-603.
- A `toc` can stand in a grid card. It lists the same headings.

## 6. Open questions

None. The brief and its five cards settled the forms.

## 7. Read next

- [Plan](plan.md): the design, the case list and the test strategy.
- [Tree types](../../docs/spec/tree-types.md#2-types): the `Container`, `Alert` and `RichBlock` fields.
