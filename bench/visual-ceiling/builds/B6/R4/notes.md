# Field Studio handbook · B6 · R4

Open [the handbook](dist/index.html) directly or serve `dist`. The React source lives in `src`. Run `npm run build` here to rebuild with Vite.

## Polish round 3 of 3

The ten fixes below are in order of impact on a new reader.

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | The last scroll cut through the first question at 1440 × 768. The phone header covered the FAQ title. | Spacing around questions, cards and the footer now adapts to the viewport. Both open answers and the FAQ title fit in the final frame. |
| 2 | At 1440 × 768, the first jump hid the entire spending warning. | On shorter screens, chapter gaps and illustration heights shrink. The full approval rule fits below the leave and hours sections. |
| 3 | At 1440 × 720, the opening cut off the lower card titles. At 768 px high, only 9 px remained below them. | The cover, title and card heights scale down together. All eight links fit at both heights. |
| 4 | Following Contacts could leave it marked while the reader used the FAQ. Clicking the same fragment again could miss the change. | The marker follows the last control used when both sections share the screen. It recognises repeated jumps and accounts for the sticky header. |
| 5 | Searching for “4” put the edition and staff count before Time off. “Section 4” found nothing. | Chapter numbers come first, with or without a leading zero or the word “section”. Passage matches follow. |
| 6 | Keyboard search showed a visual selection without identifying it to screen readers. The placeholder was faint. | The search field identifies the active result, exposes the selected option and uses the handbook’s secondary text colour. |
| 7 | Only the accessible cover label and search named the intended readers. | The cover now says “For new staff” beside the date on desktop and above the version on phones. |
| 8 | Narrow word spaces crowded the title and section headings. The table and FAQ also used tight letter spacing. | Wider word spaces separate display words. The schedule, tools, warning and questions use the body text spacing. |
| 9 | Chapter cards used the same outward arrow as email links. Keyboard focus was hard to see against the blue values panel. | Chapter arrows point down the page. The cards give press feedback and focus outlines contrast with their surroundings. |
| 10 | Both flowers blinked after the clip left the cover. The FAQ illustration kept showing a pending reply when answers appeared. | The flowers and sparkles settle within 1.9 seconds. The reply bubble smiles while an answer is open. Reduced motion skips the movement. |

## Polish round 2 of 3

I fixed the following ten faults, ranked by their effect on reading and navigation.

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | The desktop opening cut across the second row of illustrations and hid four chapter titles. | A shallower cover and shorter cards show all eight links at 1440 × 900 and 1440 × 768. |
| 2 | The desktop clip ended with the FAQ heading offscreen and the first question against the top edge. | Horizontal contact cards leave room for the heading, both open answers and the footer at 1440 × 900. |
| 3 | The FAQ broke the chapter alignment. The controls sat a full page width from the questions. | The questions follow the chapter text column. A pair of illustrated speech bubbles marks the section. The phone heading fits two lines. |
| 4 | Each phone chapter gave its badge a separate row. From section 4, the spending rule sat below the screen. | The badge shares the title line. At 390 × 844 the leave rules, hours and full spending callout fit together. |
| 5 | Underlined amounts resembled links. The spending warning repeated the studio logo. | Patches of chapter colour mark figures and dates. A drawn exclamation mark identifies the approval rule in both themes. |
| 6 | Long jumps could flash through several contents colours. When the FAQ and footer fitted together, the marker could skip to Contacts. | The marker holds the chosen destination during a jump. It accounts for the FAQ position and direct links at the foot of the page. |
| 7 | The planning and presentation days were buried in prose. The Slack rule left a lone word on phones. | A separate paragraph picks out Mondays and Thursdays. The tool list and table avoid short final lines. |
| 8 | Search missed ungrouped amounts and curly apostrophes. Pointer and keyboard input could highlight different results. | Both forms match the original text. One selection follows either input, with chapter colours beside the results. |
| 9 | The cover title sat left of the edition details. The flowers swayed and blinked indefinitely. | The title follows the text margin. The phone edition sits beside the flowers, which now settle after one sequence. |
| 10 | Copy confirmation could disappear above the viewport or behind the phone header. | A tick appears inside the button. Wide screens show the confirmation alongside it. The status stays available to screen readers. |

