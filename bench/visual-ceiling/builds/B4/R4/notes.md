# Lumen Notes 3 launch briefing

Open [the deck](dist/index.html) directly. Keep the assets folder beside the HTML file.
Run `npm run build` in this folder to rebuild it from [the React source](src/main.jsx).

## Polish round 3 of 3

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | On phones, several weekly values looked closer to a neighbouring point than their own. | Drew short lines between each value and its point. A handwritten 63% decrease points to the final week. |
| 2 | The white tablet overpowered the title in dark mode. | Gave the tablet dark dotted paper, pale handwriting and warm highlights. Matched the toolbar and link colours to the paper. |
| 3 | The stylus pointed at empty paper in the product image. Both search hits appeared at once. | Aimed the stylus at 1 June. The two highlights sweep across the handwriting in order as the date links appear. |
| 4 | The 20 April oval crowded nearby labels on shorter phones. Desktop dates sat off-centre. | Scaled the oval and dates to the available height. Centred each desktop milestone on its dot and the goal under the timeline. |
| 5 | The 63% result looked smaller than the surrounding desktop headline. Bars separated the comparison labels from their figures. | Enlarged 63% and moved Before and After directly below 39% and 77%. |
| 6 | Process arrows crowded the examples and pointed into empty space during the reveal. | Shortened the arrows and timed each stroke to meet the next step in both layouts. |
| 7 | Italics ran into adjacent words, especially in “Three features”. The decimal point in 5.2 crowded the 5. | Adjusted the spacing where Inter meets Newsreader and opened up the figures on the problem slide. |
| 8 | The pricing cards looked flat beside the illustrated features. Billing terms were small beside the rates. | Shaded the notebook spines, added edge shadows and enlarged the desktop billing terms. |
| 9 | The closing flight path started abruptly, well away from the contact link. | Drew separate desktop and phone paths from the email towards the plane. Each follows the direction of the page. |
| 10 | Empty space above and below the phone preview left little room for the slide in presenter mode. | Used the space reserved for navigation to enlarge the preview. The controls stay outside it. |

## Round 3 verification

Opened the production build from disk in offline headless Chromium at 1440 × 810 and 390 × 844 in light and dark modes.
After two seconds, nine Right Arrow presses at 1.5-second intervals reached all ten slides in order.
All builds finished before the next press. The browser reported no page errors, failed requests or network loads.

Checked the 12 weekly values against the brief and verified the email link target.
Checked all ten presenter prompts with reduced motion at both sizes. They fitted without scrolling.
Also checked 390 × 664, 390 × 760, 1440 × 720 and 1440 × 900 with reduced motion.

## Polish round 2 of 3

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | The tablet repeated the cover sketch at the expense of the search results. Linked dates were tiny on phones. | Reduced the plane to a margin sketch. Set each date in larger type beneath its handwritten milestone and revealed the links in sequence. |
| 2 | Presenter notes hid the title and much of the slide. | Placed the prompt beside a slide preview on desktop and below it on phones. Isolated its type from the slide styles. |
| 3 | Chart gridlines ran through values. The final weeks were hard to separate on phones. | Added guides to the week numbers. Cleared the grid behind the labels and staggered larger values above and below the line on phones. |
| 4 | Four toolbar icons repeated the verbs without showing what happened to a note. | Followed 9 March through handwriting, recognised text and a linked date. The paper plane carries the final step. |
| 5 | The cover stylus nearly touched the phone controls. The frosted footer stopped abruptly on wider portrait screens. | Raised the tablet and extended the frosted background to both edges. Removed the extra footer panel below the product image. |
| 6 | The public launch was easy to miss. The equal intervals looked uneven. | Spaced the three milestones evenly and drew an ink oval around 20 April. |
| 7 | The comparison arrowhead started drawing in mid-air. The two bars resembled navigation progress. | Drew the shaft first and timed the arrowhead to meet it. Thickened the bars to make their proportions clearer. |
| 8 | The headings jumped vertically between the feature, process, pricing and launch slides. | Set the four headings on a common baseline in each layout. |
| 9 | The price cards lost the notebook character of the feature cards. The Teams billing period sat slightly below the price. | Added stitched spines and a ribbon on Pro. Kept each billing phrase together beside its price on desktop and below it on phones. |
| 10 | The last plane slid in with its entire trail already attached. The email was easy to miss. | Animated the plane and dashed trail separately, then drew an underline beneath the contact link. |

