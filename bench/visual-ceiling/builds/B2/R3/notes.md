# B2 incident review, R3

Open [index.html](index.html) directly. The file contains Inter, SVG artwork, CSS and plain JavaScript. It makes no network requests.

## Polish round 3 of 3

### Ten faults and fixes in priority order

1. **Chart details competed with the data.** The tooltip floated over the plot and repeated the peak label. Readings now replace that label above the plot. The guide follows the active point.
2. **Chart annotations only worked in one direction.** Selecting Alert, Cause found or Revert now highlights the matching timeline row. Select it again to clear the highlight. The labels support touch, Enter and Space.
3. **Crossings looked like branches.** The config line now breaks where it crosses a call. Dots mark actual branches. Inspecting a service outlines its direct neighbours.
4. **Pinning was invisible.** A pin icon and text now distinguish a preview from pinned service details. Selecting the same service again releases the pin.
5. **Unexpected scrolling on phones.** A cue above the events explains the jump to the chart. The chart reserves space for the return control so the panel stays steady.
6. **Impact values lost alignment.** At 861 and 1221 px, the merchant label wrapped and pushed its value down. A wider column and shared grid rows align the figures.
7. **The opening felt cramped.** Looser headline spacing and a lighter weight separate the letters. The server stack sits further inside the margins. The vents and side panels now show their intended textures.
8. **The example floor was hard to compare.** The capacity bar now marks the YAML example’s floor of 150 against the required 200 and actual 20 connections.
9. **The first deadline came last.** The table now starts with the token latency alert due 10 November. Owners and dates align with the first line of each action on phones.
10. **Timeline dots lagged behind the line.** The line catches up faster after a jump. Each dot expands as the line arrives. Selections appear at full size immediately. Reduced motion skips both effects.

## Needs met

| IDs | Implementation |
| --- | --- |
| N01, N02, N11 | The header shows the date, duration and red SEV-1 badge. Five tiles show the impact. |
| N03, N04 | Arrows distinguish calls and reads from dashed config pushes. Hover, focus or tap the red token service to inspect the pool and latency. |
| N05, N16 | The vertical timeline draws on scroll. Reduced motion shows the complete line immediately. All times use AEDT. |
| N06, N07 | The chart shades 14:02 to 14:49 and marks the alert, discovery of the cause and revert. |
| N08, N09, N10 | The root cause callout accompanies the syntax-coloured YAML example. The table lists actions and owners in due date order. |
| N12, N13 | Chart marks respond to hover, focus and tap. Selecting an event highlights its time. The three chart labels also select their timeline rows. |
| N14, N15 | The page follows the system colour scheme and offers a theme switch. On phones, the diagram reflows and selecting an event brings the chart into view. |

## Unmet needs and data limits

None of the 16 needs remain unmet. The brief supplies 11 error rates at five-minute intervals. The chart connects those eleven points with straight lines. Event markers show time without assigning an unmeasured percentage.

## Browser checks

Ran the clip path before and after the changes in offline headless Chromium at 1440 × 900 and 390 × 844, in light and dark. After two seconds, I scrolled to the diagram and hovered the token service. Its connections, pool reduction and latency appeared. I selected 14:38 on the timeline, scrolled to the chart and hovered 14:15. The tooltip showed 38% while the revert stayed selected.

Checked touch input on eight services, eight events, three chart annotations and eleven readings. Verified keyboard activation of chart labels, the phone return control, theme switching and reduced motion. The document fit all 15 tested widths from 320 to 1440 px. Chromium reported no page errors or external requests.

## Polish round 2 of 3

### Ten faults and fixes in priority order

1. **Misleading event values.** The 14:49 diamond sat above 0.1% even though the incident closed below that threshold. A diamond above the plot and a vertical line now mark each selected time. Only measured rates have points on the curve.
2. **Hard-to-find readings.** Small targets left gaps as the pointer crossed the chart. Each reading now responds across a continuous band. The tooltip favours space clear of the selected time.
3. **Lost place on phones.** Choosing an event scrolled past the timeline. The chart now names the event and offers a return button that restores focus to the selected row.
4. **Unlabelled peak.** Readers had to estimate the peak from the grid or hover. A leader now identifies 38% directly. Fine borders mark both edges of the shaded outage.
5. **Uneven phone diagram.** Five rows left a blank corner and a long route around the right edge. Four paired rows shorten the routes and separate the two arrows entering the token service.
6. **Fleeting service details.** Moving off a service erased its details. Click or tap to pin them. The token strip emphasises the pool reduction and latency. Only linked config paths animate, and reduced motion disables the animation.
7. **Ambiguous timeline selection.** Hover and selection shared a fill. A blue edge and tinted row now distinguish the selection. Wider gaps separate times and events from the animated line.
8. **Buried scale of the failure.** Readers had to compare the pool sizes in prose. The root cause panel now shows 20 of 200 required connections on a segmented bar.
9. **Crowded opening.** The heading had little space between words and the phone metadata clustered on the left. Wider spacing and a summary that leads with impact make the opening easier to scan.
10. **Weak due-date column.** Deadlines blended into the owner column. Right alignment, tabular numerals and stronger type give dates a consistent edge. The phone table retains short month names.

## Polish round 1 of 3

### Ten fixes in priority order

1. **Obscured services.** The token tooltip covered the risk service on desktop and the vault connection on phones. A strip below the diagram now shows service details.
2. **Ambiguous readings.** The chart suggested a reading every minute and placed the 13:58 merge at zero. It now states the sampling interval and shows only a time cursor before the first reading.
3. **Overlapping chart details.** Tooltips could obscure marks and labels. They now fit beside the line, with a guide and halo identifying the active reading.
4. **Hidden event times.** The staggered chart labels required hovering to see times. The three labels now share a baseline, show times and highlight the selected event.
5. **Crowded arrows.** Two config arrows shared a narrow gap on phones. Separate routes, clearer arrowheads and highlighting make the selected service’s connections easier to follow.
6. **Tight headline.** The title letters almost touched. Wider spacing separates the letters, and the summary now leads with change 4471 and the pool reduction.
7. **Broken units.** The timeline left the unit in “9 s” on its own line. Narrower gutters give events more space and keep quantities together.
8. **Disconnected motion.** Several timeline segments started drawing at once. One continuous line now reaches each event in order as the reader scrolls.
9. **Weak contrast and small labels.** Dark panels blended together and phone labels were hard to scan. Stronger borders and larger labels improve separation.
10. **Split due dates.** Day and month wrapped onto separate lines on phones. Short month names keep dates together and leave space for the action and owner.
