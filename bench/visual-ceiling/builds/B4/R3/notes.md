# Lumen Notes 3 launch briefing

> **Summary**
> - **What:** The ten-slide B4 deck at R3.
> - **Who:** Presenters and reviewers.
> - **Decision:** Open [index.html](index.html) directly. All artwork, fonts, styles and plain JavaScript are inline.

**Status:** Polish round 3 of 3 complete. **Read next:** [Presentation controls](#presentation-controls).

## Presentation controls

Use the arrow keys, swipe horizontally or select a slide with the dots. Home and End jump to the first and last slides.

Press G for the slide list or N for presenter notes. Notes sit below the slide and follow it as you page through the deck.
On portrait phones, notes hide the dots to leave more room for the slide. The arrows and slide list remain available.
Press Escape to close the slide list or notes. F toggles full screen where the browser allows it.

## Visual needs met

| Need | Implementation |
| --- | --- |
| N01 | The landscape deck uses a 16:9 frame. Each right-arrow press advances one slide. |
| N02 | A full-bleed cobalt gradient surrounds an original drawing of floating pages, ink and a stylus. |
| N03 | Slide 2 leads with 5.2 hours. A handwritten note carries the 61% figure. |
| N04 | Slide 3 shows the app on a framed tablet with the handwritten launch plan, a search and a linked page. |
| N05 | Three illustrated cards show the features. |
| N06 | Four drawings and arrows trace the steps from writing to sharing. |
| N07 | Slide 6 compares the 39% and 77% reopening rates with large figures and bars on the same scale. |
| N08 | The SVG line chart labels all 12 weekly values. A text alternative lists each week and its value. |
| N09 | Three pricing cards highlight Pro in blue. |
| N10 | The timeline shows the three launch dates and the sign-up goal. |
| N11 | Embedded DM Sans and Caveat pair with a custom ink mark and cobalt palette. The colour scheme follows the device setting. |
| N12 | Slides fade and move in the direction of travel. |
| N13 | Points appear in sequence within each slide. The builds finish before the next 1.5-second cue. Reduced motion shows all points immediately. |
| N14 | Each slide has presenter notes. The notes panel leaves the slide and paging arrows visible. |
| N15 | Portrait phones use a vertical layout, larger controls, stacked cards and a chart with labels clear of the line. |

## Round 1 findings and fixes

The most important faults come first.

1. On phones, the chart line crossed early values and crowded weeks four and five. Labels now follow the slope and alternate near the tail.
2. Tight spacing joined the decimal to the 2 in 5.2. The circle also touched 61%. Wider tracking and a larger oval separate the marks.
3. Outgoing text showed through the next heading. Each slide now fades out before the next heading becomes legible.
4. The chart fill revealed later weeks early. A single moving clip now reveals the line and fill together, with each point timed to its position.
5. Short phones placed the last process icon too close to navigation. Smaller drawings, centred labels and stronger arrows keep the flow clear.
6. The launch line ran past Teams, and the goal looked like body copy. The line now ends at Teams and the target leads the closing sentence.
7. The feature cards stayed bright in dark mode. They now use tinted dark paper, lighter icons and a faint version of the cover grid.
8. Currency letters competed with prices. Smaller AUD labels emphasise the amounts. A yellow bookmark reinforces the blue Pro highlight.
9. The cover stylus landed on a finished stroke. The nib and shadow now move with the final ink stroke.
10. The closing flourish ran behind the text and disappeared off the phone screen. A folded paper plane now follows a loop above the quote.

## Round 2 findings and fixes

Ranked by their effect on the presentation.

1. Presenter notes hid the slide and blocked touch navigation. The slide now fits above the notes, with its controls in reach.
2. On phones, 117 sat on the 100-minute gridline. The taller plot staggers the last labels. A handwritten arrow connects the 63% fall to week 12.
3. The tablet search and link were hard to read on phones. Larger labels, a timed highlight and a matching dark screen make the example clearer.
4. Ink vanished and outgoing text changed colour during transitions. Each slide now keeps its strokes and colours until it fades out.
5. The reopening figures overshadowed the search result. An underline draws attention to 63%. Equal tracks show the change from 39% to 77%.
6. Timeline segments appeared before their destinations. Each now draws towards the next date. Extra space and a handwritten underline separate the goal.
7. The feature limits and billing periods were easy to miss. Stronger type emphasises 41 languages and under 200 ms. Larger prices share a baseline.
8. The closing plane flew straight across its looping trail. It now arrives on the last bend as the ink reaches the fold.
9. Desktop slide targets shifted as the active dot widened. Fixed button widths keep them still, with inset focus rings for keyboard users.
10. Tight lettering crowded the title and the blue glow weakened small white type. Wider spacing and a deeper blue improve legibility.

## Round 3 findings and fixes

Ranked by their effect on the presentation.

1. The chart shrank on short phones. It now adapts its height, staggers labels according to available space and marks each week with a tick.
2. Notes squeezed a 390 × 640 slide to 273 px wide. It now uses 346 px, with larger controls and a single navigation row.
3. The header lost contrast between blue and pale slides. Its colours now switch with the background. Unfinished builds retain their strokes during the exit fade.
4. The public launch was easy to miss among three equally prominent dates. A yellow highlight now picks out 20 April, echoing the tablet search.
5. The stylus ran ahead of the ink between keyframes. The nib, shadow and stroke now move at the same pace.
6. The tablet crowded the desktop controls. A slightly smaller frame adds space. Larger phone labels and a wider link make the search result clearer.
7. The process arrows arrived late and looked faint on phones. Stronger strokes and earlier starts guide the eye towards each new step.
8. The feature icons showed handwriting and people without showing conversion or sync. The drawings now pair ink with type and surround people with sync arrows.
9. The yellow note dominated dark mode. Warmer paper, a lifted corner and looser spacing around the decimal keep the emphasis on 5.2 hours.
10. Pricing cards had faint spines and a small phone bookmark. Deeper edges, larger amounts and a darker Pro cover make the plans easier to compare.

## Unmet needs and verification

All 15 needs are covered. Landscape uses 16:9. Portrait reflows the slides vertically to keep text and the chart legible.

I reviewed all ten slides in offscreen WebKit at 1440 × 810 and 390 × 844 in light and dark modes.
Each run waited two seconds, then sent nine right-arrow key events 1.5 seconds apart. Every event advanced one slide, ending on the close.

Offscreen WebKit paused animations. I sampled transitions and checked that every build had finished at 1.25 seconds.
Live playback smoothness and full screen remain unverified.

I also checked 1440 × 900 and 390 × 640, including presenter notes.
Checks covered all 12 chart values, label spacing, the slide list, keyboard controls, slide buttons, simulated swipes and reduced motion.
