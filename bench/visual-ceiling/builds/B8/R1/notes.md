# Cloudnest plan planner · B8 · R1

## Polish round 3 of 3

### Ten faults, in priority order

1. **Yearly billing left the monthly recommendation in place.** The 12-seat example now shows AUD 61 per month or AUD 610 per year with the selected period.
2. **The example columns looked like saved scenarios.** Compare opens within the saved quote table. A separate example table uses one row per seat count.
3. **Most prices lacked a breakdown.** Seat costs now covers all 200 counts in groups of 20. Each row separates base, extra seats and the optional log.
4. **The eligibility guide required a first-match search.** A table beside the inputs now matches seat bands to storage bands. The audit rule appears directly below.
5. **The starting example pushed the controls down.** The three input rows now come first. The example sits with the prices and names its seat count.
6. **Moving a slider could leave an apparently current quote.** Instructions beside the sliders and menus now explain how to confirm or change the exact count.
7. **Buyers had to subtract the example totals.** Compare shows the difference between 60 and 8 seats. It also explains why Business wins at 60.
8. **Storage boundaries were hard to enter.** The GB fields offer labelled suggestions at the plan limits, starting value and maximum where the browser supports them.
9. **The long quotes crowded the phone columns.** Narrow spaces separate count, code and amount. Scenario headings label their menus. Each option retains its full accessible name.
10. **Plan prose buried the feature table.** Features now follow the quotes. Each plan has a short disclosure for its limits and costs.

### Coverage

- **N03, N04** Storage accepts 10 to 20,000 GB. The planner treats 1 TB as 1,000 GB. Monthly and yearly billing use grouped disclosures.
- **N06, N07, N10** Tables show the calculations, eligibility and plan features. At 35 seats without a log, the guide shows Team when both paid plans fit. Both cost AUD 199 per month.
- **N12, N13** The browser chooses light or dark colours through the HTML colour scheme declaration. Compact tables keep three quotes together at phone width in the previews.

### Partial coverage

- **N01** Native articles describe the plans. The highlight marks Team for 12 seats, 500 GB and no audit log. It cannot follow input edits.
- **N02** The sliders expose their values to assistive technology. A visible count requires choosing a quote manually.
- **N05** Choosing a quote displays its total. HTML alone cannot match the inputs to a plan or recalculate a saved quote.
- **N08, N09** Three menus per billing period retain independent quotes side by side on the page. They do not capture storage or persist across reloads.
  Compare adds fixed examples and links to the complete breakdown tables. It cannot calculate differences for arbitrary selections.

### Unmet need

- **N11** R1 rules exclude CSS and script. Totals change without animation.

### Clip and verification

With 500 GB and no audit log, wait two seconds. Drag A from 12 to 60. Open Yearly and choose `60 B 2,490` in Save A.
Drag B to 8 and choose `8 T 490` in Save B. Open Compare scenarios.
Business costs AUD 2,490 a year and Team costs AUD 490. The difference is AUD 2,000 a year.

Strict HTML parsing, local links, labels, bounds, defaults and R1 checks passed.
I verified all 2,646 priced options, including shortcuts, and all 200 breakdown rows.
The price checks covered 19,200 combinations across three scenarios, two periods, 200 seat counts, eight storage values and both audit choices.

I inspected WeasyPrint previews before and after the changes at 1440 and 390 px in simulated light and dark modes.
The preview controls and colours approximate browser defaults. No preview files ship with the planner.
I tested the clip in jsdom with a two-second wait, direct slider values and simulated billing exclusivity.
I also checked a third quote, editing after saving and No plan.

The sandbox blocked Chromium and WebKit. Both requests to launch outside the sandbox failed.
Native control sizing, pointer dragging, system colours and automatic disclosure grouping remain unverified.

## Polish round 2 of 3

### Ten faults, in priority order

