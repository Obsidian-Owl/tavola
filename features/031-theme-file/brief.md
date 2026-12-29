# Brief: a DTCG theme styles every page

> **Summary**
> - **What:** the viewer has one fixed look, so no theme file can style a page, and nothing checks a theme's contrast.
> - **Who:** writers who want a brand look, readers who need dark or high contrast, the SL-23, SL-24 and SL-63 sessions, and the project lead.
> - **Decision:** Feature lane, with an appetite of 1,100 lines of code and config. The slice starts its spec after SL-27 merges, because the theme rules plug into its validator.

**Status:** approved by the project lead on 29 December 2026. **Read next:** [factory lanes](../../docs/factory/README.md#2-lanes), [themes and PDF §2 to §4](../../docs/architecture/themes-and-pdf.md#2-theme-file), [theme schema](../../docs/spec/schemas/theme.schema.json), [theme rules](../../docs/spec/rules.md#theme-rules).

## 1. Problem

The SL-21 viewer draws every file with one style sheet of fixed values. A file that names a theme in its front matter gets that same look. No code checks a theme file, so the four `theme` rules have no cases. Tavola competes with agent-written HTML on looks ([U68](../../docs/architecture/decision-register.md#owner-decisions-u)), so writers need their own colours and fonts within safe limits. Charts, diagrams and layout blocks then need one set of theme values to draw from.

## 2. Lane and appetite

| Field | Value |
|---|---|
| Roadmap slice | SL-22 ([delivery roadmap](../../docs/architecture/delivery-roadmap.md#1-how-to-use-this-roadmap)) |
| Lane | Feature ([factory §2](../../docs/factory/README.md#2-lanes)): about ten scenarios. The CALM node `view` gains a control: a theme reaches the page only as typed values through the CSSOM (VIE-14). The plan records owner decision U80. |
| Appetite | 1,100 changed lines of code and config: theme rules about 350, theme compiler about 200, two built-in themes about 150, and viewer work about 400 |
| Forecast | 1,100 code and config, 560 tests, 940 test data and 780 review fixes: 3,380 in total. The closest slice is SL-21 ([size log](../../docs/architecture/size-log.md#1-rows)), the other `packages/view/` feature, with tests at 0.51 of code. Test data is about 24 validator cases of 35 lines, and viewer fixtures. |
| Risk class | high: `packages/view/`, `packages/core/` and `calm/` |

The slice has three parts:

- **Theme rules.** A theme rules file in `packages/core/src/validate/` joins the SL-27 validator. It checks the schema and rules 1 to 3 and 5 to 9, then resolves aliases in each `mode` context. It gives `theme.value`, `theme.required-token` and `theme.contrast` at the Schema stage, and `theme.unknown` at the References stage. Each rule gets `val-theme-*` cases with an `x-` theme asset in the file.
- **Theme compiler and built-in themes.** One fixed table turns resolved design tokens into CSS custom properties, a Vega-Lite `config` and Mermaid `themeVariables` (themes and PDF §4). SL-23 and SL-24 read the last two. The viewer ships `tavola`, which keeps the SL-21 look, and `tavola-contrast`. Both pass the contrast gate in light and dark.
- **Viewer.** The viewer resolves the `theme` name: a built-in theme, then an `x-` theme asset in the file, else `tavola` with a message. It sets each value through the CSSOM, never as CSS text. The style sheet moves to the `--tav-color-*` names of §4. A reader can choose light, dark or the system setting (VIE-12).

## 3. Non-goals

- No change to the theme format. New design tokens, such as a display style for big numbers, are the project lead's choice on a card.
- No font files. A theme names fonts, and the viewer uses the reader's installed fonts with a generic fallback until [O32](../../docs/architecture/open-items.md) closes.
- No installed or forced themes, and no "always use my theme": the standalone viewer has no theme store. SL-26 owns host pages.
- No drawing of charts, diagrams or layout blocks: SL-23, SL-24 and SL-63 use the compiler outputs.
- No deck sizes in use and no PDF fonts: SL-33 and SL-35 own them. The rules still check the `size.deck-*` ranges.

## 4. Risks

| Risk | Effect | Response |
|---|---|---|
| A colour in another colour space reaches the CSS as text | A hostile theme injects CSS | The compiler writes only numbers it has typed, in a fixed notation. A security case tries each colour space. A separate session validates the fixes. |
| Alert colours are not theme roles | A dark theme hides an alert edge | The plan derives alert colours from checked roles, and the contrast gate covers them |
| SL-27 changes its rule hooks before it merges | Theme rules need rework | The spec starts after PR 56 merges. The boundary is agreed with its thread. |
| The visual experiment finds gaps in the theme format | Themes look plainer than HTML | SL-77 findings go to the project lead as cards. This slice ships the format as written. |
| The diff exceeds the appetite | The review takes too long | Over twice the appetite, go back to the project lead (U36) |

## 5. Approval

The project lead approved the brief as drafted, in the Feature lane, on 29 December 2026. A choice on a more expressive theme format is still open. Next: `/speckit-specify`, once SL-27 merges.
