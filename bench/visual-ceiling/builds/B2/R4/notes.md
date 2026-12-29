# Checkout outage incident review

> **Summary**
> - **What:** The R4 React and Vite build for B2.
> - **Who:** Engineering and support leads.
> - **Decision:** Open [the built report](dist/index.html) with its adjacent assets directory. The report works offline.

**Status:** Polish round 3 of 3 complete. **Read next:** [Ranked fixes](#ranked-fixes).

## Ranked fixes

| Rank | Fault in round 3 | Change |
| --- | --- | --- |
| 1 | At 14:31 and 14:49 the diamond could sit at the top of the chart, far from the curve. | Crowded diamonds now sit 24 px above their intersections. The halo stays on the curve. The 13:58 caption identifies the first reading at 14:00. |
| 2 | Hovering over another flag replaced the selected event’s guide and caption while its flag stayed highlighted. | The selected flag, guide and caption stay together. Hovering over another flag emphasises its dashed line. |
| 3 | Reading the rate required looking away from the point to the top right corner. | The horizontal guide now ends at the exact rate on the vertical axis. The header keeps the time and rate together. |
| 4 | Moving the pointer away from a clicked service cleared its details. | Click or tap to pin a service. After a preview, the pinned service returns. Select it again or press Escape to clear it. |
| 5 | The token detail showed the connection loss only as two numbers. | A ten-segment bar falls to one segment beside the change from 200 to 20. |
| 6 | The phone layout explained how to select an event only after the list. | A short instruction precedes the list. Larger event text makes the rows easier to scan. |
| 7 | Moving dashes overlapped stationary dashes on shared routes. Gaps made crossings hard to follow. | Config dashes move together. A continuous blue arc separates each crossing from the request path. |
| 8 | Pins ahead of the drawing line looked identical to those behind it. | Each pin fills as the line reaches it. Reduced motion shows the complete timeline immediately. |
| 9 | The phone layout split “200 connections” and left “log” alone in the 14:31 caption. | The quantity stays together. Phone captions balance their lines. |
| 10 | Keyboard focus skipped past the links after opening the phone menu. | Opening the menu focuses the first link. Escape returns focus to the menu button. Both header buttons have larger touch targets. |

## Needs met

| Needs | Implementation |
| --- | --- |
| N01, N02, N11 | The header shows a red SEV-1 badge, date and duration. Five impact tiles include refunds and the absence of double charges. |
| N03, N04 | Arrows distinguish calls from config pushes. The token service has a red outline and warning icon. Hover, tap or focus reveals the pool change and latency. |
| N05, N16 | The vertical timeline shows all eight AEDT events. The line draws on scroll and respects reduced motion. |
| N06, N07 | The line joins the 11 supplied readings. Shading spans 14:02 to 14:49. Markers identify the alert, cause discovery and revert. |
| N08, N09, N10 | The root cause callout sits beside syntax-coloured YAML. The action table lists all three changes, owners and due dates. |
| N12, N13 | Hover, focus or tap a reading for its exact value. Selecting an event marks its time and displays its description. |
| N14, N15 | The report follows the system colour scheme. The phone layout rearranges the diagram, timeline, chart and table. |

## Limits

No visual need was omitted. The brief gives readings every five minutes. Event guides between readings show time without claiming a measured rate. The 13:58 guide precedes the first reading.

## Verification

Vite built the React report in `dist`. All HTML and CSS asset references resolve to bundled files.

I opened the production report in offscreen WebKit at 1440 × 900 and 390 × 844 in light and dark modes.
All four views fit their viewport widths.

After two seconds, I scrolled to the diagram and hovered over the token service.
I scrolled to the timeline, selected 14:38, scrolled to the chart and hovered over 14:15.
Every view showed 38% at 14:15 with the revert still selected and all six time labels visible.

All 172 checks passed across the four views.
They covered eight services, eight timeline events, three chart flags, eleven readings and the partial and complete timeline.
The phone checks also covered Previous, Next, menu focus and Escape.

The sandbox blocked Chromium. WebKit used simulated input.
I advanced the entrance, config flow, pool change and timeline animations manually. Real-time playback remains unverified.

## Round 2 history

| Rank | Fault in round 2 | Change |
| --- | --- | --- |
| 1 | Hovering over 14:15 hid the 14:10 and 14:20 labels on phones. | All six time labels stay in place. A red pointer locates the reading between ticks. |
| 2 | The header already showed 38% at rest. Hovering over the peak gave little feedback. | A ring, two guides and a tinted readout identify the active reading. The selected event stays blue. |
| 3 | The cause and revert guides met the edges of their labels. | Short angled lines connect each label’s centre to the exact event time. |
| 4 | Gaps interrupted config paths at crossings. The phone request path shifted sideways at checkout. | Curved crossings separate the routes. Phone nodes follow two fixed columns. |
| 5 | The token service barely changed on hover. Its pool change and latency were buried in prose. | The diagram emphasises the token service and its neighbours. The detail strip separates the pool change from the latency reading. |
| 6 | Navigation still highlighted System when the timeline filled the desktop view. | The active section follows the heading entering the upper third of the viewport. |
| 7 | The blue line stopped short of the visible 14:49 pin. | The line now reaches the final pin when the timeline is centred. |
| 8 | Comparing events on a phone required scrolling back to the list each time. | Previous and Next change the selected event below the chart. Timeline returns to the list. |
| 9 | The desktop summary split “At the peak” across lines. | The phrase stays with 38% and the paragraph balances across three lines at 1440 px. |
| 10 | The phone root cause paragraph left “floor” on a line alone. | Balanced wrapping keeps the final phrase together at 390 px. |

## Round 1 history

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | The peak tooltip covered the rising curve and nearby readings. | The chart header shows the exact rate and time. A red guide marks the same time on the axis. |
| 2 | The token tooltip hid the config route and the phone checkout label. | A reserved strip below the diagram shows service details without covering the routes. |
| 3 | Event labels lacked times. The selected event looked like a measured rate. | Each flag shows its time. A blue diamond marks the event and moves clear of nearby red readings. |
| 4 | The risk branch competed with the token path during inspection. | Hover, focus or tap emphasises direct connections and traces the config push. |
| 5 | The desktop list ended above the chart. Hover looked like selection. | The list spans the chart height. A selected row shares the chart’s diamond and keeps its highlight. |
| 6 | The scroll line lagged and relied on a mask at the last event. | The line now follows the measured distance between the first and last pins with a shorter transition. |
| 7 | The phone axis stopped labelling times at 14:45. The shaded window had faint edges. | Larger labels run through 14:50. Two boundary lines define the incident window. |
| 8 | Tight lettering crowded the title. The phone summary stranded AEDT on a new line. | Looser headings and an unbroken time range improve scanning. |
| 9 | The peak blended into the other impact figures. The currency label crowded the refund amount. | Red links the peak to the chart. Smaller units leave more space for the refund note. |
| 10 | Phone rows lost their owner heading and dates shifted with each owner’s name. | Each row labels the owner and aligns the due date to the right. |
