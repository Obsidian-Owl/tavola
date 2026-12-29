# Cloudnest plan planner

> **Summary**
> - **What:** The R4 React and Vite build for brief B8.
> - **Who:** Buyers comparing Cloudnest plans.
> - **Decision:** Recommend the cheapest eligible plan and explain each limit that rules out another plan.

**Status:** Polish round 3 of 3 complete. **Read next:** [Open the planner](dist/index.html), [pricing tests](src/pricing.test.js).

## Round 3 findings in priority order

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Three phone cards separated billing from the seat and storage controls. | Billing now sits under Your needs on phones. The sticky quote links to that switch. Desktop keeps billing beside the title. |
| 2 | Compare buried prices below the inputs and left buyers to subtract bills. | Totals sit under the plan names. The difference row marks the lowest cost and shows each premium over the same period. |
| 3 | The storage track gave no warning above 10 TB. The explanation could fall below the screen. | Hatching marks the unsupported range. A local warning offers a button to return to 10 TB. |
| 4 | An invalid entry could leave a previous quote looking ready to save. | The field flags the error, identifies the value in use and blocks new saves during invalid edits. Leaving the field restores the last valid value. |
| 5 | Removing a scenario was irreversible. Loading could return buyers to the bottom of the page. | Compare can undo the latest removal while open. Loading brings the planner into view and focuses the seat slider. |
| 6 | The audit log and save limit shifted desktop headings. Empty charge rows stretched phone receipts. | Headings stay aligned. The phone receipt fits its charges. The removal hint appears only when a new quote needs a slot. |
| 7 | Boxed labels obscured the comparison landscapes. The bars appeared without a clear starting point. | A shaded sky frames each name. Bars grow together from the left on a shared scale. |
| 8 | The first phone screen omitted the currency. Badges sat at uneven distances from names. A third restriction moved the controls. | The heading identifies AUD. Phone badges follow plan names. Three restrictions fit the same card height. |
| 9 | Each drag step restarted the total animation. The sticky price missed the change. | Both amounts update immediately and settle once on release. Reduced motion removes the movement. |
| 10 | Faint ticks and square track ends weakened the slider scales. Long table entries crowded the phone columns. | Stronger ticks and rounded rails clarify the scales. Wider plan columns, balanced wrapping and shorter availability labels improve the table. |

## Round 2 findings in priority order

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Compare put monthly and yearly bills beside each other without a common period. | Mixed billing adds a 12-month cost. Bars use the same period and scale across columns. |
| 2 | The phone header could miss the recommendation while a different card remained visible. | The header follows the recommended price and links back to billing. |
| 3 | The reason for the recommendation was missing, especially at the 35-seat tie. | The breakdown shows the difference from the next eligible plan, the tie rule or the sole eligible plan. |
| 4 | A phone drag aimed at 60 landed on 59. Checking the number meant looking away from the thumb. | A live label follows the thumb during adjustment. The number field and step buttons remain available for precision. |
| 5 | Dark gradients covered the foreground while leaving daylight behind the text. | Moonlit versions of the three scenes keep the terrain visible in dark mode. |
| 6 | Birds and coarse grain competed with prices, especially longer yearly amounts. | The sky reserves space for the type. Quieter grain and aligned card details improve readability. |
| 7 | The breakdown jumped as charges appeared. Small segments could disappear behind white dividers. | Stable rows and a moving, proportional bar keep the smallest charges visible. |
| 8 | The save confirmation gave no scenario number. Refilling a slot could put the columns out of order. | Save identifies the slot and Compare keeps numerical order. |
| 9 | Differences between scenarios were hard to scan. The trash icons pulled numbers away from column centres. | Changed inputs stand out and each number aligns with its plan and total. |
| 10 | Loading a scenario kept the previous storage unit, sometimes showing an awkward fraction. | Loading restores a readable GB or TB value for the saved capacity. |

## Round 1 findings in priority order

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Ineligible plans still quoted prices. Starter looked free even for 60 seats. | Each affected card now says “Not eligible” and lists the unmet requirements. The feature table keeps the base prices visible. |
| 2 | Scrolling to the phone controls could hide both the recommendation and the total. | Once the cards scroll away, the header shows the live plan, currency, price and billing period. |
| 3 | A second tap on Save could use another slot for the same inputs. | For saved inputs, the button confirms the save and opens Compare on the next tap. |
| 4 | Compare flattened landscapes into strips and gave totals little prominence. | Taller cells preserve the artwork’s proportions. Larger totals sit above or beside smaller billing periods. |
| 5 | Yearly quotes left the period of the individual charges unclear. | A monthly heading and a separate multiplication row explain why the yearly total is ten times the monthly price. |
| 6 | The breakdown left a large gap and gave no visual indication of each charge’s share. | A proportional bar matches each segment to an itemised amount. Free plans omit the bar. |
| 7 | The sliders labelled only their endpoints, hiding the uneven storage scale. | Selectable marks show intermediate quantities and plan limits. Each keyboard step maps to a distinct storage value. |
| 8 | Every drag step faded the total again. | The total moves briefly and changes colour at full opacity. Fixed-width digits keep the amount steady. |
| 9 | Phone cards stretched the artwork. Longer labels reached bright sky in dark mode. | Crops preserve the landscape proportions. Gradients protect the text in both colour schemes. |
| 10 | Small phone fields, tight buttons and repetitive table labels slowed comparisons. | Larger fields and touch targets make adjustments easier. The table states the monthly currency once above shorter row labels. |

