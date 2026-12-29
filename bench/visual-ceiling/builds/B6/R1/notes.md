# Field Studio handbook · B6 · R1

> **Summary**
> - **What:** Final polish of the [handbook](index.html), round 3 of 3.
> - **Who:** New staff at Field Studio.
> - **Decision:** Keep the handbook in one semantic HTML file with native controls and original embedded illustrations.

**Status:** Round 3 complete. **Read next:** [Brief coverage](#brief-coverage), [browser checks](#browser-checks).

## Ten faults and fixes, in priority order

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | The desktop contents occupied a narrow strip. Small previews made the details hard to scan. | Each desktop row now has a distinct illustrated band and a full-size preview. Compact icons leave room for the same text on phones. |
| 2 | The pale cover and sailing scene stayed bright against the dark page. | The browser now selects dawn and moonlit artwork for dark mode at both widths. |
| 3 | The tallest sail almost touched the screen edge on arrival at Time off. | A deeper sky, pennants and a longer foreground frame the boats. The link still lands at the top of the scene. |
| 4 | The FAQ had shallow click targets. Long horizontal rules separated short questions. | Each question now has a 44 px native disclosure row and its own symbol. Open answers align with the question text. |
| 5 | The welcome link promised three sections but opened only the first. | The reading instruction names sections 1 to 3. The separate “Start at 01” link identifies the destination. |
| 6 | The forward link after Growth skipped Our values. Numbers alone gave little context when copying section links. | The next link leads to section 8. Accessible names for the numbered links include each section title. |
| 7 | Bright yellow fragments drew attention away from the actions in the policy text. | Matching signal flags introduce the booking and approval instructions. Bold text identifies the notice period and spending threshold. |
| 8 | Closely spaced weekdays made it easy to follow the wrong row across the schedule. | Activity icons give the five rows more space. Monday’s final phrase stays together on phones. |
| 9 | Tool descriptions fell between consecutive names, which made the Slack rule easy to overlook. | Each icon, tool name and use now shares a table row. The client channel rule sits beside Slack. |
| 10 | Stacked contacts looked alike, and the final phone view cut through a line above the values. | Two illustrated contact cards sit side by side. A tighter closing crop keeps all three values visible above the open FAQ. |

## Brief coverage

| Needs | Result |
| --- | --- |
| N01, N05, N06 | The cover gives the title, version, date and audience. The schedule covers all five days. Four illustrated rows explain the tools. |
| N07, N08, N09 | Flags mark important rules. The questions open independently. Large heading type and italic emphasis distinguish the three values. |
| N13, N14, N15 | Native colour schemes and picture sources follow the browser preference. The phone menu collapses. Each contact has an illustrated label and an email link. |
| N02 | All ten contents links move focus to their destinations. HTML alone cannot track the current section as the reader scrolls. |
| N03, N04 | A sticky sidebar and a responsive card grid need CSS. An illustrated index and return links provide navigation within the single column. |
| N10 | The harbour scenes and symbols share a palette. R1 leaves fonts, text colours and link colours to the browser. |
| N11, N12 | The help disclosure explains browser Find and how to copy a section link. A custom search control and direct clipboard access would require script. |

## Browser checks

I opened the local file in headless Chromium at 1440 × 900 and 390 × 844 in light and dark before and after editing.
In each view I waited two seconds, clicked 04 Time off and scrolled to the FAQ.
I opened the first and third questions and scrolled to the end.
Both answers stayed open. The middle question stayed closed. Both contacts and the return links remained visible.

All ten destinations fit on the first screen in each final view. Each contents link moved focus to its unique target.
Enter and Space toggled the menu, help and all three questions. Both email addresses matched the brief.
All images loaded offline. No view had horizontal overflow or made a network request.

The page uses native jumps and disclosures without added motion. The brief has no charts.
The HTML contains no CSS or script. All illustrations are static SVG image data inside HTML image and picture elements.
