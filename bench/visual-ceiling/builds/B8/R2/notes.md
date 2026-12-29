# Cloudnest plan planner · B8 · R2

[Open the planner](index.html) in a current Chromium browser. The single HTML file includes CSS, original SVG artwork, DM Sans and its licence. It runs offline without scripts.

## Polish round 3 of 3

The ten largest faults in the round 2 build appear in order of impact. All ten fixes are in [index.html](index.html).

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Comparing saved totals concealed the charges behind the difference. | Stacked bars share a scale. Each column itemises the base, extra seats and any audit log charges in the same period. |
| 2 | Counting through intermediate prices briefly contradicted the itemised total after a billing change. | The new amount appears immediately. Motion moves the figure into place without changing its digits. |
| 3 | The seat count sat far from the thumb at low values. This made eight seats hard to select. | The count follows the thumb during a drag. Minor ticks mark ten seats and the keyboard focus highlights the readout. |
| 4 | Yearly quotes led to a monthly feature table that omitted the buyer’s total. | The table follows billing and ends with the configured total for each eligible plan. Excluded plans show “No fit”. |
| 5 | The strongest bar in the comparison drew attention to the most expensive quote. | A tint highlights the lowest cost. A tick reinforces the label where space allows. Ties retain equal emphasis. |
| 6 | On phones, two quotes stacked every label above its value and left space beside the text. | Two columns pair labels with amounts and place artwork beside the plan name. Three columns stack values to fit large numbers. |
| 7 | A saved quote gave no scenario number and the header hid the three-scenario limit. | The confirmation identifies the saved slot, even after reuse. The header shows the count out of three. |
| 8 | Annual alternatives required subtraction to see the premium over the recommendation. | Eligible alternatives show the extra cost or a tie next to the price. |
| 9 | The long storage menu gave no indication of plan limits until after selection. | The menu groups capacities by plan limit. The field shows the recommended allowance or the 10 TB ceiling. |
| 10 | The audit log crowded the phone layout, especially with multiple exclusions and extra seats. | Each reason has its input icon. Tighter spacing for three charges keeps Save in view. |

## Needs met

- **N01, N07, N10** — Plan cards mark the cheapest match and explain exclusions. The feature table shows the selected rates and each plan’s total or exclusion.
- **N02–N04** — The slider shows the seat count. Storage presets include units. Buyers can change billing and request the Business audit log.
- **N05, N06, N11** — The total, itemised charges and proportional bar follow the inputs. The exact figure updates immediately. The total moves briefly when the amount changes or a drag ends. Reduced motion disables these effects.
- **N08, N09** — Buyers can save three distinct scenarios, compare itemised costs side by side, remove a quote and reuse its slot.
- **N12, N13** — The layout adapts to phone screens and follows the system colour scheme.

## Limits and choices

All 13 needs worked in the tested Chromium build. Other browsers remain unverified. The slider uses a CSS view timeline with a seat selector fallback. Prices use registered properties and style queries. The comparison uses native dialog commands.

R2 excludes scripts. CSS transition delays hold saved inputs while the page stays open. Reloading clears the scenarios. Resetting inputs preserves them.

Storage uses presets from 10 GB to 20 TB. Above 10 TB, no plan qualifies. At 35 seats, Team wins the AUD 199 tie when both plans qualify.

When billing periods match, comparisons use that period. For mixed billing, the comparison multiplies monthly payments by 12 and uses yearly payments as quoted. The yearly price already includes two free months.

## Round 3 verification

Replayed every clip action offline in headless Chromium 160 with page scripts disabled. Tested light and dark at 1440 × 900 and 390 × 844.

| Action | Result in all four views |
| --- | --- |
| Load and wait two seconds | Team at AUD 61 monthly for 12 seats and 500 GB |
| Drag to 60 seats | Business at AUD 249 monthly |
| Choose yearly billing and save | Scenario 1 holds AUD 2,490, including AUD 500 for extra seats |
| Drag to eight seats and save | Scenario 2 holds Team at AUD 490 yearly |
| Open Compare | Aligned breakdowns show a difference of AUD 2,000 |

At each width, 480 input combinations passed checks for eligibility, price, the table footer and Save availability. Further checks covered mixed periods, three columns, ties, slot reuse, keyboard controls, reset, Escape and reduced motion.

## Polish round 2 of 3

