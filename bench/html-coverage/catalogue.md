# SL-64 pattern catalogue

Fixed before the first page is coded (spec FR-006). Each pattern has one answer, decided here, not page by page.
A coder only decides whether a pattern is on a page and whether it carries content (FR-007):
without it, the reader loses a fact, an order or a relation. Fonts, colours, shadows and motion alone never count.
Colour counts only when colour alone carries a meaning that no text on the page gives.
Page chrome (header bar, footer, theme toggle, print button, a copy button on a code block) never counts.

Answers: `v1` = Tavola v1 on main can express it. `layout` = only with the U68 layout blocks.
`gap` = neither. `app` = needs author code.

| Id | Pattern | Seen if | Answer | Where |
|---|---|---|---|---|
| P01 | Text | Headings, paragraphs, lists, links, emphasis, quotes | v1 | format §2 |
| P02 | Static table | Rows and columns of values or text | v1 | format §2 (GFM table) |
| P03 | Code or diff block | Preformatted code, shell, config or a unified diff | v1 | format §2 (fenced code) |
| P04 | Sortable data table | A table whose rows the reader can reorder by a column | v1 | components §3 (`dataset`) |
| P05 | Chart of a v1 type | Bar, line, area, scatter, pie or donut chart of data | v1 | components §4 (`chart`) |
| P06 | Flowchart or sequence diagram | Boxes joined by arrows, or messages between participants, with no meaning in colour | v1 | components §5 (`mermaid`) |
| P07 | Note box of an alert kind | An untitled box that marks a note, tip, important point, warning or caution | v1 | format §2 (alerts) |
| P08 | Contents list | A list of links to the sections of the page | v1 | format §7 (ids), links |
| P09 | Slides | The page shows one slide at a time, or is laid out as slides | v1 | views-and-deck |
| P10 | Raster image | A PNG, JPEG, WebP, AVIF or GIF picture that carries content | v1 | packaging (assets) |
| P11 | Footnotes | Numbered notes or references at the end | v1 | format §2 |
| P12 | Task list | A list of items with check boxes that show state | v1 | format §2 (GFM) |
| P13 | Hover detail | Hover or focus on a chart mark or table cell shows its values | v1 | components §3, §4 |
| L01 | Columns or cards | Two or more blocks side by side that the reader compares, or a grid of cards | layout | U68 `grid`, `card` |
| L02 | Stat tiles | Large single numbers with a label, often with a change | layout | U68 `kpi` |
| L03 | Titled or toned box | A box with its own title, or a tone (such as risk or success) that the text needs | layout | U68 titled `callout` |
| L04 | Collapsible section | A section the reader opens and closes | layout | U68 collapsible section |
| X01 | Meaning in diagram colour | Colour or style of nodes or paths in a diagram carries a meaning | gap | mermaid subset §2 rejects `style`, `classDef` |
| X02 | Other diagram type | Class, state, entity, timeline, Gantt, mind map, architecture, tree, or a hand-drawn box diagram that is not a flowchart | gap | mermaid subset: flowchart and sequence only |
| X03 | Other chart type | Heat map, sparkline, Gantt bars, radar, Sankey, tree map, gauge or progress bar that shows a value | gap | components §4: six types |
| X04 | Drawing | An SVG or CSS drawing, illustration or figure that is not a chart or a diagram | gap | SVG is not an asset type |
| X05 | Tabs | Panels where one tab shows at a time | gap | `tabs` stays later (U68) |
| X06 | Line notes | Notes tied to lines of code or a diff, in the margin or between lines | gap | no anchor to a code line |
| X07 | Table filter | A search box or filter controls that hide rows | gap | components §3: sort only |
| X08 | Visual specimen | Colour swatches, type scales, spacing or UI components shown as the content itself | gap | authors do not style blocks |
| X09 | Maths | Formulas set as maths | gap | `math` is reserved |
| X10 | Detail on click | Clicking a part of a diagram or chart opens a panel with its own detail, one part at a time | gap | no link from a diagram node to content. Added while coding G07 (FR-006). |
| A01 | Controls | Sliders, toggles, inputs or selects that change what the page shows or computes | app | no author code |
| A02 | Editing | Drag and drop, reorder, text editing or state that the reader changes | app | no author code |
| A03 | Simulation | An animation or model that the reader drives or that runs from code | app | no author code |
| A04 | Output builder | A button that builds text, a prompt or a file from the reader's choices | app | no author code |

Bins (FR-008), first match wins:
1. `app`: the page's main use needs an A pattern. A page with an A pattern that is not its main use is `mixed`, and is binned by its other patterns.
2. `v1 now`: every counted pattern is v1.
3. `v1 with layout blocks`: every counted pattern is v1 or layout.
4. `document with a gap`: at least one counted gap pattern.

A pattern met while coding that fits no row joins this table with a note, and the coder checks every earlier page for it.
