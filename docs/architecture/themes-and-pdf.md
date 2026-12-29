# Themes and PDF

> **Summary**
> - **What:** the theme file, the theme compiler, theme names, and the PDF export.
> - **Who:** theme authors, renderer and exporter implementers, and security reviewers.
> - **Decision:** a theme is one DTCG resolver file of design tokens; a Tavola file holds no CSS. PDF is the only export: headless Chrome for Testing prints the tagged `static` pre-render, with no script or network.

**Status:** current. **Read next:** [views and deck](views-and-deck.md), [theme schema](../spec/schemas/theme.schema.json), [browser](browser.md).

## 1. From theme file to page and PDF

```mermaid
flowchart LR
  accTitle: From theme file to page and PDF
  accDescr: A theme file that passes its checks resolves to light and dark contexts, else the built-in theme applies. The theme compiler writes CSS, Vega-Lite and Mermaid values for the renderer page, which the PDF export prints.
  TF["Theme file: name.resolver.json"] --> CK{"Types, ranges and contrast pass?"}
  CK -->|"no"| BI["Built-in theme tavola"]
  CK -->|"yes"| RL["Resolve light and dark contexts"]
  RL --> TC["Theme compiler: one fixed table"]
  BI --> TC
  TC --> CSS["CSS custom properties"]
  TC --> VL["Vega-Lite config"]
  TC --> MM["Mermaid themeVariables"]
  CSS --> PG["Renderer page: doc view or deck view"]
  VL --> PG
  MM --> PG
  PG --> PDF["PDF export (section 5)"]
```

A theme is data. The renderer has one versioned style sheet, and the theme only sets typed values in it. The same page then serves the screen and the PDF.

## 2. Theme file

