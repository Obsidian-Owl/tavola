# B5 R4 notes

Entry: `dist/index.html`. React 19 app built with Vite 8 (`npm install && npx vite build`). Source is in `src/`. `vite-plugin-singlefile` inlines the script, CSS and fonts into one `dist/index.html`. It opens from `file://` with no network fetches, which a Playwright request log confirms. About 1.25 MB, mostly KaTeX and fonts.

Libraries: `motion` (motion library), `katex` (maths), `@fontsource-variable/source-serif-4`, `@fontsource-variable/inter` (fonts, latin subsets only). No chart library: the charts are React-rendered SVG. State is plain React state. All installs went through the proxy without trouble. `node_modules` is git-ignored. `temml` and `@fontsource/stix-two-math` are dev dependencies used only by the R1/R2 generators.

## Needs met

All sixteen needs (N01–N16) are met:

- N01, N02: title block with a draw-in crossover motif (real Figure 1 data); abstract card with key numbers from the brief.
- N03, N04: KaTeX display equation (1) and inline maths.
- N05: best in column in a bold violet pill; best single model underlined. Column headers are buttons: picking a column focuses that query length in Figure 1.
- N06: Figure 1 marks the crossover with a ring, a rule and the label "BM25 and Dense A cross between 4 and 5 words". The note fades out when BM25 or Dense A is hidden.
- N07: Figure 2 marks the peak with a pulsing ring, a drop rule and the label "Peak 0.633 at α = 0.35".
- N08, N09, N10, N11: numbered captions; [1] links to the reference and flashes it; Tufte-style margin notes and an end note; numbered sections and a contents rail with a spring-animated active marker.
- N12: Source Serif 4, 680 px measure.
- N13: tooltips spring in on hover or focus. In Figure 1 the hovered series stays bright and the others dim. In Figure 2 the hover snaps to the nearest reported α.
- N14: series switches. When a series is hidden, the y scale refits and the lines, marks, gridlines and end labels animate to the new scale (springs).
- N15: system dark mode plus an Auto, Light, Dark switch.
- N16: phone layout; charts measure their box and redraw at the true width, so type stays the right size.

Extra reactive views, using only the brief's numbers:

- A ranking strip under Figure 1 shows the four models at one query length as a dot plot. Rows re-sort with layout animation as you hover a point, pick a length or pick a table column.
- A stepper under Figure 2 walks the nine reported α values. It shows the score and a BM25 / dense weight bar (α and 1 − α), with the selected point marked on the chart.
- A spring-smoothed reading-progress bar.

## Limits

- Chart lines draw in on load only, not on scroll, so full-page screenshots never show half-drawn charts.
- `MotionConfig reducedMotion="user"` turns off transform animation for users who ask for reduced motion.

## Clip path

All actions work at 1440 px. Hover on `#f1-bm25-1` (an SVG hit target) in `#figure-1` shows "BM25 0.588, nDCG@10 · 3–4 words, 2nd of 4 at this length · best single model". Hover on `#f2-peak` in `#figure-2` shows "Hybrid · α = 0.35, 0.633, Peak nDCG@10". Clicking `#cite-1` scrolls to and flashes `#ref-1`. The same ids work at 390 px.

## Content notes

- Figure 2 and the α stepper use only the nine α values the brief gives.

## Polish rounds

Round 1:
1. Toggle CSS from R2 matched the R4 buttons and hid every series and the ranking strip. Scoped the rule to checkbox inputs.
2. Ranking axis labels fell onto two rows. Fixed the grid.
3. Phone switches wrapped "Dense A" inside the chip. Stopped the wrap.
4. A default column focus on 3–4 drew a band that looked like the crossover band. There is now no focus until the reader picks one; the strip shows 3–4 with a soft pill.
5. Figure 2 peak label hit the 0.64 gridline. Added headroom.
6. The "nDCG@10" axis title crowded the top tick. Moved it up.
7. Hero labels too small. Enlarged them.
8. Phone top bar showed "Research paper ·". Hid the date and the dot together.
9. Phone affiliation indent was wrong. Fixed it.
10. The shared fixes from R2/R3 round 1 were carried across.

Round 2:
1. Range input was the plain browser control. Styled its track and thumb.
2. Ranking dots were all circles while the chart uses circle, square and diamond. Matched the shapes.
3. The κ unit chart left a tall gap. Changed it to a 20×5 strip, with a hover scale on each cell.
4. Labels crossed the crossover rule. Added halos.
5. The slider track gradient (dense to BM25) clashed with the BM25 / dense weight bar. Made the track neutral.
6–10. The shared fixes from R2/R3 round 2 were carried across: reference row alignment, abstract note on phones, switch wrap, hero ticks.

Round 3:
1. Phone hyphenation was heavy. Turned it off on phones.
2. Checked the switches with the scale refit, and the theme switch, in dark mode: correct.
3–10. Checked the clip path at 1440 and 390 px, light and dark, with a network log. No other faults found.
