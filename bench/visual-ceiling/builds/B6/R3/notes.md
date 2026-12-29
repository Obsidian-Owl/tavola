# Field Studio handbook · R3

[Open the handbook](index.html). The single file contains the CSS, plain JavaScript, original SVG artwork, three static weights from the DM Sans subset and its licence.

## Needs met

| Need | Implementation |
|---|---|
| N01 | The illustrated cover identifies the handbook, audience, version and date. |
| N02 | Eleven contents links track the current section as the reader scrolls. |
| N03 | The sidebar stays visible on wide screens and scrolls independently on short screens. |
| N04 | Eight illustrated cards link to the numbered sections from Welcome. |
| N05 | A table pairs each weekday with its activity. |
| N06 | Each tool has a distinct icon and its use in the studio. |
| N07 | A coloured callout highlights the producer approval rule for spending over AUD 500. |
| N08 | Three independent disclosures let readers keep multiple answers open. |
| N09 | Large type and illustrations present the three values. |
| N10 | A flower mark, lavender cover, chapter colours and embedded DM Sans establish the visual identity. |
| N11 | Search covers headings, text, tables, contacts and closed answers. Command or Control plus K opens search. |
| N12 | Each section has a copy button. A selectable URL provides a fallback if clipboard access fails. |
| N13 | The page follows the system colour scheme and offers a manual dark mode switch. |
| N14 | The phone header shows the current chapter and opens search or contents. The cards use two columns at 390 px. |
| N15 | Two illustrated contact cards link to the supplied email addresses. |

## Polish round 1 of 3

The ten faults below are in descending order of impact.

| Rank | Fault | Change |
|---|---|---|
| 1 | WebKit placed pale search text on a white field in dark mode. | Search and copy fields now use explicit theme colours. Search previews end on whole words. |
| 2 | The desktop contents marked Contacts on arrival at the FAQ. | Tracking checks the FAQ position and any open search target before marking Contacts. |
| 3 | Section 4 gave the leave allowance little emphasis and broke the closing dates across lines. | A blue spread pairs a large “25 days” with a new island illustration. Booking and closure have separate lines. |
| 4 | The title crowded the waving hand and the phone edge. | Adjusted type size, spacing and illustration width leave room for the wave. |
| 5 | WebKit flattened the variable font weights and showed gaps in large letters. | Three embedded font weights with merged outlines distinguish display type, labels and body text. |
| 6 | The cover, values and cards retained their full brightness in dark mode. | Dark violet, blue and deeper chapter colours carry the same visual hierarchy into dark mode. |
| 7 | Closing the phone menu removed the current section marker. | The fixed header shows the current chapter. The menu brings its active link into view. |
| 8 | FAQ rows jumped when answers appeared and the open control looked like a close button. | Rows expand and collapse smoothly. Plus changes to minus. Reduced motion keeps the native disclosure. |
| 9 | Policy paragraphs left isolated words and separated amounts from their context. | Adjusted line lengths, grouped dates and amounts, and marked key figures with chapter colours. |
| 10 | Plain contact cards broke the illustrated pattern established on the cover and grid. | Original envelope and laptop drawings distinguish Operations and IT help. |

## Polish round 2 of 3

These ten faults are in descending order of impact.

