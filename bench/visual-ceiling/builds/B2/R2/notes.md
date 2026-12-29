# Checkout outage incident review · B2 / R2

Polish round 3 of 3. Open [index.html](index.html) offline. The report uses HTML, CSS and inline SVG in one file, with no scripts.

## Ten faults and fixes in priority order

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Selecting 14:23 hid the cause caption. Four other selections could also hide a landmark. | The alert, discovery and revert keep their labels. Other events get a pointer, a time guide and a caption below the axis. |
| 2 | Red continued from the failing token service to the vault, suggesting a second failure. | The vault read uses the normal request colour. The legend matches the warning on the token service. |
| 3 | The diagram showed the pool cut without identifying the change that caused it. | Hover or focus the token service to reveal change 4471 at the source. The dashed push moves towards the shrinking pool. |
| 4 | On phones the chart link sat above all eight events. Selecting a late event left the link out of view. | The selected row now has its own chart link when the chart sits below the timeline. |
| 5 | The peak tooltip sat off-centre on wide screens. The small hover targets made individual readings hard to follow. | A longer leader centres the desktop label and gives the slope room. Larger targets and a contrasting ring identify the active reading. |
| 6 | The incident shading ended just one minute before the last sample. The boundary was easy to miss. | A fine bracket matches the legend and spans 14:02–14:49 under the curve. |
| 7 | The phone config path hugged the frame. Several branches met between dashes. | More space above the web app, smoother bends into checkout and junction dots separate the routes. |
| 8 | Hover washed out the timeline diamonds. Selecting closure removed its green status. | The markers keep their fills. Rings distinguish hover and selection, and a wider target includes the space around each marker. |
| 9 | Line breaks separated the peak from its value and split the service name. Narrow impact columns crowded the dividers. | The summary groups related words and figures. The impact grid gives long labels more room and aligns the figures. |
| 10 | The YAML left a large gap below the code beside a tall table. The changed setting was easy to miss. | The code sits centrally under its caption. A highlighted line draws attention to `size: 200` while preserving the YAML text. |

## Visual needs met

| Needs | Result |
| --- | --- |
| N01, N02, N11 | The header identifies SEV-1, the date and duration. Five measures show the impact. |
| N03, N04 | The diagram distinguishes requests from config pushes and marks the failing token service. |
| N05, N13 | Eight AEDT events use native radio buttons and CSS to highlight their times. Clear selection restores the overview. |
| N06, N07, N12 | The shaded chart marks the alert, discovery and revert. Hover or focus any reading for its value. A table lists all eleven readings. |
| N08, N09, N10 | The root cause callout leads to three actions, their owners and dates, and a syntax-coloured YAML example. |
| N14, N15 | System light and dark modes work with desktop and phone layouts. The phone diagram flows down the page. |
| N16 | A CSS view timeline draws the line as events enter the viewport. |

## Limits and verification

All 16 needs are covered in the tested browser. Reduced motion and browsers without CSS scroll animations show the complete timeline.

The brief gives eleven rates at five-minute intervals. Circles mark those readings. Event guides identify times without assigning unreported rates.
The 13:58 merge precedes the first reading at 14:00.

Headless Chromium ran offline at 1440 × 900 and 390 × 844 in light and dark modes.
The clip waited two seconds, scrolled to the diagram, hovered the token service, selected 14:38 in the timeline and hovered 14:15 on the chart.
The 38% reading and the selected revert remained visible together.

Checks covered all eight selections, the phone chart link, keyboard navigation, reset, all eleven tooltips against the data table and the exact YAML.
The timeline drew from zero through halfway to full height. Reduced motion disabled animation.
At 29 widths from 320 to 1440 px, checks covered page width, caption and tick spacing, and tooltip clearance from the curve.

<details>
<summary>Round 2 findings and fixes</summary>

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | Selecting the revert removed the alert and discovery from the chart. | All three guides stay visible. Selecting 14:38 keeps the other two captions in place. |
| 2 | The red selection line blended into the steep fall in the error rate. | A solid, high-contrast guide sits behind the red curve. Its time and event appear in a contrasting label. |
| 3 | The long config path to the token service was hard to trace. | Hovering or focusing the token service highlights the config source and its dashed path. Other config branches fade. |
| 4 | The small pool readout gave little sense of the size of the cut. | A ten-segment gauge shrinks to one segment beneath the change from 200 to 20. |
| 5 | Several tooltips covered the rising or falling line, especially at 14:05 on phones. | The labels open towards clear space. Their leader lines point back to the readings. |
| 6 | Phone time labels switched from 20-minute intervals to a final 10-minute interval. | Six evenly spaced labels mark every ten minutes at both widths. |
| 7 | Every timeline marker looked alike, making the three chart events hard to find. | Diamonds link the alert, discovery and revert to their chart guides. Green marks closure. A ring marks the selection. |
| 8 | The card halves almost touched, and an isolated printed dot obscured the break. | Wider separation reveals circuit traces. The halves start together and lift apart during the opening animation. |
| 9 | The opening repeated the duration three times and split the outage times across lines on phones. | The summary keeps both times together and emphasises the peak and pool change. The header and impact row retain the duration. |
| 10 | The cause ended in a short line. The action table and YAML ended at different heights. | The cause uses balanced lines. Dates align right and the code example aligns with the bottom of the desktop table. |

</details>

<details>
<summary>Round 1 findings and fixes</summary>

| Rank | Fault | Change |
| --- | --- | --- |
| 1 | On phones, the 14:15 tooltip ran into the selected 14:38 label. | Compact two-line tooltips sit inside the plot. Short lines connect them to the readings. Event labels stay above the plot. |
| 2 | The pool tooltip obscured an arrow. Moving dashes made requests look like config pushes. | The pool change replaces the key icon on hover or focus. The affected paths thicken and stay solid. |
| 3 | Diamonds between readings implied measured rates at event times. Some missed the curve. | Vertical guides mark event times. Only the eleven measured rates have circles on the line. |
| 4 | Config paths crossed requests, with little room for arrowheads. | Config paths follow the outside of the diagram. Branches share junctions, and phone arrows have more clearance. |
| 5 | Headline letters nearly touched, and the phone byline was hard to read. | Looser heading spacing, larger phone metadata and emphasis on the pool reduction make the summary easier to scan. |
| 6 | Event times required hover, and the peak looked like every other reading. | The overview labels all three times. A filled point and a 38% readout identify the peak. |
| 7 | Selection instructions appeared after the chart. The desktop timeline ended well above it. | The hint and chart link precede the events. Wider row spacing, hover feedback and a native reset button clarify selection. |
| 8 | Section links disappeared on phones. | A second header row keeps all four links available. |
| 9 | The refund value sat above the other figures, and phone labels crowded the divider. | All five desktop values share a baseline. The phone grid gives labels more space and keeps the refund on its own row. |
| 10 | Owners and dates crowded each other on phones. The code example faded into the dark page. | The phone table omits row numbers and aligns dates right. A fine border separates the YAML from the page. |

</details>
