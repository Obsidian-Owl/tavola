# Deck

Slide level L is `deck.slide-level`, default 2.

- The front matter `title` makes the title slide. An H1 that repeats it joins the title slide.
- A heading at level L starts a slide. A heading above level L with nothing to show starts a section slide.
- A heading at level L + 1 starts a cell. Cells choose the layout: one cell `focus`, two `split`, three `columns`, four `grid`.
- `***` ends a slide part and starts a continuation slide of the same slide.

What shows on a slide: lists, tables, block quotes without a marker, code, rich blocks and a paragraph with only an image. Paragraphs go to the notes.

Markers:

```markdown
## Three drivers

> [!layout columns]

### Price

- Up 4%

> [!notes-only]
>
> Mention the board vote.
```

- An empty marker block applies to its section only when it is the first block after the heading.
- `> [!layout NAME]` is an empty block directly after the slide heading. One for each slide.
- A marker block never holds a heading or another marker block.
- Use `> [!slide]` under a heading to put its paragraphs on the slide.
- Use `> [!doc-only]` for text that the deck leaves out, such as a method section.
