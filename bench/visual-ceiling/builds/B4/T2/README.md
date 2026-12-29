# B4 T2: T1 plus mocked extensions

**What:** T1, plus a mocked extension output for each need of class Extension (FR-008). The mock extension stands in for a Wasm module. It returns only a scene (scene-format §2) and an `accessible` output (§6.3). It uses only the theme colour roles that a request carries, and the scene interactions detail, focus, show-data and show-text. Its places are fictional, so it draws them as simple tiles.

**T2 addition:** There is no need of class Extension in this brief, so T2 equals T1, byte for byte apart from the tier flag.

## How it was rendered

- **Renderer:** the EXP-23 mock in `../../../mock/` (`build.mjs`). It is one generic renderer for all eight briefs: the doc view of `main` at 0210572, extended with the planned slices SL-22 (themes), SL-23 (charts and datasets), SL-24 (Mermaid), SL-63 (layout blocks), SL-33 (deck view) and the SL-21 doc view rules. `../../../mock/RULES.md` cites the spec line of every style rule and behaviour. No rule is written for one brief.
- **Input:** `../T/doc.tavola.md`, unchanged. The theme is the file's own `x-` asset, which is byte-equal to `../T/theme.resolver.json`. It passed every check of themes-and-pdf §2, so the built-in theme was not used.
- **View:** deck view (`view: "deck"`), slide level 2.
- **Fonts:** fonts are named only, and none ships (themes-and-pdf §2, O32 option 1: installed fonts). The brand fonts are not installed in the screen container, so each theme's fallback list decides what shows. The sans stacks fall back to Arial, which fontconfig maps to Liberation Sans, and the serif stacks fall back to the generic serif.
- **No script from the file, and no network.** The page is self-contained. Its CSP has `default-src 'none'`, so nothing loads at run time. Vega 6.4.2, Vega-Lite 6.5.0, vega-interpreter 2.3.2 and Mermaid 12.4.1 (ELK) are bundled in.
- **Screens:** `../../../mock/shoot.cjs` took them with Playwright Chromium: full page, `deviceScaleFactor: 1`, viewport 1440×900 or 390×844, `colorScheme` light or dark. The page sets `data-ready` once every block has drawn, and the shot comes after that. For the deck, each width and mode is one image. At 1440 px, the image stacks slides 1, 6 and 8, reached with the ArrowRight key. At 390 px, it stacks the same three slides from the narrow list view, each with its notes.
- **Mock differences** (not visual): Vega and Mermaid run in the page, not in sandboxed Worker frames. There is no presenter window and no deck split by count budget. See `RULES.md` §5.

## Needs it could not draw

- N02 full-bleed image or gradient on the title slide: none.
- N05 icons on the feature cards: none.
- N09 highlighted pricing card: none.
- N12 slide transitions and N13 step reveals: none in v1.
- The presenter window and fullscreen are not mocked. The notes show only in the narrow list view.

## Rules the spec may not allow

Callout, tile and card fills, KPI tone colours, and the grid column count at medium width are listed as UNSURE in `RULES.md` §3. Each one applies to every brief that has the block.
