# Doc and deck views from one source, theming, and export pipelines

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../../architecture/README.md). See [the archive index](../../README.md).


Scope note: state of tools as of 10 December 2026. Release dates marked "npm registry" or "PyPI" were read from the package registries' publish timestamps on that date. Findings marked "(via search snippet)" come from search-engine extracts of the cited page rather than a full fetch, because the page blocked fetching or was not fetched; treat them as slightly weaker evidence.

## 1. How do text-to-slides tools split content into slides, and decide what goes on a slide versus in speaker notes?

### Takeaway
Nearly every Markdown slide tool splits slides on a thematic break (`---`), and several can also split on headings (Pandoc/Quarto by "slide level", Marp's `headingDivider`, Deckset's `slide-dividers`). For notes there are two opposite models. In the dominant "notes-out" model, everything is on the slide unless marked as a note (`::: notes`, HTML comments, `^`, `???`, `Note:`). In iA Presenter's "slide-in" model, the document is the script: all body text is spoken by default, and only tab-indented text appears on the slide. AI tools (Gamma) instead use a "card" model that can render the same content as a presentation, document or web page. Tome's presentation product shut down in April 2025.

### Cited Findings

**Summary table of slide-break, notes, build and layout syntax**

| Tool (status Dec 2026) | Slide break | Speaker notes | Incremental builds | Layout hints | Source |
|---|---|---|---|---|---|
| Marpit / Marp (CLI 4.5.1, Sep 2026) | `---` (also `___`, `***`, `- - -`); optional `headingDivider` directive | HTML comments that are not directives | `*` bullets and `1)` ordered lists become "fragmented lists" | Directives (`class`, `backgroundImage`, `paginate`, `header`, `footer`), scoped `<style>` | [Marpit Markdown](https://github.com/marp-team/marpit/blob/main/docs/markdown.md), [Directives](https://github.com/marp-team/marpit/blob/main/docs/directives.md), [Usage](https://github.com/marp-team/marpit/blob/main/docs/usage.md), [npm](https://www.npmjs.com/package/@marp-team/marp-cli) |
| reveal.js Markdown (6.0.2, Sep 2026) | Regex, default `^\r?\n---\r?\n$`; vertical slides via `data-separator-vertical` (off by default) | Text after `Note:` / `Notes:` (default regex `notes?:`) | `<!-- .element: class="fragment" -->` | `<!-- .slide: data-background="#ff0000" -->` | [revealjs.com/markdown](https://revealjs.com/markdown/), [npm](https://www.npmjs.com/package/reveal.js) |
| Slidev (53.2.1, Nov 2026) | `---` padded with blank lines | Comment blocks at the end of a slide | Click steps (exported as one page or slide per step) | Per-slide frontmatter `layout:`, `class:`; Vue components | [sli.dev syntax](https://sli.dev/guide/syntax), [sli.dev exporting](https://sli.dev/guide/exporting) |
| Deckset (macOS app) | `---`, or `slide-dividers: #, ##` to split at headings | Paragraphs starting with `^` | `build-lists: true / notFirst`, per slide `[.build-lists: true]` | `[.column]`, image modifiers `left`, `right`, `fit`, `inline`, `[.background-color: …]` | [Deckset Markdown docs](https://docs.deckset.com/markdownDocumentation.html) |
| iA Presenter | `---` | All plain paragraphs are spoken by default; tab-prefixed text appears on the slide; `//` lines are private comments | Not documented in pages reviewed | Automatic layout from content "cells", plus a picker with 18 layouts | [iA Markdown guide](https://ia.net/presenter/support/basics/markdown), [iA Layouts](https://ia.net/presenter/support/visuals/layouts) |
| Pandoc | Headings at the "slide level", and `---` | `::: notes` (reveal.js, pptx, beamer) | `-i`, `::: incremental`, `. . .` pauses (pauses not implemented for pptx) | `:::: columns`; pptx layouts chosen automatically | [Pandoc manual: Slide shows](https://pandoc.org/MANUAL.html#slide-shows) |
| Quarto (1.9.x) | `##` slides, `#` section slides, `---` untitled slides; `slide-level` option | `::: {.notes}` | `incremental: true`, `::: {.incremental}`, `. . .` | `:::: {.columns}`, `{.smaller}`, `{.scrollable}`, `::: aside`, background attributes | [Quarto Revealjs](https://quarto.org/docs/presentations/revealjs/), [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html) |
| remark.js | `---`; `--` continues the slide incrementally | `???` | `--` incremental slides | `class: center, middle`, `layout: true` templates, `.class[…]` spans | [remark wiki: Markdown](https://github.com/gnab/remark/wiki/Markdown) |
| MDX Deck (last release 4.1.1, Mar 2020; dormant) | `---` | `<Notes>` component | `<Steps>` component | React layout components | [mdx-deck README on npm](https://www.npmjs.com/package/mdx-deck) |
| Spectacle (10.2.4, Oct 2026) | `---` in Markdown files, plus a JSON object defining each slide's layout | Not found | Not found | JSON layout configuration | [Spectacle Markdown slide layouts](https://commerce.nearform.com/open-source/spectacle/docs/md-slide-layouts) (via search snippet), [npm](https://www.npmjs.com/package/spectacle) |
| Obsidian Advanced Slides (reveal.js-based) | `---` horizontal, `--` vertical (both configurable) | `note:` (configurable `notesSeparator`) | `+` or `)` list markers; `<!-- element class="fragment" -->` | `<split even gap="3">`, `<grid drag="w h" drop="x y">`, `<!-- .slide: style=… -->` | [Slides](https://mszturc.github.io/obsidian-advanced-slides/extend-syntax/slides/), [Speaker notes](https://mszturc.github.io/obsidian-advanced-slides/extend-syntax/speakernotes/), [Fragmented lists](https://mszturc.github.io/obsidian-advanced-slides/extend-syntax/fragmentedlists/), [Split](https://mszturc.github.io/obsidian-advanced-slides/layout/split/), [Grid](https://mszturc.github.io/obsidian-advanced-slides/layout/grid/) |
| Gamma (AI, API) | "Cards": `cardSplit: inputTextBreaks` splits on `\n---\n`; `cardSplit: auto` lets the model pick, guided by `numCards` | Not documented in the API parameters | n/a | AI-chosen; `format` and `cardOptions.dimensions` | [Gamma Generate API parameters](https://developers.gamma.app/docs/generate-api-parameters-explained) |

**Marp / Marpit**
- Marpit splits pages on a horizontal rule. Its docs warn that "An empty line may be required before the dash ruler by the spec of CommonMark", and that `___`, `***` or `- - -` can be used instead. In CommonMark, `---` directly under a paragraph line makes a setext heading. — [Marpit Markdown](https://github.com/marp-team/marpit/blob/main/docs/markdown.md)
- Design goal: "Marpit Markdown syntax focuses on compatibility with commonly Markdown documents. It means the result of rendering keeps looking nice even if you open the Marpit Markdown in a general Markdown editor." — [Marpit Markdown](https://github.com/marp-team/marpit/blob/main/docs/markdown.md)
- Directives are YAML, written either in HTML comments or front matter. Global directives (`theme`, `style`, `headingDivider`, `lang`) apply to the whole deck. Local directives (`paginate`, `header`, `footer`, `class`, `backgroundColor`, `backgroundImage`, `color`, …) apply to the current slide and all later ones. An underscore prefix (`_backgroundColor`) makes a "spot directive" that applies to the current slide only. — [Marpit Directives](https://github.com/marp-team/marpit/blob/main/docs/directives.md)
- `headingDivider` inserts slide breaks before headings. A number applies to that level and above (`2` splits on `#` and `##`); an array applies only to the listed levels. — [Marpit Directives](https://github.com/marp-team/marpit/blob/main/docs/directives.md)

```markdown
<!-- headingDivider: 2 -->
# 1st page
The content of 1st page
## 2nd page
### The content of 2nd page
```

- Presenter notes: "Marpit can collect HTML comments written in Markdown while rendering, except directives". The `comments` result is a two-dimensional array of comments per slide. — [Marpit Usage](https://github.com/marp-team/marpit/blob/main/docs/usage.md)
- Fragmented lists: `*` bullets and `1)` ordered markers become fragments. "Fragmented list does not change DOM structure and appearances. It relies on a behavior of the integrated app whether actually treats the rendered list as fragments." — [Marpit fragmented list](https://github.com/marp-team/marpit/blob/main/docs/fragmented-list.md)

**reveal.js Markdown**
- Slides live in `<section data-markdown>`, either inline in a `<textarea data-template>` or from an external file. The separators are regexes: `data-separator` defaults to `^\r?\n---\r?\n$`, `data-separator-vertical` is disabled by default, and `data-separator-notes` defaults to `notes?:`. "The syntax is sensitive to indentation and line breaks." — [revealjs.com/markdown](https://revealjs.com/markdown/)
- Attributes are attached with HTML comments, for example `- Item 1 <!-- .element: class="fragment" data-fragment-index="2" -->` and `<!-- .slide: data-background="#ff0000" -->`. — [revealjs.com/markdown](https://revealjs.com/markdown/)

**Slidev** (a Vue application)
- "Use `---` padded with a new line to separate your slides". The first front-matter block is "headmatter" for the whole deck; later blocks are per-slide front matter, e.g. `layout: center`, `background: /background-1.png`, `class: text-white`. — [sli.dev syntax](https://sli.dev/guide/syntax)
- "The comment blocks at the end of each slide are treated as the note of the slide". A comment that is not at the end of a slide is not a note. — [sli.dev syntax](https://sli.dev/guide/syntax)
- Slides can contain arbitrary HTML and Vue components ("Use UnoCSS classes and Vue components to style and enrich your slides", e.g. `<Tweet id="..." />`). This means a Slidev deck is code that the viewer executes. — [sli.dev syntax](https://sli.dev/guide/syntax)

**Deckset**
- "Separate slides in the text with `---`". The global command `slide-dividers: #, ##, ###, ####` starts a new slide at each heading of those levels instead. Paragraphs beginning with `^` are presenter notes. — [Deckset docs](https://docs.deckset.com/markdownDocumentation.html)
- Deckset "will automatically scale the notes down to fit onto the presenter display", and `build-lists` affects only Presenter and Rehearsal modes. — [Deckset presenter notes](https://docs.deckset.com/English.lproj/Presenting/presenter-notes.html), [Deckset configuration commands](https://docs.decksetapp.com/English.lproj/Customization/01-configuration-commands.html) (via search snippet)

```markdown
# My slide title
^ This is a presenter note.

[.column]
# First column
[.column]
# Second column.
```

**iA Presenter** (key precedent: the document is the script)
- Visibility rule: "By default, iA Presenter keeps normal paragraphs as spoken text in your presentation." Text prefixed with a tab appears on the slide: — [iA Markdown guide](https://ia.net/presenter/support/basics/markdown)

```
You say this.
⇥Your audience reads this.
```

- The tab rule extends to lists (`⇥- Green`, `⇥1. Red`), blockquotes and definition lists. Without the tab prefix they are spoken text. Slides are separated with `---`. — [iA Markdown guide](https://ia.net/presenter/support/basics/markdown)
- Lines starting with `//` are "a comment that only you can see". "Footnotes are grouped at the end of a slide and are visible only if the layout allows them." — [iA Markdown guide](https://ia.net/presenter/support/basics/markdown)
- Compatibility cost: "Indented code blocks are not supported", because a leading tab means "visible on slide" rather than CommonMark's indented code block. A single Return starts a new paragraph by default, which departs from CommonMark; a setting changes this. — [iA Markdown guide](https://ia.net/presenter/support/basics/markdown), [iA Settings (Mac)](https://ia.net/presenter/support/basics/settings/settings-mac)
- Headings act as titles: "H1 for a cover, H2 for a centered section title, and H3 or H4 for subsections". A "kicker" (a small headline above a title) is made with a tab. Captions are an H4 in the same cell as an image. The Layouts page also says "a paragraph that starts with a tab moves from the speaker notes to the slide". — [iA Layouts](https://ia.net/presenter/support/visuals/layouts) (paraphrased by the fetch tool)
- Philosophy (article dated 12 July 2022): "Great presentations are really great stories"; "Start with your script, import or paste an existing text"; "The script discerns what is said and what is shown"; the teleprompter shows "Just our story, in big, bold type, that's easy to read and easy to scroll." — [iA: How can we make presentations better?](https://ia.net/topics/how-can-we-make-presentations-better)
- Presenter settings include "Warn on empty slides with speaker notes" ("Layouts designed to work without content are exempt") and "Focus on current speaker note", which dims surrounding notes in the teleprompter. — [iA Settings (Mac)](https://ia.net/presenter/support/basics/settings/settings-mac)

**Pandoc and Quarto**
- Pandoc's default slide level is "the highest heading level in the hierarchy that is followed immediately by content". A horizontal rule always starts a new slide. Headings below the slide level become headings within a slide (in beamer, blocks). Headings above it become title or section slides. A title page is built from the document's title block. `--slide-level 0` disables heading splits, so only rules split slides. — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows)
- Speaker notes (`::: notes`) are supported for reveal.js, PowerPoint and beamer, and a `notes` metadata field supplies notes for the pptx title slide. "Other slide formats don't show notes". — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows)
- In Quarto, `##` creates slides, `#` creates title or section slides, and `---` creates slides without titles. Speaker notes use `::: {.notes}`. Notes "can't rely on external dependencies", so a Mermaid diagram in notes must be embedded as SVG or PNG. — [Quarto Revealjs](https://quarto.org/docs/presentations/revealjs/)

```markdown
## Slide with speaker notes
Slide content
::: {.notes}
Speaker notes go here.
:::
```

**remark.js, MDX Deck, Spectacle, Obsidian Advanced Slides**
- remark: `---` starts a new slide. `--` (with blank lines around it) starts an incremental slide that inherits the previous content. `???` separates content from presenter notes, and notes can follow each increment. `[//]: # (comment)` comments are hidden from the page source, unlike HTML comments. — [remark wiki](https://github.com/gnab/remark/wiki/Markdown)
- MDX Deck: "Create an MDX file and separate each slide with `---`". "MDX uses Markdown syntax and can render React components inline with JSX". It ships `Notes`, `Head`, `Header`, `Footer` and `Steps` components, and third-party add-ons provide "Runnable code playgrounds". The last npm release is 4.1.1 (12 March 2020). — [mdx-deck README (npm)](https://www.npmjs.com/package/mdx-deck)
- Obsidian Advanced Slides: horizontal slides are three dashes surrounded by blank lines, and vertical slides are two dashes. Speaker notes start at `note:` ("Only the speaker might see this text"). Fragmented lists use `+` or `)`. It exports "as PDF Documents or as HTML Presentations". — [Advanced Slides docs](https://mszturc.github.io/obsidian-advanced-slides/extend-syntax/slides/), [Speaker notes](https://mszturc.github.io/obsidian-advanced-slides/extend-syntax/speakernotes/), [README](https://github.com/MSzturc/obsidian-advanced-slides)

**AI deck tools: Gamma, Tome, Pitch**
- Gamma's Generate API takes `inputText` and a `format` of `presentation` (default), `document`, `social` or `webpage`, so one content model is rendered as several artefact types. `textMode` is `generate`, `condense` or `preserve` ("keeps the exact text, possibly adding structure such as headings"). `cardSplit: inputTextBreaks` splits at `\n---\n` and ignores `numCards`; `cardSplit: auto` (the default) ignores the breaks and uses `numCards` (default 10). — [Gamma API parameters](https://developers.gamma.app/docs/generate-api-parameters-explained)
- Gamma's guides describe the card model: "By default, Gamma uses fluid card sizes that expand based on the content". Fixed card sizes are available "if you need traditional slide dimensions for export". Import creates "one card per slide from PowerPoint or Google Slides and one card per heading from documents". — [Gamma card-system guide](https://gamma.app/explore/content/guides/how-gamma-maps-content-directly-to-slides-using-its-card-system) (via search snippet; direct fetch returned HTTP 403)
- Tome's presentation product (Tome Slides) shut down on 30 April 2025, and the founders rebuilt the company as Lightfield, an AI-native CRM. Secondary sources disagree on Tome's user count (20 million per VentureBeat, 25 million per SaaStr) and on whether AngelList acquired the Tome brand. — [yespress.io/tome](https://yespress.io/tome), [VentureBeat](https://venturebeat.com/ai/tomes-founders-ditch-viral-presentation-app-with-20m-users-to-build-ai), [SaaStr](https://www.saastr.com/saastr-ai-app-of-the-week-lightfield-the-ai-native-crm-that-killed-tomes-25-million-users-to-build-something-better/) (via search snippets)
- Pitch: no pivot news found. Pitch imports PPTX and exports to PPTX or PDF; its help pages note that videos become thumbnails and that "charts may look different" in the PowerPoint export. — [Pitch PPT export](https://www.pitch.com/integrations/ppt-export), [Pitch help: export](https://help.pitch.com/en/articles/8534566-export-a-presentation) (via search snippets)

**Outline modes (classic slide apps)**
- Keynote: "Outline view shows a text outline of the content of your slides (the slide title and bullet-point text) in the left sidebar". Apple suggests it for "creating text-rich presentations or an initial draft". Dragging bullets reorders or re-indents them. — [Apple Keynote guide](https://support.apple.com/guide/keynote/tanae4979928/mac) (via search snippet)
- PowerPoint's Outline view is a pane showing the titles and main text of each slide, where slides can be reordered and edited. — [Microsoft: Outline view](https://support.microsoft.com/en-us/powerpoint/create-and-print-a-presentation-in-outline-view) (via search snippet)
- Google Slides: no outline view was found. One commentator argues Google built "Gemini in Slides" rather than an outline-to-deck feature (opinion). — [Substack (opinion)](https://obviouslyandy.substack.com/p/google-cant-turn-an-outline-into)

### Inferences
- `---` is the near-universal slide break, but in a document view it is also a meaningful thematic break. Tools that use it accept that the doc view shows horizontal rules where slide breaks are, and authors must leave a blank line before it to avoid a setext heading.
- Heading-derived slides (Pandoc's slide-level rule, Marp `headingDivider`, Deckset `slide-dividers`) are what let an ordinary Markdown document become a deck with no extra markup, which fits "any Markdown file is valid".
- The "notes-out" model puts the speaker script in hidden markup (HTML comments in Marp, `::: notes`). That suits a deck-first author but hides the narrative from a document reader. iA's "slide-in" model makes the full prose the document and the slide a projection of marked fragments, which is conceptually closest to "doc and deck from one file". However, iA's marker (a leading tab) breaks CommonMark, since indented code blocks are unsupported.
- Outline modes (Keynote, PowerPoint) define a slide's text as title plus a bullet hierarchy. This is the same structure that heading-plus-list Markdown produces, and it maps directly onto PPTX title and body placeholders.
- Tools that execute code (Slidev with Vue, MDX Deck with JSX and runnable playgrounds) show what Tavola's safety principle rules out. Marp is the closest safe precedent (see question 5 for its HTML allowlist).

### Gaps
- iA Presenter's incremental-build syntax and its exact rules for heading visibility (whether headings are always on slides without a tab) were not stated explicitly in the pages reviewed. The layouts page implies headings are titles.
- Spectacle's notes syntax for Markdown slides was not found.
- Tome's content model (pages and tiles) can no longer be checked from primary sources because the product and its help centre are gone.
- Gamma's handling of speaker notes in its card model and API was not documented in the parameters page.

## 2. How do single-source systems handle doc-only or deck-only content, slide titles from headings, layout hints, incremental builds and overflow?

### Takeaway
Explicit conditional content exists in Quarto (`.content-visible` / `.content-hidden` with `when-format` / `unless-format`) and LaTeX beamer's article mode (`\mode<article>` / `\mode<presentation>`); most slide tools only have "notes" as their hidden channel. Slide titles derive from headings by a slide-level rule. Layout is either chosen automatically from content structure (iA Presenter's "cells"; Pandoc's pptx layout rules) or hinted with a small set of tokens such as columns, image position and background. Overflow is handled mostly by shrinking (Marp, Deckset, iA, PowerPoint) or scrolling (Quarto `.scrollable`). True auto-splitting is rare.

### Cited Findings

**Doc-only and deck-only content**
- Quarto conditional content: — [Quarto conditional content](https://quarto.org/docs/authoring/conditional.html)

```markdown
::: {.content-visible when-format="revealjs"}
Will only appear in Reveal.js and not in HTML or other formats.
:::

::: {.content-hidden unless-format="pdf"}
Will only appear in PDF.
:::

Some text [in HTML.]{.content-visible when-format="html"}
```

- Pitfall: Quarto's `html` format alias includes `revealjs` (with `html*`, `epub*`, `dashboard`, `email`). The docs' own example of `when-format="html" unless-format="revealjs"` is captioned "Will only appear in HTML and not in Reveal.js, but actually it appears." These classes "control display only" and do not stop wrapped code from running. Matching on metadata uses `unless-meta` / `when-meta`. — [Quarto conditional content](https://quarto.org/docs/authoring/conditional.html)
- LaTeX beamer article mode: the article version is produced by using the `article` class (or another class) with the `beamerarticle` package, which "defines virtually all of beamer's commands in a way that is sensible for the article mode". `\mode<article>` and `\mode<presentation>` restrict content to one output. The `beamerswitch` package builds article, handout and slides from one source by job-name suffix. — [Beamer user guide, non-presentation chapter (CTAN)](https://ctan.math.washington.edu/tex-archive/macros/latex/contrib/beamer/doc/beamerug-nonpresentation.tex), [beamerswitch (CTAN)](https://ctan.org/tex-archive/macros/latex/contrib/beamer-contrib/beamerswitch/) (via search snippets)
- Org-mode documents a "dual format" workflow that produces slides and an article-style handout from one Org source. — [Worg: beamer dual format](https://orgmode.org/worg/exporters/beamer/beamer-dual-format.html) (via search snippet)
- iA Presenter's model is inherently dual: untabbed prose is the presenter's script (teleprompter), and tabbed fragments are the slides. Its Markdown export writes "Slides and Speaker Notes … just as you wrote them in the Editor". — [iA Markdown guide](https://ia.net/presenter/support/basics/markdown), [iA Export](https://ia.net/presenter/support/action/export)

**Slide titles from headings**
- Pandoc: headings at the slide level start slides and become their titles. Headings above become title or section slides. Non-slide content under a section heading goes on the title slide (HTML) or on a following slide with the same title (beamer). — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows)
- Quarto pptx uses the `Section Header` layout for headings above the slide level and the `Title Slide` layout, filled from `title`, `author` and `date`, for the first slide. — [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html)

**Layout hints and automatic layout choice**
- Pandoc and Quarto pptx choose a layout from content: `Title Slide` (first slide); `Section Header` (headings above slide level); `Two Content` (a `columns` div with two or more columns); `Comparison` (as Two Content, but a column mixes text with an image or table); `Content with Caption` (text followed by non-text); `Blank` (only notes); `Title and Content` (everything else). Column widths "don't currently work for PowerPoint". — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows), [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html)

```markdown
:::: {.columns}
::: {.column width="40%"}
Left column
:::
::: {.column width="60%"}
Right column
:::
::::
```

- iA Presenter: "Presenter analyzes your slides' contents and chooses the best layout for you". It considers the number of visual blocks, the graphic type in each block, the first heading level of each block and their order. Blank lines separate content into "cells"; items in one cell stack, and separate cells sit side by side on landscape slides and stack on portrait slides. Three or more cells usually form a grid. "In general, the more you spread content across different cells in a slide, the better the layout will be." A layout picker offers 18 layouts as an override. — [iA Layouts](https://ia.net/presenter/support/visuals/layouts)
- Deckset uses keyword hints rather than layout names: `![left alt(...)](../../../../research_notes/Tavola%20file%20format%20design%20research/image1.jpg)` for split slides, `![fit decorative](../../../../research_notes/Tavola%20file%20format%20design%20research/...)` for fitted backgrounds, `![inline 50% ...]`, and `[.column: width(3)]` for uneven columns. — [Deckset docs](https://docs.deckset.com/markdownDocumentation.html)
- Obsidian Advanced Slides uses HTML-like layout components: `<split even gap="3">` and `<grid drag="width height" drop="x y">`, with percentage coordinates by default. — [Split](https://mszturc.github.io/obsidian-advanced-slides/layout/split/), [Grid](https://mszturc.github.io/obsidian-advanced-slides/layout/grid/)
- Quarto revealjs: `::: aside` (small text at the bottom), `::: footer`, background attributes on headings (`## Slide Title {background-color="aquamarine"}`), and `background-image`, `background-video` and `background-iframe` (with `background-interactive`). — [Quarto Revealjs](https://quarto.org/docs/presentations/revealjs/)
- remark uses slide properties (`class: center, middle`), `layout: true` template slides and `template:` inheritance. — [remark wiki](https://github.com/gnab/remark/wiki/Markdown)

**Incremental builds**
- Pandoc and Quarto: `incremental: true` (or `-i`) makes all lists incremental, and a `::: incremental` / `::: nonincremental` div overrides one list. A `. . .` paragraph inserts a pause; Pandoc notes "This is not yet implemented for PowerPoint output", while Quarto's pptx docs do document incremental lists. — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows), [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html)
- Marp marks fragments with list markers (`*`, `1)`) and leaves the stepping behaviour to the integrating app. Obsidian Advanced Slides uses `+` and `)`. Deckset's `build-lists: notFirst` always shows the first item. — [Marpit fragmented list](https://github.com/marp-team/marpit/blob/main/docs/fragmented-list.md), [Advanced Slides fragmented lists](https://mszturc.github.io/obsidian-advanced-slides/extend-syntax/fragmentedlists/), [Deckset docs](https://docs.deckset.com/markdownDocumentation.html)
- Exports handle builds in different ways. reveal.js PDF prints each fragment step as its own page by default (`pdfSeparateFragments: false` collapses them). Slidev's PPTX export writes "one slide per click step" by default. — [reveal.js PDF export](https://revealjs.com/pdf-export/), [sli.dev exporting](https://sli.dev/guide/exporting)

**Overflow (too much content for a slide)**
- Marp Core uses a fitting header (`# <!-- fit --> Fitting header`) and auto-shrinks code and KaTeX blocks, but "Auto scaling is only horizontal. Content may still overflow the bottom of a slide." — [Marp Core Markdown features](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md)
- Deckset: `autoscale: true` ("auto-scale paragraph text, lists, and other body content down to fit onto the slide"), `# [fit]` headings and `fit-header: #, ##`. "Deckset scales code blocks to fit automatically". — [Deckset docs](https://docs.deckset.com/markdownDocumentation.html)
- iA Presenter has the setting "Reduce text size to fit in slide: Shrink text when needed to fit the slide." — [iA Settings (Mac)](https://ia.net/presenter/support/basics/settings/settings-mac)
- Quarto: `{.smaller}` reduces the typeface and `{.scrollable}` makes overflowing content scrollable, with global equivalents `smaller: true` and `scrollable: true`. Images may not appear on scrollable slides unless `auto-stretch: false` is set. — [Quarto Revealjs](https://quarto.org/docs/presentations/revealjs/)
- reveal.js PDF export: "Slides too tall for one page expand onto multiple pages", capped by `pdfMaxPagesPerSlide`. — [reveal.js PDF export](https://revealjs.com/pdf-export/)
- PowerPoint AutoFit (body placeholders only) offers shrink-on-overflow, "Split Text Between Two Slides" (creates a new slide with the same title and divides the text roughly evenly) and "Continue on a New Slide". A Microsoft Q&A community answer (October 2025) claims the split option is gone from current Microsoft 365 builds, and another says shrink is limited to about 4 pt before text overflows. Neither claim is confirmed by official documentation, and the support article still lists the option. — [Microsoft support: split body text](https://support.microsoft.com/en-us/office/split-body-text-between-two-slides-2326815d-04d6-4587-83e7-99f38cbeed27); Q&A claims via search snippet: [learn.microsoft.com answer](https://learn.microsoft.com/en-us/answers/a/12287662), [learn.microsoft.com answer](https://learn.microsoft.com/en-us/answers/a/11311704)
- Pandoc passes beamer frame attributes such as `{.allowframebreaks}` through to beamer frames. — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows)
- Gamma avoids overflow in its web view because "fluid" cards "expand based on the content". On PowerPoint export "the system translates the fluid card structure into fixed horizontal slides". — [Gamma card-system guide](https://gamma.app/explore/content/guides/how-gamma-maps-content-directly-to-slides-using-its-card-system) (via search snippet)

### Inferences
- Only Quarto and beamer offer a general "show only in view X" mechanism. Quarto's alias pitfall (`html` includes `revealjs`) suggests Tavola needs view names that are disjoint and few (for example "doc" and "deck", plus perhaps "print"), not output-format names.
- Automatic layout from structure (iA cells; Pandoc's content-based pptx choice) matches Tavola's "authors never write layout code". Pandoc's seven PowerPoint layout names give a ready mapping target for PPTX export with corporate templates.
- Shrinking is the most common overflow strategy, but it degrades legibility and is often horizontal-only (Marp). Auto-split is rare and fragile (PowerPoint's option is reportedly being removed). For agent-written content, a validator warning ("slide 7 has about 140 words; the deck layout fits about 60") may serve better than silent shrinking. This is consistent with Tavola's "check before sharing" feature.
- Incremental builds multiply pages and slides in static exports (one page per fragment in reveal.js PDF, one slide per click in Slidev PPTX). Tavola should decide whether builds are exported as steps or collapsed.

### Gaps
- iA Presenter's exact overflow behaviour when "Reduce text size" is off (whether it warns, clips or overflows) was not documented in the pages reviewed.
- No primary source confirmed beamer's `allowframebreaks` semantics in this pass. It is commonly described as splitting an overflowing frame across several slides.
- No tool found offers deterministic auto-splitting of an over-long Markdown section into several slides with repeated titles, other than PowerPoint's placeholder-level option and beamer frame breaks.

## 3. Responsive reading on any device versus presentation constraints

### Takeaway
There are three approaches. Fixed-canvas decks (reveal.js 960×700, Marp 1280×720 or 960×720, PPTX) are scaled uniformly; this gives export fidelity but tiny type on phones. Responsive decks (iA Presenter by default; Gamma's "fluid" cards) re-lay out per device but must be converted to fixed slides for export. reveal.js 5.0's "scroll view" is a hybrid that turns a fixed-canvas deck into a scrollable page and activates automatically at mobile widths.

### Cited Findings
- reveal.js: presentations have a "normal" authoring size (default `width` 960, `height` 700) and are scaled uniformly to fit any viewport, keeping aspect ratio and layout. Margin defaults to 0.04, with `minScale` 0.2 and `maxScale` 2.0. `disableLayout: true` turns off scaling so that "you handle responsive styling yourself". — [reveal.js presentation size](https://revealjs.com/presentation-size/)
- reveal.js scroll view (since 5.0; reveal.js 5.0.0 was published 27 October 2023 per the npm registry): it "displays a reveal.js presentation as a scrollable page" with fragments still working. It is activated by `view: 'scroll'` or `?view=scroll`, and "turns on automatically when the viewport reaches mobile widths" via `scrollActivationWidth`. `scrollSnap` and `scrollProgress` control snapping and the progress bar. The experimental `scrollLayout: 'compact'` sizes each slide to the viewport width. — [reveal.js scroll view](https://revealjs.com/scroll-view/), [npm](https://www.npmjs.com/package/reveal.js)
- reveal.js 6.0.0 (published 11 March 2026) is mainly a tooling release: Vite build, a new `@revealjs/react` package, `.mjs` builds, and the Multiplex and Notes Server plugins moved out of core. — [reveal.js upgrading guide](https://revealjs.com/upgrading/) (via search snippet), [npm](https://www.npmjs.com/package/reveal.js)
- Marp themes set one fixed size in absolute units (default 1280×720 px). Marp Core's built-in themes provide `16:9` (1280×720, default) and `4:3` (960×720) presets, selected with the `size` directive. Marp Core enables "inline SVG slide" by default, which it uses for scaling. — [Marpit theme CSS](https://github.com/marp-team/marpit/blob/main/docs/theme-css.md), [Marp Core Markdown features](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md)
- iA Presenter: "your presentation automatically adapts to different screens, projector ratios, Zoom windows, tablets, and phones". The default layout setting is "Responsive: Adapt slides to the presentation screen", and the alternative is "Fixed aspect ratio: Use Regular 4:3, Wide 16:9, Mobile 9:16, Portrait 4:5, or Square 1:1". Cells sit side by side on landscape slides and stack on portrait slides. — [iA Layouts](https://ia.net/presenter/support/visuals/layouts), [iA Settings (Mac)](https://ia.net/presenter/support/basics/settings/settings-mac)
- iA's rationale (2022): "PowerPoint still forces us to obey strict resolutions and aspect ratios"; "A device-independent, flexible, mobile-friendly design format is what you want in 2022"; "If you get a presentation on your phone, you should be able to read it like an email." — [iA: How can we make presentations better?](https://ia.net/topics/how-can-we-make-presentations-better)
- Gamma's API exposes per-format dimensions. `presentation` takes `fluid` (default), `16x9` or `4x3`. `document` takes `fluid` (default), `pageless`, `letter` or `a4`. `social` takes `1x1`, `4x5` (default) or `9x16`. `webpage` has no dimensions. — [Gamma API parameters](https://developers.gamma.app/docs/generate-api-parameters-explained)
- PPTX fixes slide size in the presentation part (`<p:sldSz cx="9144000" cy="6858000" type="screen4x3" />` in Microsoft's minimal example). — [Microsoft Learn: Structure of a PresentationML document](https://learn.microsoft.com/en-us/office/open-xml/presentation/structure-of-a-presentationml-document)
- Quarto revealjs offers `.scrollable` slides as a per-slide escape from the fixed canvas. — [Quarto Revealjs](https://quarto.org/docs/presentations/revealjs/)

### Inferences
- A fixed logical canvas (16:9) for the deck view keeps PDF and PPTX exports faithful and predictable, and reveal.js shows it can still degrade gracefully on phones by switching to a scroll view. For Tavola, the "doc" view is the natural phone experience, so the deck view may not need to be fully responsive. This is a design choice for the architecture phase.
- Fully responsive slides (iA, Gamma fluid) optimise live viewing on any screen but push complexity into export. Gamma has to translate fluid cards to fixed slides, and its own guide warns of manual cleanup (see question 5).
- iA's rule that cells go side by side in landscape and stack in portrait is a simple, deterministic responsive rule that a Tavola deck layout could adopt without author styling.

### Gaps
- Slidev's canvas model (fixed canvas width and aspect ratio settings) was not verified in this pass.
- No measured evidence (usage data) was found on how often decks are viewed on phones versus presented.

## 4. Theming: design tokens, CSS, slide masters, OOXML themes, Google Slides themes, brand packaging, chart and diagram theming, dark mode

### Takeaway
The W3C Design Tokens Community Group published its first stable specification, version 2025.10, on 28 October 2025. It has Format, Color and Resolver modules, and the Resolver handles light/dark and brand "modifiers". It is a Community Group report, not a W3C Recommendation. Slide tools theme either with CSS (Marp, reveal.js, iA custom themes, Advanced Slides) or with slide masters and theme parts (PowerPoint, Google Slides). The OOXML theme reduces to 12 colour slots, a major/minor font pair and effects, and Google Slides mirrors the same 12 colour types. That is a small, mappable core for a token-based brand theme. Charts and diagrams need their own theme bridges (Vega-Lite config, Mermaid `themeVariables`), and dark mode is now easy in CSS with `light-dark()`.

### Cited Findings

**Design tokens (DTCG) and Style Dictionary**
- "Design Tokens specification reaches first stable version", dated 28 October 2025, version "2025.10". The announcement cites support for theming and multi-brand (light/dark modes, accessibility variants, brand themes "without duplicating files"), Display P3, Oklch and CSS Color 4, aliases and component references, and cross-platform output. It names Style Dictionary, Tokens Studio and Terrazzo as reference implementations, and Penpot, Figma, Sketch, Framer, Knapsack, Supernova and zeroheight among supporters. — [W3C DTCG announcement](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)
- The 2025.10 release comprises Format, Color and Resolver modules. — [designtokens.org TR 2025.10](https://www.designtokens.org/tr/2025.10/), [designtokens.org](https://designtokens.org/) (via search snippet)
- Format module: a token is an object with `$value`. `$type` may be inherited from the closest parent group, and tools "MUST NOT" guess type from value. Optional properties are `$description`, `$extensions` and `$deprecated`. Groups can use `$extends` (deep merge) and `$root`. Aliases use `"{colors.blue}"`, and JSON Pointer `$ref` can target any location. The types are color, dimension, fontFamily, fontWeight, duration, cubicBezier, number, strokeStyle, border, transition, shadow, gradient and typography. Files use the extension `.tokens` or `.tokens.json` and the media type `application/design-tokens+json`. — [DTCG Format 2025.10](https://www.designtokens.org/tr/2025.10/format/)

```json
{ "token name": { "$type": "color",
  "$value": { "colorSpace": "srgb", "components": [1, 0, 0] } } }
```

- Resolver module: "describes a method to work with design tokens in multiple contexts", covering theming (light, dark, high-contrast), sizing (mobile, tablet, desktop) and accessibility modes. Its concepts are sets, modifiers (included conditionally), contexts (named alternatives such as light and dark) and a required `resolutionOrder`, where later entries override earlier ones. The document is a "Final Community Group Report" dated 28 October 2025 and states "This specification is considered stable"; its status section also uses the label "Candidate Recommendation", which is inconsistent. — [DTCG Resolver 2025.10](https://www.designtokens.org/tr/2025.10/resolver/)
- Style Dictionary: "As of version 4, Style Dictionary has first-class support for the DTCG format". However, "the latest format 2025.10 does not have full support yet in Style Dictionary", and this "is a work in progress in v5". The latest release is 5.8.0 (3 November 2026, npm registry). — [Style Dictionary DTCG page](https://styledictionary.com/info/dtcg/), [npm](https://www.npmjs.com/package/style-dictionary)

**CSS theme models in slide tools**
- Marpit themes are plain CSS with a `/* @theme name */` comment. Each slide is a `<section>`; `section::after` with `attr(data-marpit-pagination)` styles page numbers; header and footer positions are set by CSS. `@import 'base'` or `@import-theme 'base'` extends a theme, and Markdown can add `<style>` or `<style scoped>`, which applies to one slide only. — [Marpit theme CSS](https://github.com/marp-team/marpit/blob/main/docs/theme-css.md)
- Marp Core ships three themes (default, gaia, uncover), selected by `<!-- theme: gaia -->`. — [Marp Core Markdown features](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md)
- reveal.js themes are Sass/CSS; version 6.0 refactored them to current Sass syntax. — [reveal.js upgrading guide](https://revealjs.com/upgrading/) (via search snippet)
- Obsidian Advanced Slides uses reveal.js themes and can load a custom theme from the vault or "directly from the Internet" (`theme: https://…/robot-lung.css`). — [Advanced Slides themes](https://mszturc.github.io/obsidian-advanced-slides/themes/)
- iA Presenter: built-in themes, where "After you've chosen a theme you can change its fonts, colors, add headers and footers, and a company logo". "If you're comfortable using CSS and HTML, you can create your own custom theme". "Each theme also comes with a Light and Dark mode." — [iA Design](https://ia.net/presenter/support/visuals/design)
- Deckset selects a theme and a colour variant in one line (`theme: Fira, 3`), and per-slide commands override text, header and code styles (`[.header: #FF0000, alignment(left), … Avenir Next Bold]`). — [Deckset docs](https://docs.deckset.com/markdownDocumentation.html)
- MDX Deck styles with Theme UI and Emotion, "making practically any part of the presentation themeable". — [mdx-deck README (npm)](https://www.npmjs.com/package/mdx-deck)

**Templates in Pandoc and Quarto**
- Quarto and Pandoc PPTX use a `reference-doc` (`.pptx` or `.potx`) whose layouts must include "Title Slide", "Title and Content", "Section Header", "Two Content", "Comparison", "Content with Caption" and "Blank". Missing layouts fall back to the default with a warning. The default can be exported with `quarto pandoc -o template.pptx --print-default-data-file reference.pptx`. — [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html)

**PowerPoint masters and OOXML theme parts**
- The minimum valid presentation has a presentation part, presentation properties, a slide master, a slide layout and a theme. The theme part "contains information about a document's theme, which is a combination of color scheme, font scheme, and format scheme". "For a PresentationML document, the choice of theme affects the formatting of slides, handouts, and notes via the associated master". The slide master holds "the master definition of formatting, text, and objects that appear on each slide", and a slide layout "defines the default appearance and positioning of drawing objects on this slide type". — [Microsoft Learn: Structure of a PresentationML document](https://learn.microsoft.com/en-us/office/open-xml/presentation/structure-of-a-presentationml-document)

```xml
<a:officeStyleSheet xmlns:a="…"><a:baseStyles>
  <a:clrScheme name="…">…</a:clrScheme>
  <a:fontScheme name="…">…</a:fontScheme>
  <a:fmtScheme name="…">…</a:fmtScheme>
</a:baseStyles></a:officeStyleSheet>
```

- The colour scheme has 12 named slots: `dk1`, `lt1`, `dk2`, `lt2`, `accent1` to `accent6`, `hlink` and `folHlink`. The font scheme defines major (headings) and minor (body) fonts, each with Latin, East Asian and complex-script typefaces. — [Microsoft Learn: ColorScheme class (Open XML SDK 2.0)](https://learn.microsoft.com/en-us/previous-versions/office/developer/office-2010/cc823209(v=office.14)); [openpyxl theme writer](https://openpyxl.readthedocs.io/en/3.0/_modules/openpyxl/writer/theme.html) (via search snippets; these come from library and SDK docs, not the ECMA-376 text)
- python-pptx charts "use theme Accent colors by default"; the docs recommend changing theme colours in a template rather than per data point. — [python-pptx charts](https://python-pptx.readthedocs.io/en/latest/user/charts.html)

**Google Slides themes**
- `ThemeColorType` covers DARK1, LIGHT1, DARK2, LIGHT2, ACCENT1 to ACCENT6, HYPERLINK and FOLLOWED_HYPERLINK, the same 12 slots as OOXML. — [Apps Script ThemeColorType](https://developers.google.com/apps-script/reference/slides/theme-color-type) (via search snippet)
- A page's `colorScheme` is inherited: "If unset, the color scheme is inherited from a parent page". "Only the concrete colors of the first 12 ThemeColorTypes are editable", and "only the color scheme on Master pages can be updated". Page types are SLIDE, MASTER, LAYOUT, NOTES and NOTES_MASTER, and slides record `layoutObjectId` and `masterObjectId`. — [Google Slides API: presentations.pages](https://developers.google.com/workspace/slides/api/reference/rest/v1/presentations.pages)

**Theming charts and diagrams**
- Mermaid: only the `base` theme can be customised ("This is the only theme that can be modified"), through `themeVariables` set site-wide in `initialize` or per diagram in front matter (`config: theme: 'base' themeVariables: primaryColor: '#BB2528' …`). `darkMode` "Affects how derived colors are calculated". "The theming engine will only recognize hex colors and not color names." — [Mermaid theming](https://mermaid.js.org/config/theming.html)
- Marp Core's Mermaid plugin uses `beautiful-mermaid` "for deterministic server-side output". — [Marp Core Markdown features](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md)
- Vega and Vega-Lite themes are configuration objects (colours, typefaces, line widths, spacing) applied through Vega-Embed or the parser. A theme cannot be changed after a view is instantiated, so the spec must be re-parsed. Vega-Lite `config` includes sections such as `range` (e.g. `range.category` for a categorical palette) and `font`. — [vega-themes](https://github.com/vega/vega-themes), [Vega-Lite config](https://vega.github.io/vega-lite/docs/config.html) (via search snippets)
- PptxGenJS native chart colours are set with `chartColors` (an "array of hex color codes"), and font options default to Arial. — [PptxGenJS charts](https://gitbrent.github.io/PptxGenJS/docs/api-charts/)

**Dark mode**
- CSS `light-dark()` "returns a color or an image based on the active color scheme, without needing a `prefers-color-scheme` media feature". It requires `color-scheme: light dark` and has been Baseline (widely available) since May 2024: — [MDN light-dark()](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark)

```css
:root { color-scheme: light dark; }
body { color: light-dark(#333b3c, #efefec); background-color: light-dark(#efedea, #223a2c); }
```

- Slidev exports a theme's dark variant with `--dark`. — [sli.dev exporting](https://sli.dev/guide/exporting)

### Inferences
- A Tavola brand theme could be a small DTCG-format token file. It would resolve to CSS custom properties for the doc and deck views, map to OOXML's 12 colour slots and major/minor fonts for PPTX, map to Google Slides' 12 `ThemeColorType`s, and feed chart and diagram configs (Vega-Lite `config.range.category`, Mermaid `themeVariables`). Because the colour slot sets align closely, one palette can drive all targets.
- DTCG is stable and has multi-vendor support, but tooling still lags: Style Dictionary does not yet fully support 2025.10. Tavola should expect to consume a subset (colour, fontFamily, fontWeight, dimension, typography) rather than the full spec.
- CSS-based themes (Marp, reveal.js, iA custom themes) are powerful but are also code-like inputs that can fetch remote resources (Advanced Slides loads themes from URLs). A token-only theme (data, not CSS) fits Tavola's "safe by construction" and "self-contained by default" principles better; free-form CSS could be limited to trusted, viewer-shipped themes.
- Diagrams and charts are where brand consistency breaks most often (Mermaid accepts hex only; Vega needs a re-parse to re-theme; PPTX charts take accent colours from the template). So the theme-to-component bridge should be part of the component contract, not left to authors.
- Dark mode can be expressed as a Resolver "modifier" with light and dark contexts and emitted as `light-dark()` pairs in CSS. Mermaid's `darkMode` and iA's per-theme light/dark modes show that each component must be told the mode explicitly.

### Gaps
- The normative ECMA-376 text for `clrScheme` and `fontScheme` was not fetched. The slot names come from Microsoft SDK and library documentation.
- How the DTCG Color module and Resolver are adopted by Figma, Tokens Studio and others in practice (for example, export of modifiers) was not verified.
- Google Slides' handling of theme fonts (beyond colours) through the API was not checked.

## 5. Export pipelines and fidelity: HTML, PDF (browser, CSS Paged Media, Typst), PowerPoint, Google Slides

### Takeaway
PDF via headless Chromium is the default pipeline for slide tools (Marp, Slidev, reveal.js) and is mature. For long documents, CSS Paged Media engines (Prince, WeasyPrint, Vivliostyle, Paged.js) and Typst offer pagination control and, increasingly, tagged PDF/UA. PowerPoint export splits into two strategies. Screenshot-per-slide (Marp default, Slidev `pptx`) gives high visual fidelity but uneditable text. Native shapes come from Pandoc/Quarto template placeholders, python-pptx or PptxGenJS (native charts), Marp's experimental `--pptx-editable` (January 2025) or Slidev's `pptx-editable` (September 2026); these are editable but have lower fidelity, and fonts are not embedded. The Google Slides API can only embed charts that come from Google Sheets.

### Cited Findings

**HTML**
- Marp CLI's default output is "a static HTML file" (bespoke or bare template). The bespoke template adds navigation, fragmented lists, presenter view (`p`), overview and View Transition API transitions. — [Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md)
- iA Presenter's HTML export "generates a full package that contains your presentation, graphics, the theme" plus the rendering engine: a folder with `index.html` and engine, media and theme folders, with options to turn off theme and engine. — [iA Export](https://ia.net/presenter/support/action/export)
- Marp Core "Allows only known-safe HTML elements and attributes by default". Marp CLI blocks local files in browser-based conversions unless `--allow-local-files` is passed: "Please use only to the trusted Markdown because there is a potential security risk." — [Marp Core Markdown features](https://github.com/marp-team/marp-core/blob/main/docs/markdown.md), [Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md)

**PDF via browser printing (headless Chromium, Playwright, Puppeteer)**
- reveal.js: append `?print-pdf` and print to PDF. "This feature has only been confirmed to work in Google Chrome and Chromium". Notes print as an overlay (`showNotes: true`) or on separate pages (`showNotes: 'separate-page'`). The docs suggest decktape for command-line conversion. — [reveal.js PDF export](https://revealjs.com/pdf-export/)
- Marp CLI converts to PDF, PPTX and images "through the browser" (Chrome, Edge or Firefox; CDP or WebDriver BiDi). `--pdf-notes` adds notes as PDF annotations, and `--pdf-outlines` adds bookmarks from pages and headings. — [Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md)
- Slidev exports through Playwright (`playwright-chromium`), with `--with-toc` for a PDF outline (since v0.36.10), `--dark`, `--wait` and `--timeout`. `slidev export-notes` writes a notes PDF. "Interactive features may not work in exported files." — [sli.dev exporting](https://sli.dev/guide/exporting)
- Playwright `page.pdf()` "generates a pdf of the page with `print` css media". Its options include `tagged` ("Whether or not to generate tagged (accessible) PDF. Defaults to `false`", added in v1.42), `outline` (embed the document outline, default `false`, v1.42), `preferCSSPageSize` (default `false`) and `printBackground` (default `false`). — [Playwright Page API](https://playwright.dev/docs/api/class-page)
- Puppeteer `PDFOptions`: `tagged` "Generate tagged (accessible) PDF" defaults to `true` (experimental); `outline` defaults to `false` (experimental); `waitForFonts` defaults to `true`. — [Puppeteer PDFOptions](https://pptr.dev/api/puppeteer.pdfoptions)

**CSS Paged Media engines and Typst**
- Prince implements CSS paged media and supports tagged PDF and PDF profiles, including PDF/UA-1 and combined PDF/A-1a, 2a or 3a plus PDF/UA-1. "The PDF/A-[123]a profiles and the PDF/UA-1 profile require tagged PDF, and will automatically enable it." — [Prince output docs](https://princexml.com/doc/prince-output) (via search snippet)
- WeasyPrint: the latest release is 70.0 (8 September 2026, PyPI). It supports CSS Paged Media. Pandoc's documentation describes its PDF/A and PDF/UA output as experimental since version 57, and tagging is exposed via `--pdf-tags`. Sources disagree on how mature PDF/UA is. — [PyPI weasyprint](https://pypi.org/project/weasyprint/), [Pandoc demo: WeasyPrint](https://pandoc.org/demo/example33/19.3-weasyprint.html), [Spatie WeasyPrint driver](https://spatie.be/docs/laravel-pdf-go/v1/drivers/using-the-weasyprint-driver) (via search snippets)
- Vivliostyle targets CSS Paged Media Level 3, Generated Content for Paged Media, Fragmentation Level 3 and Page Floats (named strings, named pages, `nth()` page selectors). `@vivliostyle/cli` 11.6.0 was released on 25 November 2026 (npm). — [Vivliostyle CSS Paged Media talk (2021)](https://vivliostyle.github.io/vivliostyle_doc/en/events/vivliostyle-css-paged-media-20210410/slide.html) (via search snippet), [npm](https://www.npmjs.com/package/@vivliostyle/cli)
- Paged.js: the last npm release is 0.4.3 (6 July 2023). The project blog reports reduced core-team time (May 2025), a restart of work on the next version in mid-September 2025, and a new `@pagedjs/paged-page` component (November 2025). No stable next-version release date was found. — [npm pagedjs](https://www.npmjs.com/package/pagedjs), [Paged.js: A new chapter](https://pagedjs.org/posts/en/a-new-chapter-in-paged.js-life/), [Paged.js: Kickstarting the next iteration](https://pagedjs.org/posts/en/kickstarting-the-next-iteration-of-paged.js) (via search snippets)
- Typst 0.14.0 (24 October 2025) writes "Tagged PDF files by default, providing a baseline for accessibility". PDF/UA-1 export is opt-in (`--pdf-standard`) and "will check for accessibility issues during export". PDF/UA-2 is not yet supported. — [Typst 0.14 blog](https://typst.app/blog/2025/typst-0.14), [Typst 0.14.0 changelog](https://typst.app/docs/changelog/0.14.0/) (via search snippets)
- Typst 0.15.0 (15 June 2026): HTML export is "still experimental", now with MathML equations and an experimental multi-file "bundle" export. Typst 0.15.1 followed on 17 July 2026. — [Typst 0.15 blog](https://typst.app/blog/2026/typst-0.15), [Typst 0.15.0 changelog](https://typst.app/docs/changelog/0.15.0/) (via search snippets)
- Quarto 1.9 (blog of 5 March 2026; the download page now lists v1.9.38) adds `pdf-standard`. LaTeX supports PDF/UA-2 and Typst supports PDF/UA-1, with validation by veraPDF. Typst fails the build if validation fails, while LaTeX only warns. "almost all errors were due to missing titles or missing alt text." — [Posit blog: PDF accessibility and standards](https://opensource.posit.co/blog/2026-03-05_pdf-accessibility-and-standards/), [Quarto download](https://quarto.org/docs/download/)

**PowerPoint export: images versus editable**
- Marp CLI's regular PPTX "includes rendered Marp slide pages and the support of Marpit presenter notes"; "A converted PPTX usually consists of pre-rendered background images". The experimental `--pptx-editable` requires LibreOffice Impress, "may throw an error or output the incomplete result" with complex themes such as `gaia`, has "lower slide reproducibility", and "presenter notes are not supported". The README says: "We do not recommend to export the editable PPTX if maintaining the slide's appearance is important." — [Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md)
- Marp CLI v4.1.0 (15 January 2025) added "[Experimental] `--pptx-editable` option to convert Markdown into editable PPTX", closing long-standing issues #166 and #298. v4.1.1 improved LibreOffice handling. The latest release is v4.5.1 (6 September 2026). — [Marp CLI CHANGELOG](https://github.com/marp-team/marp-cli/blob/main/CHANGELOG.md)
- Issue #166 (opened 1 October 2019) explains the history. Marp's PPTX is built with PptxGenJS, with each rendered slide set as a background image. The maintainer called editable PPTX at Marp's rendering quality "very hard", close to rebuilding an HTML rendering engine. — [marp-cli issue #166](https://github.com/marp-team/marp-cli/issues/166)
- Slidev `--format pptx`: "all the slides in the PPTX file will be exported as images, so the text will not be selectable. Presenter notes will be conveyed into the PPTX file on a per-slide basis". — [sli.dev exporting](https://sli.dev/guide/exporting)
- Slidev `--format pptx-editable`: "The slides are measured in the browser and rebuilt as PowerPoint shapes, so text is selectable and editable … and presenter notes are carried over". "What stays a picture" covers SVG (so Mermaid diagrams and icons), canvas, iframes, videos, KaTeX, CSS gradients, filters, blend modes and clip paths. A slide that cannot be rebuilt falls back to an image for that slide alone. "A .pptx names fonts, it does not embed them", and "a long paragraph may wrap onto a different number of lines". — [Slidev exporting docs source](https://github.com/slidevjs/slidev/blob/main/docs/guide/exporting.md)
- From inspection of npm tarballs: the string `pptx-editable` first appears in `@slidev/cli` 52.20.0 (16 September 2026) and is absent from 52.19.0. The latest release is 53.2.1 (29 November 2026). — [npm @slidev/cli](https://www.npmjs.com/package/@slidev/cli) (our own inspection of published packages)
- Pandoc and Quarto PPTX write native slides into the template's named layouts and placeholders (see question 4). Column widths and pauses are not supported in pptx, and backgrounds support "stretch" mode only. — [Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows), [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html)
- iA Presenter's PPTX export "is in beta. It may not always work as expected". Charts are exported "as native PowerPoint charts", SVG support is partial, tables have "basic borders", and custom fonts "may not display correctly on a system that doesn't have them installed"; "Google Slides doesn't offer custom fonts at all." — [iA Export](https://ia.net/presenter/support/action/export)
- Gamma's own comparison guide says: "When exporting to PowerPoint or importing into Google Slides, some manual cleanup is often necessary. Layouts don't always translate perfectly, and elements like custom fonts, gradients, or interactive components may not carry over cleanly." The API's `exportAs` accepts `pdf`, `pptx` or `png`, one per call. — [Gamma vs PowerPoint guide](https://gamma.app/explore/content/guides/gamma-vs-powerpoint-card-based-format-presentations) (via search snippet), [Gamma API parameters](https://developers.gamma.app/docs/generate-api-parameters-explained)

**PPTX generation libraries**
- python-pptx supports native charts via `add_chart()` with `XL_CHART_TYPE` and `CategoryChartData`, `XyChartData` or `BubbleChartData`, covering "Most chart types other than 3D types". It cannot yet create multi-plot charts. The latest release is 1.0.2 (7 August 2024, PyPI). — [python-pptx charts](https://python-pptx.readthedocs.io/en/latest/user/charts.html), [PyPI](https://pypi.org/project/python-pptx/)
- python-pptx on fitting text: PowerPoint's "Resize text to fit shape" "simply resizes the text to the largest point size that will fit", and "the 'auto-size' behavior does not persist to later changes to the text or shape". python-pptx's `fit_text()` computes a size itself and needs "The path to the matching font file", with limitations such as uniform font size and line breaks replaced by spaces. — [python-pptx fit-text analysis](https://python-pptx.readthedocs.io/en/latest/dev/analysis/txt-fit-text.html)
- PptxGenJS can "Create all major slide objects: text, tables, shapes, images, charts, and more" and "Define custom Slide Masters for consistent academic or corporate branding". It runs in browsers and Node and is "Compatible with PowerPoint, Keynote, LibreOffice, and other apps". Its chart types include area, bar, bar3d, bubble, doughnut, line, pie, radar, scatter and combo charts. The latest release is 4.0.1 (26 June 2025, npm). — [PptxGenJS home](https://gitbrent.github.io/PptxGenJS/), [PptxGenJS charts](https://gitbrent.github.io/PptxGenJS/docs/api-charts/), [npm](https://www.npmjs.com/package/pptxgenjs)

**Google Slides API**
- The Slides API embeds charts only from Google Sheets: create the chart in Sheets, read its ID, add it with `CreateSheetsChartRequest` and refresh it with `RefreshSheetsChartRequest`. `LINKED` keeps the chart updatable, and `NOT_LINKED_IMAGE` inserts a static image. — [Slides API: Adding charts](https://developers.google.com/workspace/slides/api/guides/add-chart) (via search snippet)
- Speaker notes live on each slide's notes page (the BODY placeholder), and the notes page "is read-only except for the text content and styles of the speaker notes shape". — [Google Slides API: presentations.pages](https://developers.google.com/workspace/slides/api/reference/rest/v1/presentations.pages)

### Inferences
- The fidelity trade-off is structural. Exporters that start from rendered HTML (Marp, Slidev, Gamma) must either screenshot (faithful, uneditable) or reverse-engineer shapes from browser layout (editable, lossy; SVG diagrams become pictures). An exporter that starts from Tavola's semantic blocks (heading, list, chart data, diagram source) can target PPTX placeholders and native charts directly, as Pandoc/Quarto and python-pptx/PptxGenJS show, giving editable output with brand layouts from a reference template.
- Diagrams are the hardest case for editable PPTX: every HTML-based tool turns SVG into a picture. Native diagram output would need a layout engine emitting DrawingML shapes, which is a significant effort.
- For PDF, two pipelines are likely needed. Deck PDF via headless Chromium print (proven by Marp, Slidev and reveal.js; Puppeteer tags PDFs by default, Playwright does not). Document PDF with good pagination (running headers, page numbers, widows) via a paged-media engine or Typst. Typst's tagged-by-default output and Quarto's PDF/UA validation suggest accessible PDF is now a reasonable expectation.
- "Google Slides export" is probably best served by producing PPTX for import, since the API cannot create native charts except from Sheets. This is an inference: Drive's PPTX-to-Slides conversion was not verified in this pass.
- An HTML export must respect Tavola's safety model. A static HTML snapshot with no script differs from an HTML package bundling a viewer engine (as iA ships), and a single self-contained file differs from a folder.

### Gaps
- Quarto's `embed-resources` (self-contained HTML) and reveal.js single-file export were not verified in this pass.
- Playwright's statement that PDF generation is Chromium-only was not captured in the fetched part of its docs.
- No independent fidelity benchmark comparing PPTX exporters (editable text, chart fidelity, font substitution) was found.
- Vivliostyle's PDF/UA support was not found.
- Whether Gamma's PPTX export is editable text or images is contested. A user request on Gamma's ideas board reports "a locked, single image per slide", while Gamma staff replied they "wouldn't expect" that ([Gamma ideas board](https://ideas.gamma.app/ideas/p/fully-editable-powerpoint-export-title-subtitle-all-text-graphics-speaker-notes)). This could not be resolved.

## 6. Which export formats do users demand most?

### Takeaway
No quantitative survey was found. The qualitative evidence is consistent: PDF is universal and expected (every tool reviewed exports it, often with notes, outlines and handout layouts). Editable PowerPoint is the persistent unmet demand, driven by recipients who need to edit or re-brand decks: Marp took from 2019 to 2025 to ship an experimental editable mode, Slidev added one in September 2026, and iA's PPTX export is still beta. HTML is usually the native or web-sharing format, not a requested export.

### Cited Findings
- Marp: the editable-PPTX request dates from issue #166 (October 2019). The maintainer then judged it "very hard". Experimental support shipped in v4.1.0 (January 2025), referencing issues #166 and #298. — [marp-cli issue #166](https://github.com/marp-team/marp-cli/issues/166), [Marp CLI CHANGELOG](https://github.com/marp-team/marp-cli/blob/main/CHANGELOG.md)
- Slidev justifies its editable export by recipient needs: "If the recipient needs to edit the deck rather than only present it, export it with native shapes instead of pictures". It shipped in `@slidev/cli` 52.20.0 (September 2026). — [Slidev exporting docs source](https://github.com/slidevjs/slidev/blob/main/docs/guide/exporting.md), [npm @slidev/cli](https://www.npmjs.com/package/@slidev/cli)
- iA Presenter offers Web Sharing, PDF (eight layouts including "1 slide per page, speaker notes" and "3 slides per page, notes placeholders"), PowerPoint (beta), images, HTML and Markdown. — [iA Export](https://ia.net/presenter/support/action/export)
- Gamma's API makes `pdf`, `pptx` and `png` first-class export targets alongside the hosted link. A user request for "native editable PowerPoint objects" cites finalising decks in PowerPoint and "brand and template editing after export". It had one visible vote, so this is weak quantitative evidence. — [Gamma API parameters](https://developers.gamma.app/docs/generate-api-parameters-explained), [Gamma ideas board](https://ideas.gamma.app/ideas/p/fully-editable-powerpoint-export-title-subtitle-all-text-graphics-speaker-notes)
- Pitch, a canvas-based competitor to PowerPoint, supports PPTX import and PPTX and PDF export. Sources conflict on whether PPTX export is premium-only or available on the free plan with a watermark. — [Pitch PPT export](https://www.pitch.com/integrations/ppt-export), [Pitch help: export to PowerPoint](https://help.pitch.com/en/articles/6713988-export-a-presentation-to-power-point) (via search snippets)
- Quarto and Pandoc maintain a PPTX writer with corporate `reference-doc` templates. — [Quarto PowerPoint](https://quarto.org/docs/presentations/powerpoint.html)
- Every browser-based slide tool reviewed exports PDF (reveal.js, Marp, Slidev, Advanced Slides), often with notes and outline options (`--pdf-notes`, `--pdf-outlines`, `--with-toc`, `showNotes: 'separate-page'`). — [reveal.js PDF export](https://revealjs.com/pdf-export/), [Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md), [sli.dev exporting](https://sli.dev/guide/exporting), [Advanced Slides README](https://github.com/MSzturc/obsidian-advanced-slides)
- Accessibility guidance favours adaptable formats over PDF: "Use formats that allow users to adapt the presentation to meet their needs, such as word processing, HTML, or EPUB" and "Avoid providing material only in formats that users cannot adapt, including PDF and protected Word documents." — [W3C WAI: Making Events Accessible](https://www.w3.org/WAI/teach-advocate/accessible-presentations/)

### Inferences
- Ranked by the evidence above: (1) PDF (sharing, printing, archiving; table stakes); (2) PPTX, specifically editable PPTX (the corporate hand-off format; demanded wherever decks leave the authoring tool); (3) HTML (web sharing; most valuable for accessibility and as Tavola's own "doc" view, but users seldom ask for it as an export). This is a qualitative ranking, not measured.
- Image-based PPTX satisfies "present in PowerPoint" but not "edit or re-brand in PowerPoint". The repeated requests show that editability, not mere file type, is the real requirement.

### Gaps
- No survey, telemetry or market data quantifying export-format usage (PDF versus PPTX versus HTML) was found.
- Upvote counts for the Marp and Slidev editable-PPTX issues were not available. GitHub API access was blocked in this environment.

## 7. Accessibility for slides and documents

### Takeaway
For slides, the essentials are a unique title on every slide, a logical reading order, alt text (especially for charts and diagrams, which are not auto-described), real tables with header rows, and an accessible alternative format: WAI recommends HTML or similar over PDF-only. For documents and PDFs, tagged PDF and PDF/UA are now within reach in open pipelines: Typst tags by default, Puppeteer tags by default, Playwright and WeasyPrint opt in, Prince has PDF/UA profiles, and Quarto 1.9 validates with veraPDF.

### Cited Findings
- PowerPoint: "having a unique, descriptive title on each slide, even if it isn't visible", where a title can be placed off-slide so it is available to screen readers. "When the screen reader reads the slide, it reads the objects in the order they are listed in the Reading Order pane", and by default "in the order they were added to the slide". Built-in layouts keep the reading order consistent. "For charts, SmartArt, screenshots, or shapes, you need to add the alt texts manually." Avoid text in images as the only carrier of information. Tables need header rows and should avoid merged, split or nested cells. Use 18 pt or larger sans-serif fonts. — [Microsoft: Make your PowerPoint presentations accessible](https://support.microsoft.com/en-us/office/make-your-powerpoint-presentations-accessible-to-people-with-disabilities-6f7772b2-2f33-4bd2-8ca7-dae3b2b3ef25)
- W3C WAI (updated 31 August 2022): "Say all of the information that is on each slide, including text and graphics"; "Limit the amount of text on each slide"; provide alt text and mark up headings; provide materials in adaptable formats; "content in screen sharing is often not accessible". — [W3C WAI: Making Events Accessible](https://www.w3.org/WAI/teach-advocate/accessible-presentations/)
- Typst 0.14 writes tagged PDF by default and checks for PDF/UA-1 issues (missing document titles, heading hierarchy) when opted in. Its docs warn that PDF/UA-1 users must provide natural-language descriptions of mathematics manually. — [Typst 0.14 blog](https://typst.app/blog/2025/typst-0.14), [Typst PDF reference](https://typst.app/docs/reference/pdf/) (via search snippets)
- Quarto 1.9 PDF/UA requires a title in the YAML and alt text for every image (`fig-alt`). Metadata (title, author, date, language) flows into the PDF, and "Markdown structure supplies tagging". — [Posit blog: PDF accessibility and standards](https://opensource.posit.co/blog/2026-03-05_pdf-accessibility-and-standards/)
- Puppeteer generates tagged PDFs by default (`tagged: true`, experimental). Playwright's `tagged` defaults to `false`. — [Puppeteer PDFOptions](https://pptr.dev/api/puppeteer.pdfoptions), [Playwright Page API](https://playwright.dev/docs/api/class-page)
- Prince's PDF/UA-1 profile automatically enables tagging, and its guidance covers logical tag order and semantic accuracy. — [Prince output docs](https://princexml.com/doc/prince-output) (via search snippet)
- Marp CLI `--pdf-outlines` adds PDF bookmarks from slide pages and Markdown headings, and Slidev `--with-toc` adds a PDF outline. These support navigation, though bookmarks alone do not make a PDF tagged. — [Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md), [sli.dev exporting](https://sli.dev/guide/exporting)
- Deckset's image syntax includes an explicit `alt(...)` modifier, and `decorative` marks background images (`![left alt(Photograph accompanying the slide)](../../../../research_notes/Tavola%20file%20format%20design%20research/image1.jpg)`, `![decorative](../../../../research_notes/Tavola%20file%20format%20design%20research/image1.jpg)`). — [Deckset docs](https://docs.deckset.com/markdownDocumentation.html)

### Inferences
- Tavola's heading-derived slide titles would give every slide a real title by construction, meeting PowerPoint's top accessibility recommendation. Its linear Markdown source order gives a logical reading order for free, unlike canvas tools, where reading order is insertion order unless fixed by hand.
- Because charts in Tavola carry their data, a viewer or exporter could generate a data-table alternative and a text summary automatically. That goes further than PowerPoint, where chart alt text is manual.
- The doc view (HTML) is the accessible companion to the deck, which is what WAI recommends providing to participants. Publishing both views from one file meets this guidance by design.
- A validator check for missing alt text, missing document title and skipped heading levels would mirror what Typst and Quarto now fail or warn on.

### Gaps
- Presenting slides to screen-reader users in live web decks (for example reveal.js ARIA behaviour and speaker-view accessibility) was not researched in primary sources.
- The quality of tagged PDFs from Chromium for slide-like layouts (absolute positioning, columns) was not evaluated.

## Implications for Tavola (synthesis; decisions left to the architecture phase)

### Takeaway
The evidence supports a structure-first model: slides derived from headings and explicit breaks, notes and visibility expressed in a CommonMark-safe way, layouts chosen automatically from content with a few named overrides, themes as data (tokens) mapped to CSS, OOXML and chart configs, and exports generated from semantic blocks rather than screenshots. The main open tensions are (a) iA-style "the document is the script" versus Pandoc-style "everything is on the slide unless marked as notes", (b) a fixed deck canvas versus responsive slides, and (c) image versus editable PPTX.

### Cited Findings
- Slide segmentation precedents: Pandoc's slide-level rule and `---` ([Pandoc manual](https://pandoc.org/MANUAL.html#slide-shows)); Marp `headingDivider` ([Marpit Directives](https://github.com/marp-team/marpit/blob/main/docs/directives.md)); Deckset `slide-dividers` ([Deckset docs](https://docs.deckset.com/markdownDocumentation.html)); Gamma's deterministic `cardSplit: inputTextBreaks` next to an AI mode ([Gamma API](https://developers.gamma.app/docs/generate-api-parameters-explained)).
- Visible-versus-spoken precedents: iA's tab rule, which costs CommonMark indented code blocks ([iA Markdown guide](https://ia.net/presenter/support/basics/markdown)); `::: notes` ([Quarto Revealjs](https://quarto.org/docs/presentations/revealjs/)); Marp HTML-comment notes ([Marpit Usage](https://github.com/marp-team/marpit/blob/main/docs/usage.md)).
- View-conditional content: Quarto `.content-visible` / `.content-hidden` ([Quarto conditional content](https://quarto.org/docs/authoring/conditional.html)) and beamer article mode ([Beamer user guide](https://ctan.math.washington.edu/tex-archive/macros/latex/contrib/beamer/doc/beamerug-nonpresentation.tex)).
- Theme standards: DTCG 2025.10 stable ([W3C DTCG](https://www.w3.org/community/design-tokens/2025/10/28/design-tokens-specification-reaches-first-stable-version/)); OOXML theme with colour, font and format schemes ([Microsoft Learn](https://learn.microsoft.com/en-us/office/open-xml/presentation/structure-of-a-presentationml-document)); Google Slides 12-colour master scheme ([Slides API](https://developers.google.com/workspace/slides/api/reference/rest/v1/presentations.pages)).
- Export fidelity: image PPTX versus editable PPTX in Marp ([Marp CLI README](https://github.com/marp-team/marp-cli/blob/main/README.md)) and Slidev ([Slidev exporting docs source](https://github.com/slidevjs/slidev/blob/main/docs/guide/exporting.md)); native charts in python-pptx ([python-pptx charts](https://python-pptx.readthedocs.io/en/latest/user/charts.html)) and in iA's PPTX ([iA Export](https://ia.net/presenter/support/action/export)).

### Inferences
1. **Slide boundaries.** Three options:
   - (a) Pandoc-style automatic slide level, so any Markdown file gets a deck "for free".
   - (b) An explicit, opt-in heading divider (Marp, Deckset), which is more predictable for agents.
   - (c) Explicit `---` only (iA, Slidev, remark).

   The trade-off with `---`: in the doc view it renders as a horizontal rule, and CommonMark requires a blank line before it. A Tavola validator could warn on both. Agents benefit most from one deterministic rule that is documented with examples.
2. **What goes on the slide.**
   - Option A, "notes-out" (Pandoc/Quarto `::: notes`): familiar, and the deck reads naturally in decks-first workflows.
   - Option B, "slide-in" (iA): the full prose is the document and the slide shows only marked "key" content. This matches "doc and deck from one file" best, but needs a CommonMark-compatible marker (an attribute or fenced div rather than a leading tab) to keep "any Markdown file is valid".
   - Option C, hybrid: headings and rich blocks (charts, diagrams, tables) appear on slides by default; prose becomes notes unless marked.

   Each option changes what an unmodified Markdown file looks like as a deck, so this is a core architecture decision.
3. **View-specific content.** A small closed vocabulary (for example visibility "doc", "deck" or both) follows Quarto's precedent while avoiding its alias pitfall. Slide-only titles or kickers, and doc-only appendices, are the common cases.
4. **Layouts without styling.** Combine iA-style automatic selection from structure (blocks separated by blank lines become cells; side by side in landscape, stacked in portrait) with a few named overrides that map to Pandoc's seven PowerPoint layout names (Title Slide, Title and Content, Section Header, Two Content, Comparison, Content with Caption, Blank). PPTX export can then fill a customer's corporate template.
5. **Builds.** List-level incremental flags (Quarto `incremental`, Marp `*` markers) cover most needs. Decide early whether static exports collapse builds (a single page) or expand them (one page or slide per step).
6. **Overflow.** Prefer validation warnings and limited, deterministic font scaling over silent shrink or auto-split: Marp's scaling is horizontal-only, and PowerPoint's split is reportedly being removed. This fits "check before sharing" for agent output.
7. **Canvas.** A fixed 16:9 logical canvas with uniform scaling for the deck, plus the doc view for phones, keeps PDF and PPTX faithful. A reveal.js-style scroll fallback is an alternative. Fully responsive slides (iA, Gamma fluid) improve live viewing but force a lossy conversion at export time.
8. **Theme as data.** A DTCG-subset token file (colours, fonts, sizes, plus light and dark contexts via Resolver modifiers) can compile to:
   - CSS custom properties with `light-dark()`;
   - the OOXML 12-slot colour scheme with major and minor fonts;
   - Google Slides master colours;
   - Vega-Lite `config` and Mermaid `base` `themeVariables` (hex only).

   Token-only themes avoid the network and code risks of arbitrary theme CSS (themes loaded from URLs in Advanced Slides; free-form CSS in Marp and iA).
9. **Exports at launch.** The evidence supports PDF as table stakes: a deck PDF via headless Chromium print, plus document PDF pagination via a paged-media engine or Typst, with tagged PDF on by default where possible. Editable PPTX is the most-demanded corporate format. Generating it from semantic blocks into template placeholders, with native charts (python-pptx or PptxGenJS), avoids the image-versus-editable trade-off that HTML-first tools face. Diagrams will likely remain pictures in PPTX at first. HTML is primarily the native viewer; a static, script-free single-file HTML export would fit the safety model, while a bundled-viewer export needs a safety review.
10. **Accessibility by construction.** Heading-derived slide titles, source-order reading order, required alt text (validator-enforced) and auto-generated data tables for charts would exceed typical slide-tool accessibility. The doc view doubles as the accessible handout that WAI recommends.

### Gaps
- No user research or telemetry quantifies which exports Tavola's audiences (analysts, consultants, executives) need first. The ranking above is inferred from tool behaviour and issue history.
- No benchmark compares editable-PPTX approaches (template placeholders versus browser-measured shapes versus LibreOffice conversion) on the same content.
- How agents perform with each slide-segmentation and visibility syntax (error rates when generating `::: notes` versus attribute markers versus tab indentation) was not found in any source and would need Tavola's own evaluation.