These are the ten largest faults found in the first-round build, ranked by impact. All ten fixes are in [index.html](index.html).

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Mixing monthly and yearly scenarios removed the bars and left buyers to convert the prices. | Mixed comparisons use 12 months of spending for all bars and totals. Each column retains its original billing amount and period. |
| 2 | Bar lengths gave no exact price difference. Buyers had to subtract the totals. | Each quote shows the lowest cost, the difference from that cost or a tie. Equal prices need no bars. |
| 3 | The recommendation gave no reason to choose the cheaper eligible plan. | The heading confirms the seat count. Monthly quotes show the saving against the next eligible plan, a tie or the sole match. |
| 4 | The Save button moved when seat charges appeared or disappeared during the clip. | The breakdown shows included storage when only the base applies. Consistent row spacing keeps Save steady through the clip. |
| 5 | The comparison repeated every input with equal emphasis, hiding what changed. | Different values use heavier type and the accent colour. Matching inputs stay neutral. |
| 6 | Card footers repeated monthly prices beside yearly quotes and omitted support. | Three aligned columns show included seats, storage and support. The feature table keeps all monthly rates. |
| 7 | Excluded cards repeated plan limits, leaving buyers to calculate the shortfall. | Cards show excess seats and storage or compare the request directly with the limit. Storage above 10 TB also links back to the input. |
| 8 | Large totals placed the billing unit over bright cloud lines. | The artwork fades behind the figures. Brighter units stay legible and a short moon animation marks yearly selection. |
| 9 | Keyboard focus touched the slider labels. Phone hints started under icons and the dark audit switch used inconsistent colours. | The range has a 44 px target and an inset focus outline. Hints align with labels and the switch follows the billing colours. |
| 10 | Repeated units crowded the phone table and left little room for support details. | A shared monthly AUD label, wider outer padding and revised column widths allow larger type and keep the response time together. |

## Round 2 verification

Ran the clip offline in headless Chromium 160 at 1440 × 900 and 390 × 844 in light and dark modes.

| Action | Result in all four views |
| --- | --- |
| Load and wait two seconds | Team at AUD 61 monthly for 12 seats and 500 GB |
| Drag to 60 seats | Business at AUD 249 monthly |
| Switch to yearly and save | Business at AUD 2,490 yearly |
| Drag to eight seats and save | Team at AUD 490 yearly |
| Open comparison | Both quotes side by side, with a difference of AUD 2,000 |

At each width, checked all 200 seat counts at 500 GB monthly and 364 combinations of seats, storage, billing and audit log. Also checked mixed billing, equal costs, slot reuse, reset, keyboard input, Escape, reduced motion and the storage limit.

## Polish round 1 of 3

The ten largest faults appear in order of impact. Each row records the fix applied this round.

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Monthly base prices dominated the cards even when the buyer chose yearly billing. | Eligible cards lead with the configured total and billing period. Excluded cards show the reasons in the same space. |
| 2 | Saving left the button unchanged, so a second click could waste a slot. | Matching inputs show a confirmation and a direct comparison button. Changing an input allows another save. |
| 3 | An unused third column crowded the two saved quotes. Phone prices were small. | Saved quotes share the width equally. Larger totals and proportional bars compare prices when billing periods match. |
| 4 | The yearly Save button fell partly below the 390 × 844 viewport. | Shorter header and form rows keep the full action visible throughout the clip. |
| 5 | The yearly breakdown mixed monthly rates with annual line totals. | Each rate uses the selected period. The yearly breakdown shows ten paid months and the value of the two free months. |
| 6 | The price and chart trailed the slider during a drag. | Both follow the thumb directly. Other total changes animate over 180 ms, with a reduced motion option. |
| 7 | A full coloured bar implied a charge for free Starter. | Zero cost hides the bar and its key. Paid quotes keep proportional segments and matching item colours. |
| 8 | The comparison overlay lacked native keyboard dismissal and repeated the return action in empty slots. | A native dialog handles Escape and focus. A single empty view explains how to save. |
| 9 | Ungrouped totals and unevenly spaced digits made large prices hard to scan. | Thousands separators, tabular figures and aligned card dividers keep amounts easy to compare. |
| 10 | The slider lacked intermediate marks and the selected billing option blended into the dark track. | Added labelled intervals, stronger selection contrast and a matching highlight on the recommended feature column. |
