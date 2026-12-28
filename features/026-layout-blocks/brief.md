# Brief: layout block rules

> **Summary**
> - **What:** U68 adds six layout blocks to v1, but no rule says how to write them, what the tree holds or what a reader sees on GitHub.
> - **Who:** the agents and people who write Tavola files, the sessions that build SL-63 and SL-27, and the project lead, who approves this brief.
> - **Decision:** Feature lane, with an appetite of 300 lines of code and config. The project lead chose the five syntax forms of section 3.

**Status:** approved by the project lead on 28 December 2026. **Read next:** [U68](../../docs/architecture/decision-register.md#owner-decisions-u), [format §9](../../docs/architecture/format.md#9-reserved-containers), [SL-64 report](../023-html-coverage-audit/report.md#2-coverage).

## 1. Problem

The SL-64 audit found that layout blocks move v1 from 2 to 12 of 26 agent-written documents. Cards and columns are on 16 of 30 pages, titled boxes on 9, stat tiles on 7 and collapsible sections on 2. Today a `:::` container is a reserved form with no function, and `kpi` and `toc` are only reserved fence names. SL-63 cannot draw the blocks until their syntax, tree and rules exist.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-62 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#5-m1-core-and-suite)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about twelve scenarios. No CALM change: the work stays in `@tavola/core` and the spec. U74 records the syntax answers. |
| Appetite | 300 changed lines of code and config: the layout pass about 180, the `kpi` catalogue entry and schema wiring about 70, and the alert title about 50 |
| Forecast | 300 code and config, 150 tests, 1,800 test data and 675 review fixes: 2,925 in total. The closest slice is SL-10 ([size log](../../docs/architecture/size-log.md#1-rows)), with tests at 0.5 of code. The test data is about 36 parser cases at 50 lines each. |
| Risk class | high: `packages/core/src/` and `docs/spec/` |

The slice has three parts:

- **Spec.** A new file, `docs/spec/layout-blocks.md`, gives each block its syntax, tree, limits, fallback and requirement rows. It also says how the `grid` block differs from the `grid` slide layout, and how a titled callout differs from an alert. Format §9, W20, the rule registry, security §8, views-and-deck §5, pins §10 and the glossary change to match.
- **Core.** A pass after the tree builder checks each layout container and sets its `status`, as rich blocks do. `kpi` joins the catalogue with a schema in `docs/spec/schemas/`. An alert whose first line is bold text gets a `title`.
- **Cases.** About 36 parser cases, written as `example` fences beside each requirement row, in a new `lay` area.

## 3. The syntax

The project lead chose each form below on 28 December 2026. U74 records them.

| Block | Recommended form | Why |
|---|---|---|
| Grid and cards | `:::grid` with blank lines inside. Each heading inside the grid starts a card. With no heading, each block is a cell, as in the deck cell rules. | No nested fences to count. On GitHub the cards show as headings. |
| KPI tiles | One `kpi` fence with an `id` and a `tiles` list. Each tile has `label`, `value`, and an optional `change` and `tone`. | Structured values, one id for a row of tiles. GitHub shows the YAML as a code block. |
| Titled callout | A GitHub alert whose first line is bold text, such as `> [!WARNING]` then `> **Migration risk**`. The five alert kinds are the tones. | GitHub draws it as an alert with the bold title. One form for agents, not two. |
| Collapsible section | `:::details[Summary]`, closed by default, open with `{open=true}` | Agents know the HTML `details` element. The summary line always shows. |
| Contents list | `:::toc` then `:::`, with an optional `{depth=3}` | `toc` as a fence name breaks the format §4 rule: Linguist reads `toc` as TeX, and GitHub draws it so. |

Evidence: a probe file on this branch, read through GitHub's own Markdown view on 28 December 2026. `> [!WARNING] Title` on one line breaks the alert: GitHub shows a plain quote. A `:::` line shows as text, so the blank lines inside a container keep its content readable.

## 4. Non-goals

- Do not draw the blocks. SL-63 does that in `packages/view/`.
- Do not add tabs. U68 keeps them later.
- Do not write validator rules in code. This slice adds rule rows only; SL-27 reports them.
- Do not change the agent skill. That follows once SL-63 can show the blocks.

## 5. Risks

| Risk | Effect | Response |
|---|---|---|
| PR 45 changes the case format and adds requirement tables | Cases written now go stale | Write cases after PR 45 merges. The `lay` area and the `R-LAY` ids are agreed with its thread first. |
| PR 43 adds heading ids and slugs | Card headings and `:::toc` links need them | Start the red step after PR 43 merges |
| An agent writes `:::card` inside `:::grid` with equal colons | The first `:::` closes the grid | Headings make cards, so the trap does not arise. A stray `:::card` gives a warning with a fix. |
| A title or tone looks like a viewer notice | A reader trusts a fake "Signature valid" box | Titles are document text. Security §8 states that viewer notices sit outside the document frame. |
| A closed section hides content | A reader misses a key fact | The summary always shows. The agent view, print, search and the deck show the content. Security §8 gains a row. |

## 6. Next step

The project lead approved the lane, the appetite and the five syntax forms on 28 December 2026. The spec comes next.