| Rank | Fault | Change |
|---|---|---|
| 1 | The tall phone cover left only the tops of two cards visible. | The mascot sits beside the version and date. The first two cards now fit on the opening screen at 390 × 844. |
| 2 | The FAQ lost the handbook’s illustrated style. Even with two answers open, the rows looked alike. | Faces, a coin and a dog identify each topic. Opening a row tilts its drawing and colours its minus button. Answers align with questions. |
| 3 | The island almost touched “25 days” on phones. The sun could finish moving before readers reached it. | A smaller number leaves a clear gap. The sun rises when half the section enters view. |
| 4 | Searching “first week” sent readers to Welcome before their schedule. The empty search mixed chapters with individual questions. | Heading matches come first. Search shows a count and chapter markers. Empty search lists the eleven sections. |
| 5 | The same lavender marker represented every chapter. Long jumps could highlight several intermediate links. | The sidebar and phone header use the selected card’s colour. The marker follows the destination until scrolling settles. |
| 6 | Dark mode hid the mascot’s limbs and motion lines. Bright chapter stamps interrupted the darker page. | Lavender limbs, pale marks and darker stamps preserve the illustration details and chapter colours. |
| 7 | At the phone’s final scroll position, the first answer appeared without its question. Contact labels looked small beside the addresses. | Larger labels and illustrations, revised card padding and footer spacing give the final view room for two complete FAQ rows and both contacts. |
| 8 | The three values crowded the left side of the wide purple panel. | The lines step from left to centre to right, with each drawing beside its phrase. |
| 9 | Policy text split working arrangements across lines and left review months isolated. | Core hours and home working have separate lines on phones. The review dates start a new sentence on their own line. |
| 10 | The welcome paragraph stranded “This” on the first desktop line and split the phone reading instruction. | The introduction breaks after Auckland. The phone layout keeps the first-week instruction together at 390 px. |

## Polish round 3 of 3

The ten faults are ranked by their impact on finding and reading the guidance.

| Rank | Fault | Change |
|---|---|---|
| 1 | The leave notice and studio closure dates receded beneath the large allowance. | A ruled strip pairs the booking rule with a calendar and the closure dates with a sleeping sign. The two rules stack on phones. |
| 2 | The phone header shrank the wordmark and put the chapter in tiny type underneath. | The flower stays in place. The current chapter replaces the wordmark on one line, with a coloured number for sections 1 to 8. |
| 3 | The open FAQ answers gave the decisive details the same muted treatment as the surrounding text. | Coloured strokes pick out six months, Priya and Fridays. Each answer has more space below its question. |
| 4 | Readers lost the colour cues from the welcome grid when looking for a chapter in Contents. | The sidebar and drawer use matching tints behind the numbers. The current chapter keeps the full row and dot. |
| 5 | Search missed the learning budget without its comma and the leave notice with a curly apostrophe. | Search accepts both formats and extra spaces. The highlighted text keeps its original punctuation. |
| 6 | The plain footer left the last frame without a visual connection to the cover. | The lavender band and peeking flower return at the end. Back to top has a larger target and a moving arrow. |
| 7 | On phones, “Thursdays”, “channels” and “for learning” could sit alone on short lines. | Line breaks keep the pod routine, Slack instruction and learning budget in meaningful groups. Review dates have their own space. |
| 8 | The chain icon gave little indication of its action. Copy confirmation sat off centre relative to the reading area. | A short Copy link hint appears on hover or keyboard focus. Confirmation includes a tick and centres over the document. |
| 9 | The sun animation depended on the whole section, so a reader approaching from below could miss it. | The sun rises when 70% of the island is visible. A brief glint moves across the sunglasses. |
| 10 | The side menu appeared with the same vertical movement as the search box. | The drawer now slides from its right edge as the backdrop dims. The new effects respect reduced motion. |

## Limits and checks

All 15 needs are met. The brief supplied no brand assets. The illustrations and palette are original to this build.
The first week uses a table. The brief contains no chart data.

I inspected the before and after views in headless JavaFX WebKit at 1440 × 900 and 390 × 844 in light and dark.
Each run waited two seconds, selected section 4 from Contents, scrolled to the FAQ, opened items one and three, then scrolled to the end.
Phone runs opened the menu first. Both answers stayed open. The active marker moved from Time off to FAQ to Contacts.

I also checked the grid, table, tools, spending callout, values, search results, closed answers, copy fallback and Back to top.
The main document text matches the previous round after normalising whitespace. Neither width had horizontal overflow.
The single HTML file contains all runtime assets.

The sandbox blocked Chromium and its approval request failed. I used the handbook switch to check dark mode in WebKit.
I verified the selectable section URL. I could not verify a system clipboard write or an operating system theme change.