| # | Rule |
|---|---|
| 1 | A theme MUST be one DTCG resolver file, at the version in [pins](pins.md#3-standards), named `<theme name>.resolver.json`. The [theme schema](../spec/schemas/theme.schema.json) checks its shape. A string or key MUST NOT be longer than 4,096 characters. |
| 2 | It MUST have one set, `base`, and one modifier, `mode`. `resolutionOrder` MUST be the base set, then the modifier. |
| 3 | The `mode` contexts are `light`, the default, and an optional `dark`. |
| 4 | Tavola resolves aliases after it applies the `mode` context. A chain MUST end within 16 aliases, with no loop, at a design token of the same type. |
| 5 | Design tokens MUST use only the types `color`, `dimension`, `fontFamily` and `number`. |
| 6 | A colour MAY use any DTCG colour space. It MUST have a 6-digit `hex` fallback, and no `alpha` or an `alpha` of 1. |
| 7 | For `srgb`, each colour channel times 255, rounded, MUST equal the related `hex` byte. |
| 8 | Dimensions MUST use `px`. Each `size.*` and `weight.*` design token and `layout.doc-measure` MUST be within its range, after aliases resolve, in [pins §15](pins.md#15-view-and-theme-sizes). So no deck size is below its text minimum in [pins §14](pins.md#14-deck-budgets). |
| 9 | Font names MUST match `^[A-Za-z0-9 -]{1,64}$`. |
| 10 | Tavola reads only `org.tavola.theme` in `$extensions` of the base set, and ignores other keys. Its one key, `theme-version`, is the theme version in SemVer. |
| 11 | After each `mode` context resolves, the theme MUST have the eight colour roles below, `chart.category-1` to `chart.category-8`, `font.heading` and `font.body`. |

| Colour role | View need |
|---|---|
| `text` | Body text in both views |
| `text-muted` | Captions, metadata, axis labels, diagram edges |
| `background` | Page and slide background |
| `surface` | Code blocks, table headers, disclosures, diagram nodes, grid cards, kpi tiles |
| `border` | Table rules, figure frames, control edges |
| `accent` | Accent rule of `[!slide]` blocks and the highlighted grid card, section slides, current contents entry |
| `link` | Links |
| `focus` | Keyboard focus ring |
| `chart.category-1` to `-8` | Categorical series in charts |

| Contrast pair, in each context | Minimum | [WCAG](pins.md#3-standards) success criterion |
|---|---|---|
| `text` on `background`, on `surface` and on `highlight` | 4.5:1 | 1.4.3 |
| `text-muted`, `link`, `link-visited` on `background` and on `surface` | 4.5:1 | 1.4.3 |
| `accent`, `focus`, `border` on `background` | 3:1 | 1.4.11 |
| `chart.category-1` to `-8` on `background` and on `surface` | 3:1 | 1.4.11 |
| `diagram.node-text` on `diagram.node-fill` | 4.5:1 | 1.4.3 |
| `title-band-text` on `title-band`, on `title-band-end` and on each sRGB blend between them, when the theme sets `title-band` | 4.5:1 | 1.4.3 |
| `positive`, `negative` and `caution` on `background` and on `surface` | 3:1 | 1.4.11 |

The contrast gate uses the `hex` value of each colour. A pair below its minimum gives `theme.contrast`. A theme file that breaks its schema or rules 1 to 9 gives `theme.value`. An absent design token of rule 11 gives `theme.required-token`. Each is an error, and the viewer then uses the built-in `tavola` theme (VIE-14).

Validator stage 3, Schema, reports all three, so `view.js` makes this choice at first render ([validator §1](validator.md#1-stages), [C67](conflict-log.md)). The registry gives the [`theme` rules](../spec/rules.md#theme-rules).

**Fonts.** A theme names fonts only. The viewer ships Inter, Source Serif 4, Fraunces and JetBrains Mono, as Latin variable faces ([U80](decision-register.md#owner-decisions-u)). A font name that matches one gets it. Other names get the reader's installed fonts. No font comes from a Tavola file (SEC-03).

| Optional design token | Default |
|---|---|
| `color.link-visited` | `{color.link}` |
| `color.highlight` (a cited passage that a retrieval link opens) | 25% `accent` mixed into `background`, in sRGB |
| `font.mono` | `["Consolas", "Menlo", "monospace"]` |
| `font.display` (the H1, and big numbers) | `{font.heading}` |
| `weight.heading`, `weight.display` | 650, 700 |
| `size.display`, `size.radius` (boxes and bar ends) | 48, 10 px |
| `color.title-band`, `-end`, `-text` (a band behind the title, description and metadata; `-end` makes a two-stop gradient) | No band; `{color.title-band}`; `{color.text}` |
| `color.positive`, `negative`, `caution` (alert edges and kpi tones) | `{color.accent}` each |
| `size.doc-base`, `size.space-unit` | 18, 8 px |
| `size.deck-title`, `size.deck-body`, `size.deck-min` | The Title default, the Body default and the text minimum in [pins §14](pins.md#14-deck-budgets) |
| `layout.doc-measure` (number, in `ch`) | 70 |
| `chart.sequential-low` / `-high` | `{color.surface}` / `{chart.category-1}` |
| `chart.diverging-low` / `-mid` / `-high` | `{chart.category-2}` / `{color.surface}` / `{chart.category-1}` |
| `diagram.node-fill`, `node-stroke`, `node-text` | `{color.surface}`, `{color.accent}`, `{color.text}` |
| `diagram.edge`, `group-fill`, `group-stroke` | `{color.text-muted}`, `{color.background}`, `{color.border}` |
| The `dark` context | None: the theme uses the light colour scheme only, with `color-scheme: light` |

The roles come from the needs of the two views. No role comes from the colour model of an office suite (U4). [Pins §10](pins.md#10-resource-limits) gives the colour group limit of a chart, and [components §4](components.md#4-the-chart-block) gives their order.

## 3. Theme names and resolution

The front matter key `theme` names the theme ([format §6](format.md#6-front-matter)). The value is `name` or `prefix.name`, never a URL. The viewer never fetches a theme.

| Name form | Example | Defined by |
|---|---|---|
| No dot | `tavola`, `tavola-contrast` | Built-in themes, which every viewer ships |
| `prefix.name` | `acme.brand` | The holder of the prefix, as for extensions ([packaging](packaging.md#61-names)) |
| `x-` name | `x-brand` | Private; the only form that a theme asset in the file can use |

The viewer resolves a theme name in this order:

1. A theme that the organisation or the reader forces. A reader can choose "always use my theme", because the document theme is a request.
2. An installed theme. Installed themes win for each registered prefix.
3. A theme asset in the file, only with an `x-` name. The asset has the path `assets/<name>.resolver.json` and the media type `application/json`. The `theme` key counts as its link from the body.
4. The built-in `tavola` theme. If no earlier step finds the name, `theme.unknown` reports it.

## 4. Theme compiler

The theme compiler writes three outputs from one fixed table (VIE-11). No output depends on a library default.

| Design token | CSS custom property | Vega-Lite `config` | Mermaid `themeVariables` |
|---|---|---|---|
| `color.text` | `--tav-color-text` | `title.color`, `axis.titleColor`, `legend.titleColor` | `textColor`, `titleColor` |
| `color.text-muted` | `--tav-color-text-muted` | `axis.labelColor`, `axis.domainColor`, `axis.tickColor`, `legend.labelColor` | through `diagram.edge` |
| `color.background` | `--tav-color-background` | `background` | `background`, `edgeLabelBackground` |
| `color.surface` | `--tav-color-surface` | — | through `diagram.node-fill` |
| `color.border` | `--tav-color-border` | `axis.gridColor` | through `diagram.group-stroke` |
| `color.accent` | `--tav-color-accent` | — | through `diagram.node-stroke` |
| `color.link` / `link-visited` | `--tav-color-link` / `-link-visited` | — | — |
| `color.focus` | `--tav-color-focus` | — | — |
| `color.highlight` | `--tav-color-highlight` | — | — |
| `chart.category-1` to `-8` | `--tav-chart-category-1` to `-8` | `range.category` | — |
| `chart.sequential-*` | — | `range.ramp`, `range.heatmap` | — |
| `chart.diverging-*` | — | `range.diverging` | — |
| `diagram.node-fill` | — | — | `primaryColor`, `mainBkg`, `actorBkg`, `noteBkgColor` |
| `diagram.node-stroke` | — | — | `primaryBorderColor`, `nodeBorder`, `actorBorder` |
| `diagram.node-text` | — | — | `primaryTextColor`, `nodeTextColor`, `actorTextColor`, `noteTextColor` |
| `diagram.edge` | — | — | `lineColor`, `defaultLinkColor`, `signalColor`, `actorLineColor` |
| `diagram.group-fill` / `group-stroke` | — | — | `clusterBkg` / `clusterBorder` |
| `font.heading` | `--tav-font-heading` | `title.font` | — |
| `font.body` | `--tav-font-body` | `font` | `fontFamily` |
| `font.mono` | `--tav-font-mono` | — | — |
| `font.display`, `weight.*` | `--tav-font-display`, `--tav-weight-*` | — | — |
| `color.title-band`, `-end`, `-text`, `positive`, `negative`, `caution` | `--tav-color-*` of the same name | — | — |
| `size.radius` | `--tav-size-radius` | `bar.cornerRadiusEnd` | — |
| Sizes and `layout.doc-measure` | `--tav-size-*`, `--tav-space-unit`, `--tav-layout-doc-measure` | — | — |
| The `mode` context | `color-scheme` | One config for each context | `darkMode` |

Compiler rules:

- CSS custom properties, Vega-Lite and Mermaid get the `hex` value of each colour, which the contrast gate checks. [O63](open-items.md) asks how a colour in another space can reach the CSS safely.
- Alert edges take the colour roles `positive`, `negative` and `caution`, and two others: note `accent`, tip `positive`, important `chart.category-4`, warning `caution` and caution `negative`.
- A title band that only the `light` context sets keeps its light colours in dark. A band that `light` does not set is not drawn. Links and code in the band take `title-band-text`.
- Each colour role becomes a `light-dark()` pair. The page follows `prefers-color-scheme`, and the reader can choose light or dark (VIE-12).
- After a change of colour scheme, the renderer draws charts and diagrams again with the config of the new context.
- Print and PDF use the light colour scheme in v1.
- Mermaid gets `theme: "base"`, `useGradient: false` and every colour variable in the table.
- Vega-Lite gets a full `config` object with the 8 categorical colours. The locked Vega-Lite configuration allows each `config` key in this table ([locked configuration](../spec/engine-config.md#2-vega-lite-and-vega)).
- An extension gets the resolved design tokens as data, never as CSS. Scene paint uses the colour role names ([scene format §2](../spec/scene-format.md#2-scene-types)). Open item O1 adds scatter shapes for colour groups 7 and 8.

Outputs for the example theme in the [theme schema](../spec/schemas/theme.schema.json), shortened. First the CSS custom properties, then the Vega-Lite `config` for the light context:

```css
:root {
  color-scheme: light dark;
  --tav-color-text: light-dark(#1b1f24, #e6eaf0);
  --tav-color-background: light-dark(#ffffff, #14171c);
  --tav-color-accent: light-dark(#1f5fbf, #6ea8fe);
  --tav-chart-category-1: light-dark(#1f5fbf, #6ea8fe);
  --tav-font-body: "Inter", "Arial", sans-serif;
  --tav-size-deck-body: 32px;
  --tav-layout-doc-measure: 70ch;
}
:root[data-tav-mode="light"] { color-scheme: light; }
:root[data-tav-mode="dark"] { color-scheme: dark; }
```

```json
{
  "background": "#ffffff",
  "font": "Inter, Arial, sans-serif",
  "title": { "color": "#1b1f24", "font": "Inter, Arial, sans-serif" },
  "axis": { "labelColor": "#4b5563", "titleColor": "#1b1f24", "gridColor": "#8c939d" },
  "range": {
    "category": ["#1f5fbf", "#c2410c", "#2e7d4f", "#7e3fa6", "#b4233a", "#5b6b7f", "#0e7c86", "#8a6100"],
    "diverging": ["#c2410c", "#f1f3f6", "#1f5fbf"]
  }
}
```

**No author CSS (VIE-14).** A document or a theme MUST NOT carry CSS: no `<style>` element, no `style` attribute and no CSS file. The renderer inserts design token values only after type checks, as CSS custom properties through the CSSOM. So no CSS from a file reaches the page.

## 5. PDF export

PDF is the only export (U5). Tavola has no PowerPoint, Word or HTML export (U1, U2). The exporter is `@tavola/export-pdf`, which the `tavola pdf` command (§5.1) runs on Node. Puppeteer drives a pinned headless Chrome for Testing ([pins](pins.md#71-pinned-tools)).

| Step | Rule |
|---|---|
| 1 | Check the file. The document title, the alt text of each image and the short text alternative of each chart and diagram ([components §8](components.md#8-accessibility)) MUST be present. Else the export stops with `export.alt-absent`. |
| 2 | Make the `static` pre-render of the chosen view with the renderer ([browser §4.6](browser.md#46-pre-rendered-mode)). Each chart and diagram is inline SVG, drawn from its checked scene. |
| 3 | A block with external data shows its static data. The export never fetches. |
| 4 | Load the page in headless Chrome for Testing with JavaScript off. Request interception aborts every request except `data:`, `blob:` and the renderer files. |
| 5 | Apply the print style sheet of the view, in the light colour scheme. |
| 6 | Call `page.pdf()` with `tagged: true`, `outline: true`, `printBackground: true` and `preferCSSPageSize: true`. |

| Output | Pages |
|---|---|
| Deck PDF | One page of the [canvas size](../spec/deck-model.md#1-region-geometry) for each slide, with no margin. A long table follows the [overflow table](views-and-deck.md#6-canvas-and-overflow). |
| Deck PDF, notes variant | One slide and its notes on each A4 or Letter page |
| Doc PDF | A4 or Letter pages with a 20 mm margin and the print rules of the doc view ([views and deck](views-and-deck.md#8-page-contract-doc-view-and-deck-view)). PDF bookmarks come from the headings. |

The doc PDF has no section titles in page headers and no page-numbered contents. The owner accepts Chromium print for the doc PDF (U9).

The PDF MUST NOT contain JavaScript, `OpenAction`, `Launch`, `GoToR`, `SubmitForm`, embedded files, XFA or forms. URI actions use only the link schemes that [security §3](security.md#3-links) allows. The PDF uses only the theme fonts.

```ts
export interface PdfExportOptions {
  view: "deck" | "doc";
  deckVariant?: "slides" | "notes";   // deck only
  paper?: "a4" | "letter";            // doc, and the deck notes variant
}

export interface PdfExporter {
  /** Returns the PDF bytes. Rejects with export.alt-absent if the title or a text alternative is absent. */
  exportPdf(source: Uint8Array, theme: string, options: PdfExportOptions): Promise<Uint8Array>;
}
```

Browser print in a viewer is a convenience, not an export. Tavola does not test the tags of a PDF that browser print makes. EXP-10 checks the exported PDF with veraPDF ([experiments](experiments.md#1-product-experiments)). Full PDF/UA-1 conformance, PDF/A and a PDF in the dark colour scheme are not in v1.

### 5.1 The `tavola pdf` command

`tavola pdf FILE` runs `exportPdf` on one file. Its options map to `PdfExportOptions` and the `theme` argument.

| Option | Maps to | Rule |
|---|---|---|
| `--view deck` or `--view doc` | `view` | Required |
| `--deck-variant slides` or `--deck-variant notes` | `deckVariant` | Deck only. Without it, the deck PDF has one slide on each page. |
| `--paper a4` or `--paper letter` | `paper` | The doc PDF and the deck notes variant only |
| `--theme NAME` | `theme` | A theme name, resolved as in §3. Without it, the front matter `theme`. |
| `-o FILE` | — | The path of the PDF file |
| `--chrome PATH` | — | Use a local Chrome in place of the pinned Chrome for Testing. |

The binary holds no Chrome (ENG-03). `tavola browser install` downloads the `chrome-headless-shell` build that `tavola-release.json` names, and checks its SHA-256 ([pins §7.1](pins.md#71-pinned-tools)). Run it once before the first `tavola pdf` or `tavola build`. A Python or Go wrapper install needs the same step. [Implementation §3.5](implementation.md#35-export-a-pdf-from-python-or-go) gives a call from Python or Go.

## Decisions

| Id | Title |
|---|---|
| [VIE-10](decision-register.md#03-views-theming-and-export-vie) | One DTCG theme file, view roles, 8 colours |
| [VIE-11](decision-register.md#03-views-theming-and-export-vie) | One fixed table compiles the design tokens |
| [VIE-12](decision-register.md#03-views-theming-and-export-vie) | The dark colour scheme is a `mode` modifier |
| [VIE-13](decision-register.md#03-views-theming-and-export-vie) | Front matter names the theme, never fetched |
| [VIE-14](decision-register.md#03-views-theming-and-export-vie) | No author CSS, and a contrast gate |
| [VIE-15](decision-register.md#03-views-theming-and-export-vie) | Tagged PDF from the `static` pre-render |
| [SEC-18](decision-register.md#04-security-and-trust-sec) | Static PDF export: no scripts, no network |
| [PPT-01](decision-register.md#07-powerpoint-decision-record-ppt) | No PowerPoint export in v1 |
| [PPT-03](decision-register.md#07-powerpoint-decision-record-ppt) | Tagged PDF is the only export |
| [U4](decision-register.md#owner-decisions-u) | Themes not limited to Office slots |
| [U5](decision-register.md#owner-decisions-u) | PDF is the only launch export |
| [U9](decision-register.md#owner-decisions-u) | Chromium print is enough for PDF |
| [C61](conflict-log.md) | Deck text sizes start at 24 px |
| [C67](conflict-log.md) | Theme contrast in validator stage 3 |
| [PPT-02](decision-register.md#07-powerpoint-decision-record-ppt) | The browser renderer is the main surface |
| [PPT-04](decision-register.md#07-powerpoint-decision-record-ppt) | Replace each PowerPoint-derived decision |
| [PPT-06](decision-register.md#07-powerpoint-decision-record-ppt) | No PowerPoint converter in v1 |

## Why this design

- **Themes are data.** CSS alone can leak data from a page, so no CSS from a file reaches the page. Typed design tokens also keep text, charts and diagrams in one brand.
- **DTCG resolver format.** It is an open, stable specification, and design tools can edit it. One file holds both colour schemes.
- **The browser prints the views.** Screen and paper share one page contract and one code path. A second layout program would give output that differs from the views.

## Read next

- [Views and deck](views-and-deck.md): the views that the theme styles and the PDF prints.
- [Theme schema](../spec/schemas/theme.schema.json): the JSON Schema and an example theme.
- [Browser](browser.md): the `static` pre-render and its policy.
