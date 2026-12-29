# Cloudnest plan planner

## Polish round 3 of 3

Use the pixel landscape to connect the quote, plan cards and comparison. Keep the figures on quiet, high-contrast surfaces.
Start with the inputs and live price. Show what drives the total, then let buyers compare alternatives or save a quote.
Keep the slider scales in place, animate the chimney smoke and settle the price once after each drag.

### Ten faults in priority order

| Rank | Finding | Correction |
| --- | --- | --- |
| 1 | Mixed billing hides the bars and leaves buyers comparing one month with a year. | Compare the cost of a full year and retain each original amount and billing period. |
| 2 | Switching 1,001 GB to TB and back produces 1000.9999999999999. The phone field clips it. | Apply the same precision to the field, calculation and saved value. |
| 3 | The yearly quote repeats “2 months free” without showing the value of the discount. Unused seats appear as a zero charge. | Show the saving against monthly billing and how many seats the base covers. |
| 4 | Dragging blanks the scale. A finger covers the value below the thumb, especially at eight seats. | Keep every tick visible and put the tracking value above the thumb. |
| 5 | The chart’s zero label straddles two backgrounds. Night stars run through the scale and short bars disappear against the hills. | Inset the baseline, clear the scale and give the columns a distinct top edge. |
| 6 | Storage up to 20 TB looks available until the quote fails. | Mark the portion above the 10 TB limit on the track before a drag. |
| 7 | The cards crowd their content against the left edge. The quoted price has almost the same weight as its billing unit. | Align names with status text, balance them with larger landscapes and emphasise the quote. |
| 8 | Excluded cards give generic reasons and can grow an extra line when the audit log is on. | Name the exact limits together with any missing add-on. |
| 9 | The bin beside Load removes a saved quote immediately. A misplaced tap can lose a scenario. | Provide an in-place Undo action and keep keyboard focus in the comparison. |
| 10 | The opening landscape looks frozen during the two-second hold. Even the smoke stays still. | Animate a few pixels of chimney smoke while the landscape stays fixed. Respect reduced motion. |

## Needs met

| Need | Result |
| --- | --- |
| N01 | The cards mark the cheapest eligible plan. The quote explains the price advantage, tie or sole match. |
| N02 | The seat slider, number field and stepper stay in sync from 1 to 200. |
| N03 | The storage field accepts GB or TB. The slider gives smaller quantities more room. Select a tick to set an exact value. |
| N04 | The billing control shows the two free months for yearly billing. |
| N05 | Seats, storage, billing and audit log settings update the quote immediately. |
| N06 | The breakdown shows the base, extra seats and any audit charge. Yearly billing shows ten monthly charges and the saving. |
| N07 | Each excluded card explains why. Above 10 TB, the planner replaces Save with an option to set storage to 10 TB. |
| N08 | Buyers can save, load and remove up to three distinct scenarios. They can undo a removal. Saves remain in memory if browser storage is unavailable. |
| N09 | The comparison puts saved totals side by side. Columns share a zero baseline and use the same time period. |
| N10 | Compare features opens a table immediately below the control. The table highlights the recommended plan. |
| N11 | The total animates as the value settles. The planner respects reduced motion. |
| N12 | The system colour scheme controls the interface and the day or night landscape. |
| N13 | At 390 × 844 px, the landscape, controls, breakdown, total and Save action fit on the first screen. |

## Unmet needs and assumptions

None of the 13 needs remain unmet. The planner uses 1 TB = 1,000 GB and resolves price ties in brief order.
The audit log covers all requested seats. The initial settings use monthly billing without the audit log.
Mixed scenarios compare 12 monthly charges with 10 charges for yearly billing. The table also shows each original quote.
Undo restores the last removal while the comparison remains open.

## Round 3 verification

I inspected the planner before and after the changes in offline headless Chromium.
I used 1440 × 900 and 390 × 844 px in light and dark mode. The phone tests used browser emulation.

| Clip action | Result in all four runs |
| --- | --- |
| Load and wait two seconds | Team at AUD 61 per month for 12 seats and 500 GB |
| Drag to 60 seats | Business at AUD 249 per month |
| Switch to yearly | AUD 2,490 per year, saving AUD 498 against twelve monthly payments |
| Save, drag to eight seats and save again | Team at AUD 490 per year |
| Open Compare | Both quotes fit side by side. The totals differ by AUD 2,000. |

The chart columns shared a baseline. Their height ratio matched 490 divided by 2,490 within 0.001.
The clip kept Save in the same position. No page errors or network requests occurred.

I checked 8,000 pricing combinations across 200 seat counts, ten storage amounts, both billing periods and both audit settings.
I checked the 1,001 GB round trip, a touch drag, the 10 TB recovery action, invalid input, a free plan and the 35-seat tie.
I also tested the feature table, three saves, mixed billing, removal, Undo, loading, reloading, price motion and switching to reduced motion.
The app remains one offline HTML file with embedded CSS, plain JavaScript, DM Sans, SVG and canvas artwork.

