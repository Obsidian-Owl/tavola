# B5 needs: Tavola blocks

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Title block with authors, lab and date | H1 + `description` + front matter `authors` + a bold byline line |
| N02 | Abstract set apart | Titled `[!NOTE]` callout "Abstract" |
| N03 | Display maths, typeset | none in v1: a ` ```math ` fence (reserved name) is a code block, typeset on GitHub only |
| N04 | Inline maths, typeset | none in v1: GitHub `` $`…`$ `` form, shown as code in Tavola |
| N05 | Results table with the best value in each column marked | GFM table, best values in bold |
| N06 | Multi-series line chart with a crossover annotation | `chart` type `line`, `series: model`, from `dataset` `results-by-length`; crossover annotation: none (in the description) |
| N07 | Line chart with a marked peak | `chart` type `line` with `labels`; peak marker: none |
| N08 | Numbered figure captions | Chart `title` "Figure 1. …" and `description` as the caption (manual numbers) |
| N09 | Numbered citations that link to references | Link `[[1]](#references)` to the References heading; no per-entry anchors |
| N10 | Footnotes or side notes in the margin | GFM footnote `[^alpha]`; margin placement: none |
| N11 | Section numbers and a contents list | Numbered headings (manual) + `:::toc` |
| N12 | Serif body type with a measured line length | Theme `x-tern` (serif fonts, `layout.doc-measure` 66) |
| N13 | Hover detail on chart marks | Renderer chart interaction |
| N14 | Toggle a series on and off in a chart | none (v1 has no legend filter) |
| N15 | Dark mode | Theme `dark` context |
| N16 | Phone layout | Renderer |