1. **Save kept a tick without a price.** Each Save menu now holds a seat count, plan and total. Editing the sliders leaves that quote intact.
2. **Compare opened with empty menus.** The three quotes now sit side by side before and after opening Compare. The disclosure adds worked breakdowns.
3. **The buyer had to leave the controls to check eligibility.** “Which quote fits?” opens a native popover with a decision table. Read the first matching row.
4. **The plan codes appeared after the menus.** The key now precedes the first choice. Each option also has a full accessible name.
5. **The navigation promised a comparison but landed on billing.** “Quotes” now names that destination. Compare sits immediately beneath each period’s saved prices.
6. **The starting price lacked a comparison.** Opening its calculation now shows all three plans, Starter’s limits and the reason Team wins.
7. **The audit and Save checkboxes looked alike on phones.** Each row now has a single labelled Add checkbox. The label enlarges its target.
8. **The example table competed with the controls.** It now opens on demand. A caption separates fixed examples from saved quotes.
9. **The annual totals were hard to scan.** Table footers group totals, show AUD beside each price and emphasise the chosen period.
10. **The 60-seat recommendation lacked an explanation.** Both breakdowns show why Business wins. It charges for 10 extra seats while Team charges for 50.

### Coverage

- **N03, N04** Storage accepts 10 to 20,000 GB. The calculation assumes 1 TB equals 1,000 GB. Grouped disclosures switch between monthly and yearly billing.
- **N06, N07, N10** Worked examples separate base and extra seats. The decision table and plan guide explain eligibility. The feature table covers all plans.
- **N12, N13** The HTML colour scheme declaration follows the browser preference. Scenario inputs occupy rows, with three compact quote columns below.

### Partial coverage

- **N01** Three plan articles and a marked starting recommendation use native typography. R1 precludes styled cards and automatic changes to the recommendation.
- **N02** Sliders expose their current values to assistive technology. HTML alone cannot synchronise a visible numeric readout. The Save menus show exact counts.
- **N05** Selecting a quote displays a calculated price. Inputs cannot automatically select a matching quote. The buyer checks storage and audit eligibility.
- **N08, N09** A, B and C retain independent quotes for each period on this page. They cannot capture the other inputs or persist after a reload.
  Compare shows the saved quotes beside one another and adds fixed examples. Arbitrary saved quotes cannot generate their own breakdowns.

### Unmet need

- **N11** The HTML-only rung excludes the CSS and script needed to animate totals.

### Clip and verification

At 500 GB without an audit log, wait two seconds. Drag A from 12 to 60 and open Yearly.
In Save A, choose `60 B 2,490`. Drag B to 8 and choose `8 T 490` in Save B.
Open Compare scenarios. The annual totals are AUD 2,490 for Business and AUD 490 for Team.

HTML parsing, R1 restrictions, internal references, storage bounds and input defaults passed.
All six menus passed price checks, including the shortcuts.
An independent calculation checked 19,200 combinations across three scenarios, two periods, 200 seat counts, two audit choices and eight storage values.

I inspected WeasyPrint previews at 1440 and 390 px in simulated light and dark modes.
The previews approximate native controls and colours. No preview styles ship in the build.
I tested the clip in jsdom after two seconds, setting slider values directly and simulating exclusive billing disclosures.
I also checked a third quote, changes after saving and the No plan choice.

The sandbox blocked Chromium and WebKit launches. Both approval requests failed.
Native rendering, pointer dragging, popover interaction and automatic disclosure grouping remain unverified.

## Polish round 1 of 3

### Ten faults, in priority order

1. **Billing reverted to monthly for B.** One billing choice now changes the example totals and quote menus for all three scenarios.
2. **Compare opened on empty text fields.** The selected period now shows the 60, 8 and 12 seat breakdowns, even before a buyer selects quotes.
3. **The second drag needed an extra click.** All three sliders are visible. Marking a row no longer hides its settings.
4. **Opening several sliders widened the phone layout.** Each scenario now occupies a row. Only the compact quote menus sit side by side.
5. **Free text allowed arbitrary prices.** Grouped menus contain calculated quotes in price order for each seat count. The examples have shortcuts.
6. **Save moved the controls and wrapped unevenly.** A labelled checkbox marks each saved row in place. The instructions explain that saved rows remain editable.
7. **The default recommendation looked universal.** One highlight identifies Team in the starting example. The general guide and feature table treat all plans equally.
8. **Storage limits were hard to check.** Number fields expose the minimum and maximum. The guide explains when no plan fits.
9. **The wide border and dense tables obscured the totals.** The form now follows the natural width of its controls. Bold totals identify the selected period.
10. **The navigation wrapped and reset sat beside Compare.** Four short links lead to the main sections. Start again sits at the end.