## Polish round 2 of 3

The pixel landscape should make each recommendation recognisable from the planner through to the saved comparison.
Lead with the controls and quote, explain the price difference, then let buyers inspect limits and compare saved scenarios.
Keep the scenery steady as the building changes. Let the thumb carry its value and the comparison columns lift their buildings into place.

### Ten faults in priority order

| Rank | Finding | Correction |
| --- | --- | --- |
| 1 | At 60 seats Team still qualifies. The quote gives no reason to choose Business. | Show the difference from the next cheapest offer for the selected period. Explain ties and sole matches. |
| 2 | The horizontal bars start in different columns, which makes their lengths harder to compare. | Align price columns on one zero line and put each plan’s building on its column. |
| 3 | The comparison repeats billing and zero fees while leaving buyers to subtract prices. | Show the difference from the lowest comparable price and group the monthly charges. |
| 4 | The seat count sits far from the thumb. At phone widths each seat has less than two pixels of travel. | Follow the thumb with its value during a drag and make labelled ticks exact shortcuts. |
| 5 | Storage beyond 10 TB leaves a blank path and a disabled action. | Mark the limit, explain it and offer a direct return to 10 TB. |
| 6 | The cards hide storage allowances and cram the price and seats into a single line. | Separate the base rate from the included seats and storage. Keep the quoted totals aligned. |
| 7 | The phone feature table opens three cards away from its control and scrolls that control off screen. | Open the table directly below its control and keep them together in view. |
| 8 | The pale saved button looks inactive and the scenario count changes width. | Separate confirmation from the active Compare label and reserve space for the count. |
| 9 | Moving and fading the entire landscape blurs the pixel grid when the plan changes. | Keep the horizon fixed and animate only the building. |
| 10 | A stray currency note floats above the quote and repeats the currency beside the total. | Place the currency with the prices and tighten the heading space. |

## Round 2 verification

I inspected before and after screenshots in offline headless Chromium at 1440 × 900 and 390 × 844 px.
I ran the clip in light and dark mode at both sizes. Phone checks used browser emulation.

| Clip action | Result in all four runs |
| --- | --- |
| Load and wait two seconds | Team at AUD 61 per month for 12 seats and 500 GB |
| Drag to 60 seats | Business at AUD 249 per month, AUD 100 less than Team |
| Switch to yearly and save | Business at AUD 2,490 per year |
| Drag to eight seats and save | Team at AUD 490 per year |
| Open Compare | Both totals appear together. Business costs AUD 2,000 more per year for the saved 60-seat scenario. |

The Save button stayed in place throughout the clip. At both widths the price columns shared a baseline and centred on their totals.
Their heights matched the price ratio within 0.001.

I checked 7,200 pricing combinations, 400 storage positions, a touch drag, tick selection, invalid inputs, unit conversion and the 10 TB recovery action.
I also checked the audit switch, feature table, total animation, reduced motion, three saves, mixed billing, reloading, loading and removal.

The R3 app uses one offline HTML file with embedded CSS, plain JavaScript, DM Sans, SVG icons and canvas artwork.

## Polish round 1 of 3

Keep the pixel landscape as the visual anchor. The tent, cottage and castle identify the same plans everywhere.
Pair the controls with a live quote, then let buyers check other plans or compare saved prices.
Keep the controls still during a drag. Animate the price, the change of building and the comparison bars.

### Ten faults in priority order

| Rank | Finding | Correction |
| --- | --- | --- |
| 1 | The phone viewport ends before the total and Save action. | Lead with the landscape and group the settings and price in a compact mobile layout. |
| 2 | The comparison buries totals below seven rows and separates prices from their billing periods. | Put totals beside their periods near the top and compare prices on a common scale when periods match. |
| 3 | Changing the number of charges moves the total, Save button and controls during the clip. | Give the breakdown room for the yearly calculation and anchor the actions. |
| 4 | The monthly card price can look like the quote, especially after switching to yearly. | Label the base price and give each eligible card a total for the selected period. |
| 5 | Slider labels drift from their values. The storage slider also repeats a step near 500 GB. | Align ticks with thumb positions and give each step a distinct value. |
| 6 | Saving disables the main action and leaves phone users searching for Compare. | Turn the saved state into a direct link to the comparison with a count. |
| 7 | Monthly and yearly selections are hard to distinguish in dark mode. | Increase contrast on the selected segment and use the same accent in both modes. |
| 8 | Clouds and stars cut into the name of the Business plan. | Reserve clear sky behind the type in both landscapes. |
| 9 | Narrow comparison labels wrap mid-unit and the action icons sit off centre. | Group monthly charges under one heading and align touch targets with each column. |
| 10 | Rapid slider movement restarts the price animation on every step. | Update the figure immediately and animate it once when the drag settles. |
