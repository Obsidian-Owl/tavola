# Lumen Notes 3 launch briefing

[Open the ten-slide deck](index.html). The single HTML file works offline.

Use Right Arrow and Left Arrow to page through the deck. Back, Next and Restart also select slides.
Open **Notes** for presenter cues. On slides 4, 5, 8 and 9, choose **Reveal** and select a numbered point.
Close the panel with Escape or its close button. Select the slide number to resume arrow paging.

## Polish round 3 of 3

The ten biggest faults are below, in priority order.

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | At 1440 × 810, slides 2–10 lost about 34 px at the top and 40 px at the bottom. | Added compact artwork for each slide at shorter desktop and phone heights. The selected slide now fits in each tested view. |
| 2 | The controls and headings started at the page edge, well left of the artwork. A separate background split each slide in two. | Aligned both rows with the text below using vermilion rules. Extended the page colour to the illustrated horizon. |
| 3 | The weekly table occupied a narrow strip. Its heading repeated the illustration and the two sets of columns were hard to distinguish. | Added a caption, wider columns and ruled headers with different colours for light and dark mode. All twelve values remain HTML table cells. |
| 4 | Reveal opened with all the points collapsed. Short answers such as dates were easy to miss. | Opened the first point by default. Added larger illustrated answers and separators between the numbered controls. |
| 5 | The launch label sat far from the product name. The numeral 3 dropped below the name. | Moved the label beside the sunburst, aligned the numeral and gave the tagline its own space. |
| 6 | The weekly basis of the 5.2 hours appeared only in a smaller, repetitive heading that wrapped on phones. | Put “hours a week” beside the number. The heading now identifies what costs teams that time. |
| 7 | The comparison labels were faint and too far from the percentages on phones. | Increased their weight and moved the labels and percentages closer together. Centred the arrow between the figures. |
| 8 | The Pro card said “Unlimited” without naming the item. The lower comparison had only one label. | Named the notebooks on the card and labelled the inclusion beside the monthly price. |
| 9 | The phone process leaned left. The launch dates had uneven digit heights. | Shifted the four connected steps towards the centre and used lining numerals for the dates. |
| 10 | Presenter cues ran together and the weekly results panel omitted the figures the presenter needed. | Separated the prompts, added both endpoint values and included the Escape shortcut in every notes panel. |

## Visual needs

| Need | Result | Coverage and limits |
| --- | --- | --- |
| N01 | Partial | Native radio controls support arrow paging. The deck works at 1440 × 810. HTML alone cannot lock the canvas to 16:9. |
| N02 | Partial | A gradient landscape fills the available width. The browser retains its page margin. |
| N03 | Met | The problem slide leads with 5.2 hours a week. |
| N04 | Met | A framed tablet shows handwriting, recognised text and a linked page. |
| N05 | Met | Three illustrated feature cards stack on phones. |
| N06 | Met | Arrows connect writing, reading, linking and sharing. |
| N07 | Met | The comparison shows 39% before the pilot and 77% after it. |
| N08 | Substituted | R1 requires a table for the weekly series. Read weeks 1–6 down the left and 7–12 down the right. |
| N09 | Met | Vermilion highlights Pro among the three pricing cards. |
| N10 | Met | The three launch dates run horizontally on desktop and vertically on phones. |
| N11 | Partial | The illustrations use local fonts and light and dark palettes. The browser controls the typography and colours of native HTML. |
| N12 | Unmet | R1 excludes CSS and scripts for animated slide transitions. Only the browser controls scrolling when focus moves. |
| N13 | Partial | Reveal shows one enlarged point at a time on four slides. The illustrated overview stays visible. Arrow keys advance whole slides. |
| N14 | Met | Every slide has a Notes button. The panels require a browser with native popover support. |
| N15 | Met | The device viewport and compact pictures support phone viewing. Artwork changes at 680 px. |

## Round 3 verification

Tested the local HTML file in headless Chromium with JavaScript disabled and the network offline.
Checked all ten slides in light and dark at 1440 × 810, 1440 × 900, 390 × 780 and 390 × 844.

In each run, slide 1 received focus on load. After two seconds, nine Right Arrow presses at 1.5-second intervals selected slides 2 through 10.
The focused slide fit vertically at every stop. No horizontal overflow or external requests occurred.

