# B5 R3 notes

Entry: `index.html`. One file with CSS and plain script; no framework and no chart library (charts are hand-built SVG). `src/` holds the generator (`build.mjs`), `style.css` and `app.js`; run `node src/build.mjs R3 index.html`. The generator reads KaTeX and fonts from `../R4/node_modules` at build time only. Maths is KaTeX output rendered at build time and inlined with its CSS and the five KaTeX fonts it needs (woff2, base64). Source Serif 4 and Inter are inlined too. Nothing loads from the network. About 620 KB.

## Needs met

All sixteen needs (N01–N16) are met. The page has everything R2 has (see the table in `../R2/notes.md`), and adds the following through script:

- N03, N04: TeX-quality maths through pre-rendered KaTeX (display equation numbered (1); inline hybrid score, α and κ).
- N13: hover and keyboard focus on each point. Arrow keys move between points and Escape clears. On Figure 2, moving anywhere over the plot snaps to the nearest reported α, with a guide line.
- N14: series switches, plus a linked view: hovering a Figure 1 point lights its column and row in Table 1, and hovering a table column rings the matching points.
- N15: system dark mode plus a three-way theme switch (Auto, Light, Dark), kept for the session.
- N11: the contents rail tracks the current section; a reading-progress bar runs along the top. On phones the contents box starts closed and closes after a jump.
- N09: clicking [1] scrolls smoothly and flashes the reference each time, even if it is already the target.

## Limits

- The y scale does not refit when a series is hidden (R4 does this).
- Charts are drawn statically, so full-page screenshots never show half-drawn lines. Motion is limited to the hero draw-in, the peak pulse, tooltips, switches and the theme icon. All of it respects `prefers-reduced-motion`.

## Clip path

All actions work at 1440 px. Hover on `#f1-bm25-1` in `#figure-1` shows "BM25 0.588, nDCG@10 · 3–4 words, 2nd of 4 at this length · best single model". Hover on `#f2-peak` in `#figure-2` shows "Hybrid · α = 0.35, 0.633, Peak nDCG@10". Clicking `#cite-1` scrolls to and flashes `#ref-1`. At 390 px, `#f1-bm25-1-m` and `#f2-peak-m` work the same way.

## Content notes

- Figure 2 plots only the nine α values the brief gives.
- Tooltip ranks and "from peak" gaps come from the brief's numbers; no new facts are added.

## Polish rounds

The three rounds are shared with R2 (same generator); see `../R2/notes.md` for the full lists. Round 1 also checked the theme switch and the active-section highlight in R3. Round 3 also checked the switches and the theme switch in a browser.
