# Spec: a DTCG theme styles every page

> **Summary**
> - **What:** the validator checks theme files, a theme compiler writes CSS, Vega-Lite and Mermaid values, and the viewer styles each page from a checked theme.
> - **Who:** writers who want a brand look, readers who need dark or high contrast, the chart, diagram and layout sessions, and the project lead, who reviews this spec.
> - **Decision:** five optional additions make themes more expressive, and the viewer ships four open fonts under OFL-1.1 (U80). O32 closes.

**Status:** current. **Read next:** [brief](brief.md#1-problem), [themes and PDF](../../docs/architecture/themes-and-pdf.md#2-theme-file), [theme rules](../../docs/spec/rules.md#theme-rules).

## 1. Journey

```mermaid
journey
  accTitle: A writer gives a file its own theme, and a reader opens it
  accDescr: A writer adds an x- theme asset and runs tavola check. A reader opens the file in the viewer and sees the brand colours, fonts and title band, and switches to dark. A file with a bad theme falls back to the built-in look with a message.
  title A writer gives a file its own theme, and a reader opens it
  section Write
    Add an x- theme asset: 4: Writer
    Run tavola check and fix contrast: 4: Writer
  section Read
    Open the file in the viewer: 5: Reader
    See brand colours, fonts and title band: 5: Reader
    Switch to dark or back to system: 5: Reader
  section Safety
    Open a file with a bad theme and get the built-in look: 4: Reader
```

## 2. Scenarios

S-001 to S-005 have layer 3 tests in `tools/factory/test/scenarios/`. A Validator class case runs through the Node adapter. S-006 to S-012 have layer 5 tests in Chromium, on the built `tavola-viewer.html` from a `file:` URL.

| Id | Given | When | Then | Test |
|---|---|---|---|---|
| S-001 | The `val-theme-value-*` cases: a broken shape, a wrong type, a size out of range, a bad `hex`, an `srgb` mismatch, an `alpha` below 1, a bad font name, an alias loop and an alias to a missing token | The harness runs them | Every case passes, with `theme.value` at the theme asset entry and a pointer into the theme. An alias to an out-of-range size and a chain of 17 aliases also fail. | 3, from the plan |
| S-002 | The `val-theme-required-*` cases: each required group with one token gone | The harness runs them | Every case passes, with one `theme.required-token` for each absent token | 3, from the plan |
| S-003 | The `val-theme-contrast-*` cases: one pair below its minimum for each row of FR-003, in light and in dark | The harness runs them | Every case passes, with `theme.contrast` naming the pair, the context and both ratios | 3, from the plan |
| S-004 | The `val-theme-unknown-*` cases: `x-` names with and without an asset, a `prefix.name` and the two built-in names | The harness runs them | A name that FR-006 does not find gives the `theme.unknown` note. A built-in name or a found asset gives none. | 3, from the plan |
| S-005 | The built-in themes `tavola` and `tavola-contrast`, and the example theme of the theme schema | A caller runs `validateTheme` and `compileTheme` | Both built-in themes give no diagnostic in light and dark. The example gives each output of the FR-005 table, with the values that themes and PDF §4 shows. | 3, from the plan |
| S-006 | A file with an `x-` theme asset that sets colours, fonts, sizes and a dark context | The reader opens it, then picks Dark, then System | Computed colours, fonts and sizes follow the theme in each context. No element has a `style` attribute, and the page makes no request. | 5 |
| S-007 | A file whose theme fails contrast, and a file that names an unknown theme | The reader opens each | Each page has the `tavola` look. The status message names `theme.contrast` for the first and `theme.unknown` for the second. | 5 |
| S-008 | Hostile themes: a font name with CSS text, and an `oklch` colour whose components differ from its `hex` | The reader opens each | No CSS rule or property outside FR-007 reaches the page. Each value in the theme sheet is a typed value of FR-005, and each colour is its checked `hex`. | 5 |
| S-009 | A theme that names Fraunces for headings and Inter for the body | The reader opens it on a page with no installed brand fonts | With no explicit load, `document.fonts` holds both bundled faces as loaded, from `data:` URLs. The viewer file stays within its budget of [pins §8](../../docs/architecture/pins.md#8-bundle-chunk-budgets). | 5 |
| S-010 | A theme with a title band, a gradient end, a display font unlike the heading font, status roles and a radius | The reader opens a file with each alert kind | The band holds the title, description and metadata, in its colours. The H1 uses the display font and weight. Alert edges use the status roles, and boxes the radius. | 5 |
| S-011 | A file that names `tavola-contrast` | The reader opens it in light and dark | Body text and links reach 7:1 on the background. A keyboard focus draws a solid ring in `color.focus`, at 4.5:1. | 5 |
| S-012 | A file with a theme that has a dark context | The page uses print media while the reader has Dark picked | The printed page uses the light context of the theme | 5 |

## 3. Rules

| Id | Rule |
|---|---|
| FR-001 | `@tavola/core` MUST export `validateTheme(bytes)`. It parses JSON, checks the [theme schema](../../docs/spec/schemas/theme.schema.json) and rules 1 to 9, resolves each `mode` context, then checks rule 11 and contrast. It gives the resolved design tokens of each context, or none, with its diagnostics. |
| FR-002 | `validate` MUST run `validateTheme` on the theme asset that the `theme` key names, in the Schema stage. Each diagnostic sits on the asset entry, with a JSON pointer into the theme. |
| FR-003 | The contrast gate MUST check the pairs of themes and PDF §2, plus `title-band-text` on `title-band` and `title-band-end` at 4.5:1, and `positive`, `negative` and `caution` on `background` and `surface` at 3:1. It uses WCAG 2.2 relative luminance of each `hex` value. |
| FR-004 | Five optional design token groups MUST join the format, each with its default: `font.display`, `size.display`, `size.radius`, `weight.heading` and `weight.display` (ranges in the [theme schema](../../docs/spec/schemas/theme.schema.json)), the `title-band`, `title-band-end` and `title-band-text` roles, and the `positive`, `negative` and `caution` roles. |
| FR-005 | `@tavola/view` MUST export `compileTheme(tokens)`. One fixed table gives CSS custom properties, a Vega-Lite `config` and Mermaid `themeVariables` for each context, as themes and PDF §4 gives. Each colour is its checked `hex` value (O63). No output depends on a library default. |
| FR-006 | The viewer MUST resolve the `theme` name: a built-in name, then an `x-` theme asset in the file, else `tavola`. A theme that `validateTheme` rejects also gives `tavola`. The status message names the rule. |
| FR-007 | The viewer MUST set theme values only as custom properties of a constructed style sheet, through `CSSStyleDeclaration.setProperty`. It writes no CSS text from the file and no `style` attribute. |
| FR-008 | Each colour role MUST become a `light-dark()` pair. A theme with no dark context uses `color-scheme: light`, and the viewer hides the Dark choice. The reader's choice of Light, Dark or System sets `data-tav-mode`. Print uses the light context. |
| FR-009 | The viewer MUST ship Inter, Source Serif 4, Fraunces and JetBrains Mono, as Latin variable `woff2` faces inline. A font name that matches one uses it. Other names use the reader's installed fonts, then the generic family. No font comes from a file. |
| FR-010 | The doc view MUST draw a title band when the theme sets `title-band`. The band holds the H1, the description and the metadata. A `title-band-end` makes it a two-stop linear gradient, built from the two checked `hex` values. A band that only the light context sets keeps its light colours in dark. Links and code in the band use `title-band-text`. |
| FR-011 | Alerts MUST take their edge colour from the status roles: note from `accent`, tip from `positive`, important from `chart.category-4`, warning from `caution` and caution from `negative`. |

## 4. Non-goals

- No cover image, and no format change beyond FR-004. The cover image waits for its own slice, after SL-63.
- No font in a Tavola file or a theme file. No installed or forced themes, and no "always use my theme": SL-26 owns host pages.
- No drawing of charts, diagrams or layout blocks: SL-23, SL-24 and SL-63 read the compiler outputs. SL-63 uses `size.display` for kpi values.
- No deck sizes in use and no PDF fonts: SL-33 and SL-35 own them.

## 5. Edge cases

- A theme asset with status other than `ok` gives no theme check. The asset rules report it, and the viewer uses `tavola` and names that asset rule.
- A `prefix.name` gives the `theme.unknown` note in the viewer and in `tavola check`, which has no installed themes yet.
- A theme with a `dark` context that fails contrast in dark alone is rejected whole.
- An alias may point at a token of the base set from a context, and the reverse. A chain longer than 16 gives `theme.value`.
- A colour in a space other than `srgb` reaches the CSS as its `hex` value, which the contrast gate checks (O63).

## 6. Open questions

None. The project lead approved the amended brief on 29 December 2026.

## 7. Read next

- [Plan](plan.md): the design, the case set and the test strategy.
- [Themes and PDF §4](../../docs/architecture/themes-and-pdf.md#4-theme-compiler): the compiler table.
