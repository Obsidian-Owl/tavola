# Research: heading ids and slugs

> **Summary**
> - **What:** the GitHub ids of probe headings, and the characters that a slug keeps.
> - **Who:** the sessions that write the SL-59 cases and code, and reviewers who check them.
> - **Decision:** the cases use the GitHub ids below. Core keeps the word characters of UTS #18, as GitHub does.

**Status:** current. **Read next:** [spec](spec.md#3-slug-text), [EXP-02 report §4](../011-plain-tools-yaml/report.md#4-slugs-s-003).

## 1. GitHub probes

On 28 December 2026, three probe files went to this branch, in commits `107d99f`, `8bc846d` and `726b7f6`. The contents API with the `application/vnd.github.html` media type gave the rendered HTML. Each heading anchor has the id `user-content-` and the slug. Later commits removed the probes.

| Heading source | GitHub id |
|---|---|
| `## Revenue<!-- id: revenue -->` | `revenue` |
| `## Revenue <!-- id: revenue-x -->` | `revenue-` |
| ``## Q4: revenue, costs & margin!<!-- id: q4-margin -->`` | `q4-revenue-costs--margin` |
| `## Tab` then a tab, then `<!-- id: tab -->` | `tab` |
| `## Closing hashes<!-- id: close --> ##` | `closing-hashes` |
| ``## A *b* **c** ~~d~~ `e` [f](https://x.y)`` | `a-b-c-d-e-f` |
| `## Img ![alt text](https://x.y/a.png) end` | `img--end` |
| `## Raw <b>bold</b> and <span>span</span>` | `raw-bold-and-span` |
| `## Sub <sub>2</sub> sup <sup>3</sup> kbd <kbd>K</kbd>` | `sub-2-sup-3-kbd-k` |
| `## Br<br>after` | `brafter` |
| `## Entity &amp; &copy; &#65; done` | `entity---a-done` |
| `## Emoji :smile: shortcode` | `emoji-smile-shortcode` |
| `## Auto <https://example.com> link` | `auto-httpsexamplecom-link` |
| `## Esc \* \_ \# chars` | `esc--_--chars` |
| `## Mid <!-- c --> comment` | `mid--comment` |
| `## Two<!-- a --><!-- id: b -->` | `two` |
| `## Legacy {#legacy-id}` | `legacy-legacy-id` |
| `## Unclosed <x tag` | `unclosed-x-tag` |
| `## Foot[^1] note` | `foot1-note` |
| `## Under_score and dash-dash -- em—dash` | `under_score-and-dash-dash----emdash` |
| `## Digits 123 ٣ ½ ²` | `digits-123-٣--` |
| `## Script <script>x</script> tail` | `script-scriptxscript-tail` |
| `## Dup`, `## Dup`, `## Dup-1`, `## Dup` | `dup`, `dup-1`, `dup-1-1`, `dup-2` |
| `## Pi <?php x ?> end`, and the same with CDATA and a declaration | `pi--end`, `cdata--end`, `decl--end` |
| `## Upper <SCRIPT>q</SCRIPT> end` | `upper-scriptqscript-end` |
| `## Attr <b class="k">w</b> end` | `attr-w-end` |
| `## Title <title>t</title> end` | `title-titlettitle-end` |
| `#` | No anchor |
| `## Bad<!-- id: Yes -->` | `bad` |
| `> ## Quoted` and `- ## Listed` | `quoted` and `listed` |
| `## Named[^note] ref and [^1] again` | `named1-ref-and-2-again` |

Review round 2 sent probe 4, in commit `6b95884`, and a later commit removed it:

| Heading source | GitHub id |
|---|---|
| `## ÀÉÎ ǅ ﬁ İ` | `àéî-ǆ-ﬁ-i̇` |
| `## ǅ title`, `## İstanbul`, `## ﬁne`, `## ẞ big sharp` | `ǆ-title`, `i̇stanbul`, `ﬁne`, `ß-big-sharp` |
| `## Σ final ΟΔΟΣ` | `σ-final-οδοσ`, with no final sigma |
| `## a`, U+00A0, `nbsp` | `anbsp` |
| `## !!!`, `## !!!` | No anchor, then `-1` |

Three findings shape the spec:

- With no space before the id comment, GitHub gives the clean slug. A tab there gives no `-`, because the slug drops the tab.
- GitHub reads the rendered text. Raw HTML tags add nothing, and a `<script>` tag that the GFM tag filter escapes adds its text. An image adds nothing.
- GitHub reads a legacy `{#id}` ending as text, and a footnote reference as its number in reference order. An empty heading gets no anchor, and a second one gets `-1`.

## 2. The kept characters

`github-slugger` 2.0.0 removes each character that its generated regex matches. The regex comes from Unicode 13.0. It keeps letters, marks, decimal digits, letter numbers and `_`, plus space and `-`.

GitHub differs in one probe. `## Mark é (combining) and zwj 👩‍💻` gives `mark-é-combining-and-zwj-` with U+200D at the end, and `github-slugger` drops U+200D. GitHub keeps the word characters of UTS #18, which include `Join_Control`. So core uses that class, with the Unicode version of the engine. The class needs no library, and `github-slugger` would fail dependency admission ([engineering §4](../../docs/architecture/engineering.md#4-dependencies), steps 3 and 4).
