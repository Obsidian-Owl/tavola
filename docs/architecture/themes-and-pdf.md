# Themes and PDF

> **Summary**
> - **What:** the theme file, the theme compiler, theme names, and the PDF export.
> - **Who:** theme authors, renderer and exporter implementers, and security reviewers.
> - **Decision:** a theme is one DTCG 2025.10 resolver file of typed tokens, and a file carries no CSS. PDF is the only export: headless Chromium prints the `static` pre-render, tagged, with no script and no network.

**Status:** current. **Read next:** [views and deck](views-and-deck.md), [theme schema](../spec/schemas/theme.schema.json), [browser](browser.md).

## 1. From theme file to page and PDF

```mermaid
flowchart LR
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
  PG --> PR["static pre-render"]
  PR --> HC["Headless Chromium print, JavaScript off"]
  HC --> PDF["Tagged PDF"]
```

A theme is data. The renderer has one versioned style sheet, and the theme only sets typed values in it. The same page then serves the screen and the PDF.

## 2. Theme file

| # | Rule |
|---|---|
| 1 | A theme MUST be one DTCG 2025.10 resolver document, named `<theme name>.resolver.json`. The [theme schema](../spec/schemas/theme.schema.json) checks its shape. |
| 2 | It MUST have one set, `base`, and one modifier, `mode`. The `mode` contexts are `light` (the default) and an optional `dark`. `resolutionOrder` MUST be the base set, then the modifier. |
| 3 | Tavola resolves aliases after it applies the mode context. |
| 4 | Tokens MUST use only the types `color`, `dimension`, `fontFamily`, `fontWeight` and `number`. |
| 5 | A colour MAY use any DTCG colour space. It MUST have a 6-digit `hex` fallback, and no `alpha` or an `alpha` of 1. For `srgb`, each component times 255, rounded, MUST equal the related `hex` byte. |
| 6 | Dimensions MUST use `px`. Ranges: `size.doc-base` 14–24, `size.deck-*` 24–72, `size.space-unit` 4–16. |
| 7 | Font names MUST match `^[A-Za-z0-9 -]{1,64}$`, except the generic names `serif`, `sans-serif` and `monospace`. |
| 8 | Tavola reads only `org.tavola.theme` in `$extensions`, and ignores other keys. |
| 9 | After the `light` context resolves, the theme MUST have the eight colour roles below, `chart.category-1` to `chart.category-8`, `font.heading` and `font.body`. |

| Colour role | View need |
|---|---|
| `text` | Body text in both views |
| `text-muted` | Captions, metadata, axis labels, diagram edges |
| `background` | Page and slide background |
| `surface` | Code blocks, table headers, disclosures, diagram nodes |
| `border` | Table rules, figure frames, control edges |
| `accent` | Accent rule of `[!slide]` blocks, section slides, current contents entry |
| `link` | Links |
| `focus` | Keyboard focus ring |
| `chart.category-1` to `-8` | Categorical series in charts, and pie slices in diagrams |

| Contrast pair, in each context | Minimum | Source |
|---|---|---|
| `text` on `background`, on `surface` and on `highlight` | 4.5:1 | WCAG 2.2 SC 1.4.3 |
| `text-muted`, `link`, `link-visited` on `background` | 4.5:1 | WCAG 2.2 SC 1.4.3 |
| `accent`, `focus`, `border` on `background` | 3:1 | WCAG 2.2 SC 1.4.11 |
| `chart.category-1` to `-8` on `background` and on `surface` | 3:1 | WCAG 2.2 SC 1.4.11 |
| `diagram.node-text` on `diagram.node-fill` | 4.5:1 | WCAG 2.2 SC 1.4.3 |

The contrast gate uses the `hex` value of each colour. A theme that fails a rule gives an error, and the viewer uses the built-in `tavola` theme (VIE-14).

| Optional token | Default |
|---|---|
| `color.link-visited` | `{color.link}` |
| `color.highlight` (a cited passage that a retrieval link opens) | 25% `accent` mixed into `background`, in sRGB |
| `font.mono` | `["Consolas", "Menlo", "monospace"]` |
| `size.doc-base`, `size.deck-title`, `size.deck-body`, `size.deck-min`, `size.space-unit` | 18, 48, 32, 24, 8 px |
| `layout.doc-measure` (number, in `ch`) | 70 |
| `chart.sequential-low` / `-high` | `{color.surface}` / `{chart.category-1}` |
| `chart.diverging-low` / `-mid` / `-high` | `{chart.category-2}` / `{color.surface}` / `{chart.category-1}` |
| `diagram.node-fill`, `node-stroke`, `node-text` | `{color.surface}`, `{color.accent}`, `{color.text}` |
| `diagram.edge`, `group-fill`, `group-stroke` | `{color.text-muted}`, `{color.background}`, `{color.border}` |
| The `dark` context | None: the theme uses light mode only, with `color-scheme: light` |

