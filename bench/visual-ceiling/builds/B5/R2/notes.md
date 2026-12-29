# B5 R2 notes

Entry: `index.html`. One file with CSS and no script of any kind. `src/` holds the generator (`build.mjs`) and `style.css`; run `node src/build.mjs R2 index.html`. The generator reads fonts from `../R4/node_modules` at build time only. The output inlines everything: Source Serif 4 and Inter (latin subsets, base64 woff2), STIX Two Math for MathML, and inline SVG charts. It loads nothing from the network. About 1 MB, mostly the maths font.

## Needs met

| Id | Need | How |
|---|---|---|
| N01 | Title block | Kicker, display title, authors, lab, date; data-true crossover motif drawn from Figure 1 |
| N02 | Abstract set apart | Raised card with a gradient rule and a row of key numbers taken from the brief |
| N03 | Display maths | MathML typeset with an inlined STIX Two Math font, numbered (1) |
| N04 | Inline maths | MathML for the hybrid score, α = 0.35 and κ = 0.71 |
| N05 | Best value marked | Bold violet pill for best in column; underline for best single model; key in caption |
| N06 | Crossover annotation | Shaded band, ring and label "BM25 and Dense A cross between 4 and 5 words" |
| N07 | Marked peak | Ring, drop rule and label "Peak 0.633 at α = 0.35" |
| N08 | Numbered captions | Table 1, Figure 1, Figure 2 |
| N09 | Citations link | `[1]` links to `#ref-1`; `:target` flashes the reference; back link |
| N10 | Side notes | Tufte-style margin notes (note 1, reference [1], a 12-in-100 unit chart for the double-labelled share); inline on phones |
| N11 | Section numbers and contents | Numbered section badges; sticky contents rail at 1440 px |
| N12 | Serif body, measured line | Source Serif 4 at 19 px, 680 px measure (about 70 characters) |
| N13 | Hover detail | CSS-only tooltips on every chart point (hover and keyboard focus) |
| N14 | Toggle a series | Checkbox switches with `:has()`; hiding BM25 or Dense A also hides the crossover note |
| N15 | Dark mode | `prefers-color-scheme` palette |
| N16 | Phone layout | Single column, phone-sized chart variants, inline notes, 2×2 key numbers |

## Limits at this rung

- No script, so there is no manual theme switch, no active-section highlight and no linked view between table and chart.
- The y scale does not refit when a series is hidden.
- The contents list stays open on phones; a closed `details` would also close on desktop.
- Charts are drawn statically, with no entry animation, so full-page screenshots never show half-drawn lines. Only the hero motif animates on load.

## Clip path

All actions work at 1440 px. `#figure-1` exists; hover on `#f1-bm25-1` shows "BM25 0.588, nDCG@10 · 3–4 words, 2nd of 4 at this length · best single model". `#figure-2` exists; hover on `#f2-peak` shows "Hybrid · α = 0.35, 0.633, Peak nDCG@10". Clicking `#cite-1` scrolls to and highlights `#ref-1`. At 390 px the same actions work on `#f1-bm25-1-m` and `#f2-peak-m`.

## Content notes

- Figure 2 plots only the nine α values the brief gives. It does not invent the other 0.05 steps.
- Tooltip ranks ("2nd of 4 at this length") come from the table; no new numbers are added.

## Polish rounds

Shared with R3, since both come from one generator.

Round 1:
1. Hero motif too small and its labels unreadable. Enlarged it and its type.
2. "0.612 vs 0.574" wrapped in the key numbers. Gave that column more width and stopped the wrap.
3. Phone top bar wrapped "Tern Lab" and the date onto two lines. Kept the brand on one line and dropped the date there.
4. Phone byline wrapped with stray dashes. Put authors on their own line and removed the leading dash.
5. The κ unit chart floated into the Conclusion. Each section now clears its margin notes.
6. Figure 2 peak label collided with the 0.64 gridline. Added headroom and moved the label.
7. Figure caption rules were shorter than the figure. Made them full width and kept the text measured.
8. Phone switches wrapped "Hybrid" onto its own row. Put all four on one row.
9. Phone hero tick labels too small. Raised their size.
10. Top bar meta could overflow on narrow screens. Added ellipsis.

Round 2:
1. The 10×10 unit chart left a tall empty gap under Limits. Changed it to a 20×5 strip.
2. Reference rows had borders wider than the list rule. Fixed the alignment.
3. Chart labels crossed gridlines and the crossover rule. Gave them a paper-coloured halo.
4. On phones the abstract's margin note split the abstract. Hid it there; the marker links to the end note instead.
5. The abstract note marker was a dead `label`. Made it a link to the end note, with a back link.
6. Phone affiliation indent was overridden by a later rule. Fixed the order.
7. Top bar on phones showed a trailing "·". Moved the date and dot into one hidden span.
8. Phone switch text could wrap inside a chip. Stopped the wrap.
9. Hero tick labels still small on phones. Raised them again.
10. Toggle rules matched any element with that id. Scoped them to the checkbox inputs.

Round 3:
1. Phone hyphenation was heavy ("er-ror", "mod-els"). Turned it off on phones and limited it on desktop.
2. On phones the α = 0.4 hit area covered the peak, so hovering the peak showed 0.4. Made the phone hit areas smaller and put the peak on top.
3–10. Checked again at 1440 and 390 px, light and dark, plus the clip path and the switches. No other faults found that the rung can fix.