## Polish round 1 of 3

These are the ten findings in order of impact. This round addressed each one.

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | The tall phone cover pushed both first-row card titles below the fold. The opening fade also hid the title. | The flowers now sit beside the edition details on phones. The title stays visible throughout the entrance. The wide cover adapts to screen height. |
| 2 | The grey contents marker lost the colour cue from the index. Phones hid the current section inside the menu. | Active chapters use their card colours. The phone header names the current section. The contents also track FAQ height changes and fragment links. |
| 3 | The leave notice was buried in a paragraph. Dates and amounts could split across lines. | Each leave rule has its own line or paragraph. Chapter colours emphasise key figures. Dates, times and amounts stay together. |
| 4 | Open FAQs looked much like closed ones. The cross suggested dismissal and answers sat far from their questions. | A plus turns into a yellow minus. Tighter spacing and a short matching rule connect each answer to its question. |
| 5 | Search hid later matches in the same section, including other FAQ answers. | Results show each matching passage, highlight the match and open the selected answer. Editing a query resets the results to the top. |
| 6 | Tight letter spacing crowded the title and headings. The first-week link broke across lines on phones. | Looser spacing and adjusted line heights separate the words. The introduction breaks at sentence boundaries on wide screens and keeps the link together. |
| 7 | Bright cards and heavy grain competed with the text in dark mode. | Each chapter has a softer night colour. The values panel uses a deeper blue at night. The texture is lighter throughout. |
| 8 | The values ran together visually and the final line lacked emphasis. | More space separates the three statements. A hand-drawn coral stroke picks out the last word. |
| 9 | Small phone table headers and repeated bottom rules crowded the schedule and tools. | Table headers have a 12 px minimum. Tool icons align with the first line. Each list ends with one section divider. |
| 10 | Large contact cards separated the first FAQ answer from its question at the end of the desktop clip. | Tighter cards keep the question visible at 1440 × 900. Phones place the drawings beside the addresses. Underlines identify the email links. |

## Needs met

| Need | Implementation |
| --- | --- |
| N01 | The cover gives the title, audience, version and date. |
| N02 | The contents link to every section and mark the current one. |
| N03 | The side navigation stays in view on wide screens. |
| N04 | Eight illustrated cards link to the numbered sections. |
| N05 | A table pairs each weekday with its activity. |
| N06 | The tool list pairs each logo with its name and purpose. |
| N07 | A yellow callout highlights the spending approval rule. |
| N08 | Readers can open several FAQ answers together. |
| N09 | The three values use large display type. |
| N10 | Original flower illustrations, chapter colours, DM Sans and DM Mono give the handbook its identity. |
| N11 | Search covers the handbook, including closed answers, and supports keyboard selection. |
| N12 | Each section offers a copy button and a selectable link if clipboard access fails. |
| N13 | The theme follows the system preference until the reader chooses a mode. |
| N14 | Phones have a sticky header, menu, search and two-column index. |
| N15 | Contact cards link to the supplied Operations and IT addresses. |

## Unmet needs

None. All 15 needs are implemented. The brief supplies a schedule and calls for no charts. The build bundles its scripts, fonts and artwork and respects reduced motion.

## Checks and limits

I rebuilt the React app with Vite and opened the production build in offscreen macOS WebKit.
I compared light and dark screenshots at 1440 × 900 and 390 × 844.
I also checked 1440 × 768 in light mode and 1440 × 720 in dark mode.

In each view I waited two seconds, selected section 4 and scrolled to the FAQ.
I opened the first question, then the third, and scrolled to the end.
The middle answer stayed closed. The other two stayed open. The contents marked Time off, FAQ and Contacts in turn.
No view scrolled sideways.

I checked repeat links, the phone menu, the theme switch, the return link, email addresses, local fonts and handbook text.
“Section 4” selected Time off. “2000” found the learning budget.
Selecting the second “Hobart” result with the keyboard opened the dog policy.

The sandbox blocked Chromium. Offscreen WebKit paused animation and scroll events.
I stepped through animation frames, used instant scrolling and dispatched scroll events.
A simulated clipboard captured all 11 section links. Native clipboard writes and smooth scrolling speed remain unverified.