The roles come from the needs of the two views. No role comes from an office suite colour model (U4). A chart uses at most the 8 colour groups `chart.category-1` to `chart.category-8` ([components](components.md)).

## 3. Theme names and resolution

The front matter key `theme` names the theme ([format](format.md)). The value is `name` or `prefix.name`, never a URL. The viewer never fetches a theme.

| Name form | Example | Owner |
|---|---|---|
| No dot | `tavola`, `tavola-contrast` | Built-in themes, which every viewer ships |
| `prefix.name` | `acme.brand` | The owner of the registered prefix, as for extensions ([packaging](packaging.md)) |
| `x-` name | `x-brand` | Private; the only form that a theme asset in the file can use |

The viewer resolves a theme name in this order:

1. A theme that the organisation or the reader forces. A reader can choose "always use my theme", because the document theme is a request.
2. An installed theme. Installed themes win for each registered prefix.
3. A theme asset in the file, only with an `x-` name. The asset has the path `assets/<name>.resolver.json` and the media type `application/json`. The `theme` key counts as its link from the body.
4. The built-in `tavola` theme. If the name was not available, `theme.unknown` gives a note.

## 4. Theme compiler

The theme compiler writes three outputs from one fixed table (VIE-11). No output depends on a library default.

| Token | CSS custom property | Vega-Lite `config` | Mermaid `themeVariables` |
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
| `chart.category-1` to `-8` | `--tav-chart-category-1` to `-8` | `range.category` | `pie1` to `pie8` |
| `chart.sequential-*` | — | `range.ramp`, `range.heatmap` | — |
| `chart.diverging-*` | — | `range.diverging` | — |
| `diagram.node-fill` | — | — | `primaryColor`, `mainBkg`, `actorBkg`, `noteBkgColor` |
| `diagram.node-stroke` | — | — | `primaryBorderColor`, `nodeBorder`, `actorBorder` |
| `diagram.node-text` | — | — | `primaryTextColor`, `nodeTextColor`, `actorTextColor`, `noteTextColor` |
| `diagram.edge` | — | — | `lineColor`, `defaultLinkColor`, `signalColor`, `actorLineColor`, `archEdgeColor` |
| `diagram.group-fill` / `group-stroke` | — | — | `clusterBkg` / `clusterBorder`, `archGroupBorderColor` |
| `font.heading` | `--tav-font-heading` | `title.font` | — |
| `font.body` | `--tav-font-body` | `font` | `fontFamily` |
| `font.mono` | `--tav-font-mono` | — | — |
| Sizes and `layout.doc-measure` | `--tav-size-*`, `--tav-space-unit`, `--tav-layout-doc-measure` | — | — |
| Mode | `color-scheme` | One config for each context | `darkMode` |

Compiler rules:

- CSS custom properties get each colour in its own colour space. Vega-Lite and Mermaid get the `hex` value.
- Each colour role becomes a `light-dark()` pair. The page follows `prefers-color-scheme`, and the reader can choose light or dark (VIE-12).
- After a mode change, the renderer draws charts and diagrams again with the config of the new context.
- Print and PDF use light mode in v1.
- Mermaid gets `theme: "base"`, `useGradient: false` and every colour variable in the table.
- Vega-Lite gets a full `config` object with the 8 categorical colours.
- An extension gets the resolved tokens as data, never as CSS. Scene paint uses the colour role names ([components](components.md)). Open item O1 adds scatter shapes for colour groups 7 and 8.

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

**No author CSS (VIE-14).** A document or a theme MUST NOT carry CSS: no `<style>` element, no `style` attribute and no CSS file. The renderer inserts token values only after type checks, as CSS custom properties through the CSSOM. So no CSS from a file reaches the page.

| Rule id | Severity | Trigger |
|---|---|---|
| `theme.unknown` | note | The theme name is not available; the default applies |
| `theme.required-token` | error | A required token is absent |
| `theme.value` | error | A token value breaks a type or range rule |
| `theme.contrast` | error | A contrast pair is below its minimum |

