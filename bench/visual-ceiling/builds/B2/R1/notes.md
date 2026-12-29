# B2 incident review · R1

## Polish round 3 of 3

### Ten faults and fixes in priority order

1. The 14:38 revert looked like a 30% reading. The new “Between readings” column and hover text place it between 14:35 (30%) and 14:40 (9%).
2. Full-width rules drew the eye across empty space on desktop. Headings and paragraph spacing now separate the sections.
3. The 9 s latency appeared beneath the vault database. Both findings now sit directly under the relevant services, above the read arrows.
4. The timeline only invited clicks on times. It now invites clicks on descriptions too. The revert gained a second clickable line showing the next reading.
5. The meter colours lacked an explanation. The table now identifies the 5% alert threshold, with exact rates alongside every meter.
6. Five stacked impact rows made comparisons slow. Two pairs now compare payments with merchants and peak rate with duration. Refunds have a separate line.
7. The severity line competed with the masthead. It now sits directly under the headline, followed by separate summaries of the failure and its cause.
8. Six links crowded the phone navigation. Five spaced links follow the impact figures, and the footer links back to Impact.
9. The root cause separated the required and configured pool sizes. Adjacent lines now compare 200 connections with the highlighted 20.
10. The action column mixed sentence structures and wrapped unevenly. Each action now starts with a verb and occupies two lines at 390 px.

### Needs met with native HTML

- **N01, N08** — The header groups severity, date and duration. The root cause calls out the shared key, pool reduction and missing check.
- **N03, N04** — The diagram traces calls and reads, highlights the token service and shows the config push to all services.
- **N05, N09** — The vertical timeline covers all eight events. The action table pairs each deadline with its owner and task.
- **N12** — Native titles give hover details for the token service, all eleven readings and the events between them.
- **N14, N15** — Colour scheme metadata follows the browser preference. Both layouts fit without horizontal scrolling.

### R1 adaptations and limits

- **N02** — A two-column impact table groups the figures. R1 excludes custom tile styling.
- **N06, N07** — R1 requires a table. Native meters use a 0–40% scale. Highlighted times bound the outage. Bold text marks the alert, discovery and revert.
- **N13** — A timeline selection checks the corresponding radio button in the table. No measured rate exists in the brief for 14:38.
- **N10, N11** — Bold values distinguish the YAML settings. The browser supplies the severity highlight. Custom syntax and severity colours require CSS.
- **N16** — R1 excludes CSS and script, so the timeline remains static.

### Verification

Inspected the original and final page in headless Chromium at 1440 × 900 and 390 × 844 in light and dark modes.

In each view, waited two seconds, scrolled to the diagram and hovered over the token service. Then scrolled to the timeline, clicked 14:38, scrolled to the rate table and hovered over the 14:15 peak. The revert stayed selected. Hover targets and title text passed inspection. Headless screenshots did not capture the native tooltip.

Both labels for every event, keyboard selection, eleven rates, internal links, impact figures, owners, deadlines and YAML passed checks. The browser loaded only the local HTML file. The source contains no styles or scripts.

---

## Polish round 2 of 3

### Ten faults and fixes in priority order

1. Event rows broke the meter sequence. Evenly spaced readings now share a column beside a separate, timed event list.
2. Clickable timeline entries looked like ordinary prose. Each time now has a down arrow and a hint naming its destination.
3. The diagram put read arrows beside storage names, away from the services. Each arrow now sits beneath its service.
4. The diagram repeated the diagnosis in prose. Paired findings now compare the two branches at 14:23.
5. The chart explained its sampling interval after the data. The interval, incident window and peak now introduce the readings.
6. Large gaps made the timeline hard to scan. Tighter rows and short event names make the sequence easier to follow.
7. The header split the byline and audience around the summary. The masthead groups them and gives the outage its own headline.
8. Impact figures had no common left edge. The values now align, and the refund explanation sits beside its label.
9. The root cause blended into the surrounding paragraphs. A short highlighted finding now leads directly to the configuration example.
10. The action table stranded words on the phone. Each owner and date now stays on one line. The action wraps in short phrases.

### Needs met with native HTML

- **N01, N08** — The header groups SEV-1, date and duration. The root cause highlights the shared key and explains the missing check.
- **N03, N04** — Arrows show the calls, reads and config push. The highlighted token service sits above its database and latency finding.
- **N05, N09** — Eight events run vertically in AEDT. The action table pairs each deadline with the responsible team and change.
- **N12** — The token service and all eleven meters have native hover text. Their key details also appear on the page.
- **N14, N15** — The browser follows the system colour preference through HTML metadata. All sections fit at 390 px.