## Needs met

| Need | Implementation |
| --- | --- |
| N01 | Three illustrated cards mark the recommended plan with a check, label and outline. |
| N02 | The seat slider, step buttons and number field share a live value from 1 to 200. |
| N03 | Storage accepts GB or TB from 10 GB to 20 TB. |
| N04 | The billing switch identifies the two free months for yearly billing. |
| N05 | Valid changes update the eligible quotes and total. Above 10 TB, the planner explains why no plan qualifies. |
| N06 | The breakdown shows the base price, extra seats, audit log charges and any yearly calculation. |
| N07 | Cards identify every applicable seat, storage and audit log restriction. |
| N08 | Buyers can save three distinct scenarios. Browser storage preserves them locally when available. Otherwise, they last for the page session. |
| N09 | The comparison shows inputs, plans and totals side by side. Bars compare costs over the same period. Buyers can reload a scenario or undo the last removal while Compare stays open. |
| N10 | The feature table compares prices, allowances, support and add-on availability. |
| N11 | Total changes animate unless the system requests reduced motion. |
| N12 | The planner follows the system colour scheme and offers a manual switch. Each landscape has a day and night version. |
| N13 | At 390 px, the cards and controls stack. The header keeps the quote visible and the comparison retains separate columns. |

## Assumptions and limits

All 13 needs are implemented. One TB equals 1,000 GB.
Equal prices favour the plan with more included seats and storage.
At 35 seats and 500 GB, Team and Business both cost AUD 199 monthly, so Business wins.
Identical inputs count as one scenario.

For mixed billing, Compare retains each bill and shows the cost over 12 months.
It multiplies monthly bills by 12 and uses yearly bills directly.
The bars show the cost relative to the highest comparable total.
Differences use the lowest comparable total. Equal totals share the same rank.
The saved scenarios can cover different needs, so the lowest cost applies only to the inputs in that column.

## Verification for round 3

The offline Vite build and all four pricing tests passed.
Checks included empty comparisons, equal totals, free plans, mixed periods and every seat count at selected storage limits.

Headless JavaFX WebKit opened `dist/index.html` at 1440 × 900 and 390 × 844 in light and dark.
Each final clip started with empty browser storage. The planner retained saved scenarios when the browser profile was reused.

| Clip action | Verified result at both widths in both themes |
| --- | --- |
| Load and wait two seconds | Team at AUD 61 a month for 12 seats and 500 GB |
| Drag to 60 seats | Business at AUD 249 a month |
| Switch to yearly and save | Scenario 1 at AUD 2,490 a year |
| Drag to eight seats and save | Scenario 2 on Team at AUD 490 a year |
| Open Compare | Both columns fit. The difference is AUD 2,000 a year. |

The final browser checks also covered the total animation, removal, undo, reloading and recovery from 20 TB to 10 TB.
DOM tests covered invalid entries, duplicate prevention, filling all three slots, mixed billing and restoring units.
All runtime assets are local. No new library was needed.

The visual checks used WebKit. A separate static font preview helped check type widths.
Exact Chromium rendering of the variable fonts remains unverified.

## Verification for round 2

The Vite production build and four pricing tests passed.
Tests cover all 200 seat counts at selected storage limits, both audit settings, mixed billing and free plans.
DOM checks covered both themes, saving, duplicate prevention, removal, slot reuse, storage units and reloading.
The production page loads its scripts, fonts and artwork locally.

Headless JavaFX WebKit opened the production files at 1440 × 900 and 390 × 844 in light and dark.
The clip used a two-second wait, pointer drags and button clicks at both widths.
At 12 seats and 500 GB, Team cost AUD 61 monthly. At 60 seats, Business cost AUD 249 monthly.
After the yearly switch and two saves, Compare showed Business at AUD 2,490 and Team at AUD 490 for eight seats.

Checks also covered the moving total, three columns, mixed billing, the 35-seat tie, 20 TB and the maximum yearly quote of AUD 13,490.
At 390 px, the pointer needed a one-pixel adjustment to reach 60 seats. The live label showed the exact value before release.

The sandbox blocked Chromium startup and its approval request failed.
WebKit displayed all six production illustrations. Extra typography checks used static weights from the bundled fonts.
Exact variable font rendering in Chromium remains unverified.