## 5. PDF export

PDF is the only export (U5). Tavola has no PowerPoint, Word or HTML export (U1, U2). The exporter is `@tavola/export-pdf`, which the CLI runs on Node. Puppeteer drives a pinned headless Chrome ([pins](pins.md)).

| Step | Rule |
|---|---|
| 1 | Check the file. The document title and alt text for every image, chart and diagram MUST be present, or the export stops with `export.alt-absent` (error). |
| 2 | Make the `static` pre-render of the chosen view with the renderer ([browser](browser.md)). Each chart and diagram is inline SVG, drawn from its checked scene. A block with external data shows its static data; the export never fetches. |
| 3 | Load the page in headless Chromium with JavaScript off. Request interception aborts every request except `data:`, `blob:` and the renderer files. |
| 4 | Apply the print style sheet of the view, in light mode. |
| 5 | Call `page.pdf()` with `tagged: true`, `outline: true`, `printBackground: true` and `preferCSSPageSize: true`. |

| Output | Pages |
|---|---|
| Deck PDF | One 1280×720 px page for each slide: `@page { size: 1280px 720px; margin: 0 }`. A table above 24 body rows shows rows 1 to 8 and a line with the count of the other rows. |
| Deck PDF, notes variant | One slide and its notes on each A4 or Letter page |
| Doc PDF | A4 or Letter pages with a 20 mm margin and the doc view print rules ([views and deck](views-and-deck.md)). PDF bookmarks come from the headings. |

The doc PDF has no section titles in page headers and no page-numbered contents. Chromium print is enough (U9).

The PDF MUST NOT contain JavaScript, `OpenAction`, `Launch`, `GoToR`, `SubmitForm`, embedded files, XFA or forms. URI actions use only the link schemes that [security](security.md) allows. The PDF uses only the theme fonts.

```ts
export interface PdfExportOptions {
  view: "deck" | "doc";
  deckVariant?: "slides" | "notes";   // deck only
  paper?: "a4" | "letter";            // doc, and the deck notes variant
}

export interface PdfExporter {
  /** Returns the PDF bytes. Rejects with export.alt-absent if alt text is absent. */
  exportPdf(source: Uint8Array, theme: string, options: PdfExportOptions): Promise<Uint8Array>;
}
```

Browser print in a viewer is a convenience, not an export. Some browsers do not tag its PDF. EXP-10 checks the exported PDF with veraPDF ([experiments](experiments.md)). Full PDF/UA-1 conformance, PDF/A and dark-mode PDF are not in v1.

## 6. Decisions

| Id | Decision |
|---|---|
| [VIE-10](decision-register.md) | A theme is one DTCG 2025.10 resolver file, with view roles and 8 chart colours. |
| [VIE-11](decision-register.md) | One fixed table compiles tokens to CSS, Vega-Lite and Mermaid. |
| [VIE-12](decision-register.md) | Dark mode is a `mode` modifier with `light-dark()` pairs. |
| [VIE-13](decision-register.md) | Front matter names the theme; the viewer never fetches it. |
| [VIE-14](decision-register.md) | No author CSS; styles come from typed tokens; a contrast gate. |
| [VIE-15](decision-register.md) | Tagged PDF from the `static` pre-render in headless Chromium. |
| [SEC-18](decision-register.md) | The PDF export is static: no scripts, no network. |
| [PPT-01](decision-register.md), [PPT-03](decision-register.md) | No PowerPoint export; tagged PDF is the only export. |
| [U4](decision-register.md), [U5](decision-register.md), [U9](decision-register.md) | No office colour slots; PDF only; Chromium print is enough. |

## 7. Why this design

- **Themes are data.** CSS alone can leak data from a page, so no CSS from a file reaches the page. Typed tokens also keep text, charts and diagrams in one brand.
- **DTCG resolver format.** It is an open, stable specification, and design tools can edit it. One file holds both modes.
- **Chromium prints the views.** Screen and paper share one page contract and one code path. A second layout engine would drift from the views.

## Read next

- [Views and deck](views-and-deck.md): the views that the theme styles and the PDF prints.
- [Theme schema](../spec/schemas/theme.schema.json): the JSON Schema and an example theme.
- [Browser](browser.md): the `static` pre-render and its policy.