Checked Left Arrow, Back, Next, Restart, all ten Notes panels and all thirteen points in the four Reveal panels.
Verified the email link without sending a message. Compared all twelve weekly values with the brief.
Parsed every embedded SVG and checked the file for scripts, styles and missing control targets.

Browser focus behaviour, local fonts and viewport height can change the framing outside these tests.
The earlier verification sections describe previous builds.

## Polish round 2 of 3

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | Lists and repeated headings crowded the left edge between the illustrations. | Kept one short heading and a single row of controls. Each radio announces the slide number and heading. |
| 2 | The decorative waves dominated the tagline, pilot result and launch goal. | Gave the lower panels large takeaways, a smaller horizon and a consistent progress row. The close echoes the handwriting on the tablet. |
| 3 | Opening presenter notes moved the artwork and changed the framing. | Put the cues and supporting text in native HTML popovers. Opening and closing them preserves the scroll position. |
| 4 | Repeated lists competed with the illustrations and several points could stay open together. | Grouped each sequence under Reveal. Opening a numbered point closes the previous point in that group. |
| 5 | The stylus crowded the linked page on the tablet. | Moved the pen clear of the text and adjusted the tablet angle and size. |
| 6 | The digits in 5.2, the percentages and weekly totals sat at different heights. | Used lining numerals for the comparisons and retained the serif lettering for the surrounding text. |
| 7 | Week numbers and minutes sat off centre under their headings. | Aligned the two column pairs, gave weeks two digits and added space below the table. |
| 8 | The four process icons left the division of work unclear. | Labelled the first step “You” and the following three “Lumen”. Darkened the light-mode arrows. |
| 9 | All plans used the same symbol and the prices blended into the billing terms. | Drew separate notebook and team icons, reserved the sunburst for Pro and set both prices in bold. |
| 10 | Shorter screens cropped the cover and left little room around the timeline and footer. | Added compact cover artwork, adjusted the footer spacing and highlighted the full public launch label and date. |

## Round 2 verification

Opened all ten slides offline in headless Chromium at 1440 × 900, 1440 × 810 and 390 × 844 in light and dark modes.
Also checked 390 × 780 in dark mode. No horizontal overflow or external requests occurred.

In each run, slide 1 took focus automatically. After two seconds, nine Right Arrow presses at 1.5-second intervals selected slides 2 through 10 in order.
Checked reverse paging, Back, Next, Restart, all ten note panels and all thirteen reveal points.
Checked the contact link without opening an email client.

The shorter views crop some outer artwork on slides 2–10. Native focus scrolling, viewport height and local fonts affect framing.
Checked all twelve weekly values against the brief. Parsed all 88 embedded SVG variants and checked the HTML and images for scripts and styles.

## Polish round 1 of 3

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | Neighbouring slides showed above and below the current slide. | Resized both illustrations around the browser’s focus position. Each tested view now shows one slide with disclosures closed. |
| 2 | Figure margins reduced the phone artwork to 294 px and inset the desktop cover. | Moved pictures directly into each section. Phone artwork now spans 374 px. |
| 3 | The notebook dominated the weekly results and the table columns ran together. | Paired 312 and 115 with their weeks above the table. Separated the column pairs and emphasised both endpoints. |
| 4 | Navigation wrapped mid-link and following links interrupted keyboard paging. | Shortened the navigation and connected Back, Next and Restart directly to their destination radio controls. |
| 5 | The pale artwork glared in dark mode and the footer rule disappeared. | Added dark artwork through picture sources, with plum backgrounds, warm lettering and lighter rules. |
| 6 | Small type crowded the phone feature and pricing cards. | Increased card heights, enlarged supporting text and gave the second line of pricing room. |
| 7 | The proof slide separated the measure from the percentages and shrank the comparison labels. | Placed “Notes reopened” above the comparison and centred each label over its figure. |
| 8 | The phone process arrows floated beside the labels. | Connected consecutive icons vertically and aligned all four step names. |
| 9 | The tablet labels were difficult to read on phones. | Enlarged the device and its type, widened the text column and moved the divider. |
| 10 | A repeated footer left a large gap below the copy. | Varied the engraved lines by slide and aligned the wordmark and progress dots across the sequence. |
