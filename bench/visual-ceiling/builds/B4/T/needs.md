# B4 needs: Tavola blocks (deck)

The deck uses `deck.slide-level: 2`: the front matter gives the title slide, each `##` is one slide, and paragraphs go to the speaker notes.

| Id | Need | Block that meets it |
|---|---|---|
| N01 | 16:9 slides with keyboard paging | Deck view (1280×720 canvas, arrow keys); the SL-21 viewer has no deck view yet |
| N02 | Title slide with full-bleed image or gradient | Title slide from front matter `title` and `description`; full-bleed image or gradient: none |
| N03 | Statement slide with one big number | `kpi` block (`problem-numbers`, `pilot-proof`) |
| N04 | Product image with a device frame | Image asset `assets/lumen-tablet.jpg` (the frame is drawn in the image), with a `[!slide]` line: split layout |
| N05 | Three feature cards with icons | `:::grid{columns=3}` (three cells: columns layout); icons: none |
| N06 | Four-step process flow | `mermaid` flowchart LR `how-it-works-flow` |
| N07 | Before and after comparison with two big numbers | `kpi` tiles "Notes reopened, before" 39% and "after" 77% |
| N08 | Line chart of weekly search minutes | `chart` type `line` |
| N09 | Three pricing cards with one highlighted | `:::grid{columns=3}`; highlight: none (no card emphasis, and the brief names no plan to highlight) |
| N10 | Launch timeline with three dates | `mermaid` flowchart LR `launch-timeline` |
| N11 | Brand fonts and colours | Theme `x-lumen`, with `size.deck-title` 56 px |
| N12 | Slide transitions | none (v1 has no transitions) |
| N13 | Builds that reveal points one at a time | none (v1 has no step reveals) |
| N14 | Presenter notes | Paragraphs under each slide heading (deck placement rule) |
| N15 | Phone view of the slides | Deck view narrow-screen list (renderer) |