## Polish round 1 of 3

The ten findings appear in priority order.

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | The stylus covered the plane on phones. The ring crowded the 3. | Moved the stylus clear of the wing, cropped the checklist and gave the numeral more space. |
| 2 | The chart lacked a labelled scale. Small labels made the change hard to read on phones. | Labelled both axes, raised the values above the line and emphasised 312 and 115. |
| 3 | The product image repeated the cover without showing search or links. | Highlighted both handwritten matches for “Launch” and showed the linked dates on the tablet. |
| 4 | Small toolbar icons left the feature cards looking empty. | Drew three larger illustrations on dotted paper for ink conversion, automatic links and page sync. |
| 5 | The comparison arrow pointed below the figures. Orange type faded against the light background. | Centred the arrow on the figures, added proportional bars and darkened the orange text in light mode. |
| 6 | The 61% finding looked like a footnote. | Set it on its own line beside the pen tangle. The 5.2 hours remain the main statement. |
| 7 | Thin arrows touched the steps on phones. The caption left a short fragment on its last line. | Drew distinct vertical arrows with space at each end and kept each verb with its object. |
| 8 | Billing periods sat apart from prices. Free had an empty row. | Grouped prices with their billing periods and aligned plan benefits across the cards. |
| 9 | The timeline extended past its milestones. The sign-up goal was easy to miss. | Stopped the line at the first and last dates and enlarged the underlined goal. |
| 10 | Slides briefly went blank. Labels appeared ahead of the chart line and the summary preceded the last step. | Kept incoming titles visible, synchronised the labels with the line and delayed the summary until Share appeared. |

## Needs met

| ID | Delivery |
| --- | --- |
| N01 | Ten 16:9 slides support arrow keys, Page Up, Page Down, Home and End. |
| N02 | The cover uses a full-bleed gradient with an original tablet and stylus illustration. |
| N03 | The problem slide leads with 5.2 hours and reveals the 61% figure next. |
| N04 | A framed tablet shows two highlighted search matches and three linked dates in a handwritten launch plan. |
| N05 | Three illustrated cards use pen, link and sync icons. |
| N06 | Arrows connect four steps using the handwritten beta date as the example. |
| N07 | The pilot comparison pairs 39% before with 77% after. |
| N08 | The line chart labels all 12 weekly values in search minutes per person. |
| N09 | Three pricing cards highlight Pro in orange. |
| N10 | The timeline shows all three dates and the sign-up goal. |
| N11 | The deck bundles Inter, Newsreader and Caveat. Orange ink appears on light or dark paper according to the system theme. |
| N12 | Slides fade and move into place. The progress line follows the current slide. |
| N13 | Points appear in sequence automatically so each right arrow advances one full slide. Reduced motion shows everything immediately. |
| N14 | Press N or select the notes icon to see the prompt alongside the slide preview. Press Escape to dismiss it. |
| N15 | Portrait phones use a single-column layout with swipe and button navigation. |

## Unmet needs

None. Presenter notes share the slide window, so viewers can see them during screen sharing.

## Round 2 verification

Opened the production build from disk in offline headless Chromium at 1440 × 810 and 390 × 844 in light and dark modes.
Waited two seconds, then pressed Right Arrow nine times at 1.5-second intervals.
All four runs showed slides 1 to 10 in order. Each reveal finished before the next keypress.

Checked all 12 chart labels and the email link. The browser reported no page errors, failed requests or network loads.
With reduced motion enabled, every slide appeared immediately. All ten prompts fitted beside or below the preview without scrolling at both sizes.
Tested keyboard paging, navigation buttons, full screen, notes controls and simulated phone swipes.
