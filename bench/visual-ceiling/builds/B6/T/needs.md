# B6 needs: Tavola blocks

| Id | Need | Block that meets it |
|---|---|---|
| N01 | Cover with title, version and date | H1 + `description` + a bold line (version, date) |
| N02 | Contents list with links, current section marked | `:::toc` + the viewer contents panel (marks the current section) |
| N03 | Sticky side navigation on wide screens | Viewer contents panel (renderer) |
| N04 | Section cards in a grid on the welcome page | `:::grid{columns=4}` with linked `###` cards |
| N05 | Week schedule as a table or day cards | GFM table |
| N06 | Tool list with logos or icons | Bullet list with bold tool names; logos or icons: none |
| N07 | Callout for important rules, such as spend limits | Titled `[!IMPORTANT]` (spend over AUD 500) and `[!TIP]` (leave notice) |
| N08 | Collapsible FAQ items | `:::details[Question]` per item |
| N09 | Values set as large display type | `:::grid{columns=3}` with heading-only cards; display type: none |
| N10 | Brand colours and fonts | Theme `x-field` |
| N11 | Search within the handbook | none in the doc view (index exists for agents) |
| N12 | Copy link to a section | Heading ids give stable `#` links; a copy control: none |
| N13 | Dark mode | Theme `dark` context |
| N14 | Phone layout with a menu | Viewer "Contents" disclosure on narrow screens |
| N15 | Contact cards | `:::grid{columns=2}` with mail autolinks |
