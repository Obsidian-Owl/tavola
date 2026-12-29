# Lumen Notes 3 launch briefing

Open [the deck](index.html) offline. The file contains all ten slides, both fonts, their licence, the illustrations and the chart. It uses HTML and CSS with inline SVG. It contains no scripts.

## Polish round 3 of 3

### Ten faults in priority order

1. Slide 3 repeated the cover title. “Find what you wrote.” now introduces the tablet demonstration. The search query and launch plan link are larger.
2. The chart left the main result on the previous slide. A handwritten “63% less time” now points to week 12. The desktop endpoint labels sit clear of the dots.
3. Opening Notes on short phones shrank the weekly values. A compact heading now leaves the chart 91% of the slide width at 390 × 660.
4. Arrowheads appeared before the lines reached them. Separate strokes now finish each arrow on the cover, process and comparison slides.
5. The sevens in 77% nearly touched. Wider spacing separates the digits. Only the figure in the search time sentence gets the yellow emphasis.
6. The feature illustrations repeated the same entrance. The marker now sweeps under the letters. The link appears between pages and the sync arrow draws around the sheet.
7. The sticky note split “never read again” across lines. A wider sheet keeps the phrase together and a pen stroke underlines it.
8. The underline under 20 April broke at the letter p. A hand-drawn ring now clears the date, timeline marker and public launch label.
9. The Pro card left “Unlimited” unexplained. It now says “Unlimited notebooks”. On phones, the stars sit beside the plan name.
10. The close offered a forward arrow that returned to the cover. A restart symbol now signals the loop. A final pen stroke underlines “Find it anywhere.”

### Round 3 checks

Opened all ten slides offline in headless Chromium at 1440 × 810 and 390 × 844 in both light and dark modes.
After two seconds, nine right-arrow presses at 1.5-second intervals reached slide 10 in all four runs.
All animations had finished at the 1.2-second check on each slide. No external requests or page errors occurred.

Reviewed intermediate frames and checked all twelve labels and plotted positions against the brief in both charts.
Checked reverse paging, the progress marks, both arrow controls, restart, reduced motion and presenter notes, including at 390 × 660.

## Polish round 2 of 3

### Ten faults in priority order

1. Search was only a small icon on the tablet. The query “20 April” now appears letter by letter, then the matching handwritten date lights up.
2. Generic symbols repeated the features without showing how a note changes. Four illustrations now follow 20 April from ink to a shared page.
3. The Free card put “3” where the other plans showed prices. It now shows three drawn notebooks and lists the allowance alongside the other benefits.
4. The final phone chart labels floated between weeks. Short lines now connect them to the points. Vertical guides track each week, and a yellow line improves dark mode contrast.
5. The 61% note competed with the first figure on entry. It now lands after the ring closes around 5.2.
6. The cover arrow pointed towards the title and the paperclip touched the ink. The arrow now leads to the sketch, with clearance around the clip.
7. The pilot size and duration came after the comparison. They now introduce the figures, with a separate closing line for the 63% fall in search time.
8. The launch target looked like a footnote. A broad yellow mark now emphasises 250,000, with the deadline alongside on desktop and below on phones.
9. Headings shifted between slides with similar layouts. Features, process and pricing now share a title position at each size.
10. Opening Notes moved keyboard focus without a visible way back. A shortcut appears beside Notes on focus. An underline marks the current number during keyboard paging.

## Polish round 1 of 3

### Ten faults in priority order

1. Presenter notes covered the final week labels on slide 7. The cues now occupy the progress strip, with separate space below portrait slides.
2. The chart shaded an unexplained baseline and left its grid unlabelled. Both plots now start at zero, label minutes and highlight 312 and 115.
3. The pricing cards gave the largest type to plan names. Larger figures and aligned billing periods make AUD 9 and AUD 15 easier to compare.
4. Ten phone navigation targets shared less than 100 px. They now span a separate row, with a thicker mark for the current slide.
5. The graph revealed values ahead of the line. The fill, stroke and labels now advance together. Process arrows and timeline segments also follow each step.
6. The tablet crowded the copy and the stylus crowded the search control. A wider gap, repositioned stylus and drawing tools clarify the demonstration.
7. Feature icons repeated the process symbols on the next slide. New sketches show handwriting, linked sheets and shared pages on dot paper.
8. Tight spacing crowded the title and the pen nearly reached the footer. The cover has looser lettering, more line spacing and a shorter stylus.
9. The ring crossed the 5.2 figure and the phone layout split “340 people”. The ring now clears the digits and the pilot details stay together.
10. The launch timeline left a large gap on the right. The dates now sit under centred markers on desktop, with 20 April emphasised in both layouts.

## Visual needs met

| Need | Implementation |
| --- | --- |
| N01 | A 16:9 desktop stage uses an initially focused radio group for left and right arrow paging. The arrows and progress marks also accept clicks or taps. |
| N02 | A full-bleed gradient frames an original illustration of clipped paper, an ink flower and a stylus. |
| N03 | Slide 2 circles the 5.2 hours lost each week. A separate note carries the 61% figure. |
| N04 | A framed tablet shows a search for a handwritten date and a link to the launch plan. |
| N05 | Three illustrated cards cover ink to text, links and shared pages. |
| N06 | Arrows connect four drawings of the same date as Lumen reads, links and shares it. |
| N07 | Large before and after figures compare 39% with 77%. The slide also gives the pilot size, duration and search time result. |
| N08 | The line chart labels all twelve weekly values. Both plots link the points to their weeks. The phone plot staggers the final labels. A handwritten annotation points to week 12. |
| N09 | Three pricing cards highlight Pro in yellow. |
| N10 | A timeline connects all three launch dates and circles 20 April. The sign-up target appears below it. |
| N11 | Embedded DM Sans and Caveat pair with ink, paper and yellow. The palette follows the device’s colour scheme. |
| N12 | CSS animates slide entrances and draws the chart line. Reduced motion shows the final states immediately. |
| N13 | CSS reveals points in sequence on entry. Each build finishes before the next scheduled keypress. |
| N14 | The Notes control replaces the progress marks with the current cue. The slide count and paging controls remain available. |
| N15 | Portrait phones use a vertical layout with stacked cards, a vertical timeline and touch controls. |

## Limits

The deck covers all fifteen needs. R2 and the nine-key sequence limit how paging, builds and presenter notes work.

- Arrow keys page while the slide group has focus. From Notes, press Shift+Tab to return to that group.
- Builds run automatically. Separate keypresses for each point would interrupt the specified nine-key path.
- Notes share the presentation screen. They are visible to anyone viewing that screen. The single script-free file has no synchronised private presenter window.

## Round 2 checks

Reviewed all ten slides offline in headless Chromium at 1440 × 810 and 390 × 844 in light and dark modes.
Each of the four runs started on slide 1. After two seconds, nine right-arrow presses spaced 1.5 seconds apart reached slide 10.
Each slide had finished animating by the 1.2-second check. No external requests occurred.

Checked intermediate animation frames, reduced motion, reverse paging, progress marks, both arrow controls and keyboard focus after opening Notes.
Checked each slide with and without presenter cues, including at 390 × 660. Both plots match all twelve weekly values and their positions on the scale.
