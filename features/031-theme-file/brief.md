# Brief: a DTCG theme styles every page

> **Summary**
> - **What:** the viewer has one fixed look, so no theme file can style a page, and nothing checks a theme's contrast. Early EXP-23 scores also show that the theme format as written gives every file the same plain look.
> - **Who:** writers who want a brand look, readers who need dark or high contrast, the chart, diagram and layout sessions, and the project lead.
> - **Decision:** Feature lane, with an appetite of 1,410 lines of code and config. It adds five expressive theme items, and the viewer ships open fonts (O32). The spec starts after SL-27 merges.

**Status:** approved as amended by the project lead on 29 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [themes and PDF §2 to §4](../../docs/architecture/themes-and-pdf.md#2-theme-file), [theme schema](../../docs/spec/schemas/theme.schema.json), [theme rules](../../docs/spec/rules.md#theme-rules).

## 1. Problem

The SL-21 viewer draws every file with one style sheet of fixed values. A file that names a theme in its front matter gets that same look. No code checks a theme file, so the four `theme` rules have no cases. Tavola competes with agent-written HTML on looks ([U68](../../docs/architecture/decision-register.md#owner-decisions-u)), so writers need their own colours and fonts within safe limits. Charts, diagrams and layout blocks then need one set of theme values to draw from.

The early EXP-23 scores are provisional, from one judge model. A mock of v1 with full themes scored 3.3 of 7, against 5.3 for crafted HTML and CSS. The judges named no brand fonts, no display type and no title band. Named fonts fell back to Liberation Sans, because none was installed.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-22 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about ten scenarios. The CALM node `view` gains a control: a theme reaches the page only as typed values through the CSSOM (VIE-14). The plan records owner decision U80. |
| Appetite | 1,410 changed lines of code and config: theme rules about 400, theme compiler about 250, two built-in themes about 170, viewer work about 510 and bundled fonts about 80 |
| Forecast | 1,410 code and config, 720 tests, 1,150 test data and 980 review fixes: 4,260 in total. The closest slice is SL-21 ([size log](../../docs/architecture/size-log.md#1-rows)), the other `packages/view/` feature, with tests at 0.51 of code. Test data is about 30 validator cases of 35 lines, and viewer fixtures. |
| Risk class | high: `packages/view/`, `packages/core/` and `calm/` |

The slice has three parts and one format change:

- **Theme rules.** A theme rules file in `packages/core/src/validate/` joins the SL-27 validator. It checks the schema and rules 1 to 3 and 5 to 9, then resolves aliases in each `mode` context. It gives `theme.value`, `theme.required-token` and `theme.contrast` at the Schema stage, and `theme.unknown` at the References stage. Each rule gets `val-theme-*` cases with an `x-` theme asset in the file.
- **Theme compiler and built-in themes.** One fixed table turns design tokens into CSS custom properties, a Vega-Lite `config` and Mermaid `themeVariables` (themes and PDF §4). SL-23 and SL-24 read the last two. The viewer ships `tavola`, which keeps the SL-21 look, and `tavola-contrast`. Both pass the contrast gate in light and dark.
- **Viewer.** The viewer resolves the `theme` name: a built-in theme, then an `x-` theme asset in the file, else `tavola` with a message. It sets each value through the CSSOM, never as CSS text. The style sheet moves to the `--tav-color-*` names of §4. A reader can choose light, dark or the system setting (VIE-12).
- **Expressive themes (format change).** The project lead chose five items on 29 December 2026:
  1. **Bundled fonts.** The viewer ships about four open fonts, Latin subsets only, inline. A theme that names one gets the real face. Fonts never come from the file, so SEC-03 holds. This closes O32, and the plan records an owner decision that allows OFL-1.1 for these fonts.
  2. **Display type.** Optional `font.display` and `size.display` design tokens, with `number` weights for headings and display text. SL-63 uses them for kpi values.
  3. **Title band.** Optional `title-band` and `title-band-text` colour roles, a 4.5:1 contrast pair, and an optional two-stop gradient. The band holds the title, the description and the metadata.
  4. **Status roles.** Optional `positive`, `negative` and `caution` colour roles, with contrast pairs. Alerts and kpi tones use them.
  5. **Corner radius.** An optional `size.radius` design token, 0 to 16 px.

## 3. Non-goals

- No format change beyond the five items. A cover image waits for its own slice, after SL-63.
- No font in a Tavola file or a theme file, and no font outside the bundled set except the reader's installed fonts.
- No installed or forced themes, and no "always use my theme": the standalone viewer has no theme store. SL-26 owns host pages.
- No drawing of charts, diagrams or layout blocks: SL-23, SL-24 and SL-63 use the compiler outputs.
- No deck sizes in use and no PDF fonts: SL-33 and SL-35 own them. The rules still check the `size.deck-*` ranges.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A colour in another colour space reaches the CSS as text | A hostile theme injects CSS | The compiler writes only numbers it has typed, in a fixed notation. A security case tries each colour space. A separate session validates the fixes. |
| Alert colours are not theme roles | A dark theme hides an alert edge | The plan derives alert colours from checked roles, and the contrast gate covers them |
| SL-27 changes its rule hooks before it merges | Theme rules need rework | The spec starts after PR 56 merges. The boundary is agreed with its thread. |
| The early scores change when checked | The five items fix the wrong gaps | Each item is optional and has a default, so a later change stays small. SL-77 runs again after SL-63. |
| The bundled fonts add about 300 KiB inline | The viewer grows from about 410 to 710 KiB | The viewer budget of [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets) is 1,250 KiB. A budget check reads the build in each pull request. |
| A gradient or a new role reaches the CSS as text | A hostile theme injects CSS | The compiler builds each value only from checked `hex` colours and numbers |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the first draft, in the Feature lane, on 29 December 2026. They then chose all five expressive theme items, and approved the amended text. It allows OFL-1.1 for the bundled fonts only, which the plan records in U80. Next: `/speckit-specify`, once SL-27 merges.