### R1 adaptations and limits

- **N02** — The five impact figures appear in a table. R1 excludes the CSS needed for styled tiles.
- **N06, N07** — R1 requires a table for the chart. Meters use a labelled 0–40% scale. Highlighted times indicate the window boundaries. Bold labels mark the alert, discovery and revert.
- **N13** — Selecting an event checks its radio button beside the readings. The revert at 14:38 follows the 14:35 reading and precedes 14:40. No rate was supplied for 14:38.
- **N10, N11** — The YAML emphasises the two values. The browser supplies the severity highlight. R1 excludes custom syntax and status colours.
- **N16** — The timeline stays visible. Drawing it on scroll requires CSS or script.

### Verification

Inspected the original and revised pages in headless Chromium at 1440 × 900 and 390 × 844 in light and dark. Neither width needed horizontal scrolling.

In each view, waited two seconds, scrolled to the diagram and hovered over the token service. Then scrolled to the timeline, selected 14:38, scrolled to the table and hovered over the 14:15 meter. The revert stayed selected. Hover targets and title text passed inspection. Headless screenshots did not capture the browser’s native tooltip.

Checked both labels for all eight events, keyboard selection, all eleven rates and hover targets, internal links, impact figures, owners, deadlines and YAML. Only the local HTML file loaded. The source contains no CSS or script.

---

## Polish round 1 of 3

The build uses one offline HTML file. It contains no CSS, scripts or external assets.

### Ten faults and fixes in priority order

1. The two service branches ran together. Each now has its own column with the read arrow and data source underneath.
2. Yellow timestamps overwhelmed the peak in dark mode. Highlights now mark the window boundaries, and an arrow identifies the 14:15 peak.
3. The 100% scale compressed the readings into 38% of each meter. A labelled 0–40% scale makes changes clearer alongside the exact rates.
4. Event controls occupied the rate column. A separate event column leaves the rate and meter cells empty between readings.
5. Timeline list numbers competed with the times. Times now head each row, and wrapped descriptions align under the event text.
6. Four impact headings crowded the phone view. Each figure now leads its own row, including the refund amount and explanation.
7. The phone header split the duration and outage name. Both stay together, with the incident window beside the date.
8. The chart frame spanned the desktop around a narrow table. The table now takes only the space its contents need.
9. Two deadlines split across lines. Dates now stay intact, with the earliest action first and each owner beside the deadline.
10. The missing check was buried in the root cause text. It now leads the section, and the YAML emphasises both configuration values.

### Needs met with native HTML

- **N01, N08** — The header highlights severity, date and duration. The root cause opens with the missing check and identifies change 4471.
- **N03, N04** — Arrows trace calls and reads. The token service is highlighted, and a separate line shows the config push to every service.
- **N05, N09** — The vertical timeline covers all eight events in AEDT. The action table pairs each change with its owner and due date.
- **N12** — Native title text gives hover details for the token service and all eleven readings. The key figures also appear in the document.
- **N14, N15** — Colour scheme metadata lets supporting browsers follow the system preference. The viewport and compact tables fit the phone width.

### Adaptations and limits

- **N02** — An impact table replaces styled tiles because R1 excludes CSS.
- **N06, N07** — R1 requires a table for the chart. Native meters and highlighted boundary times replace the line and shading. The alert, discovery and revert have distinct event rows.
- **N13** — Selecting a timeline time or description checks the corresponding radio button. The 14:38 revert falls between readings, so it has no measured rate.
- **N10, N11** — YAML retains its indentation, and SEV-1 uses the browser highlight. R1 excludes custom syntax and severity colours.
- **N16** — The timeline remains visible throughout. Drawing it on scroll requires CSS or script.

### Verification

Inspected the page before and after editing in headless Chromium at 1440 × 900 and 390 × 844, in light and dark. All four views fit without horizontal scrolling.

In each view, waited two seconds, scrolled to the diagram and hovered over the token service. Then selected 14:38 in the timeline, scrolled to the table and hovered over the 14:15 meter. The revert remained selected. The checks verified hover targets and title text. The browser controls native tooltip display, which headless screenshots did not capture.

Both labels for every timeline event selected the correct row. Arrow keys also changed the selection. Checks passed for the impact figures, eleven readings, owners, dates, YAML and internal links. Only the local HTML file loaded.
