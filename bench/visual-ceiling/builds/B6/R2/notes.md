# Field Studio handbook · B6 / R2

Open [index.html](index.html) offline. The page contains all styles, illustrations, icons, DM Sans and its licence. It uses no scripts.

## Polish round 3 of 3

The ten largest faults appear in priority order.

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | At 1440 × 900 the opening screen cut through the second row of illustrations. At 1200 pixels only two full cards appeared. | A shallower cover and tighter cards keep the title large. All eight links now fit on the opening screen at both widths. |
| 2 | The last desktop frame included a slice of the pay question and the whole dog answer. | Contacts and the illustrated back cover share the final screen at 1440 × 900. The last scroll moves 450 pixels. |
| 3 | At 1000 × 1050 the page ran out of space to scroll. The contents marked Contacts when readers chose FAQ. | The closing sections share spare height so each link has a distinct destination. |
| 4 | Closing the topic index or phone menu left the keyboard reading position beyond the footer. | The next Tab now reaches Find a topic on desktop or Menu on a phone. |
| 5 | Short screens let the Close control scroll away. Desktop readers could also lose the last contents links. | Both panels keep their headings and Close controls visible. The desktop rail tightens on short screens. |
| 6 | The topic index omitted the spending limit, reviews, contacts and values. | Four new links bring the alphabetical index to 18 topics. |
| 7 | At 390 × 780 the first card titles fell below the screen. | Short phones use a smaller cover character and tighter spacing. The first row ends at 763 pixels. |
| 8 | Show and tell was easy to miss among five equally weighted rows. | A peach pencil loop marks Thursday. A light tint follows the pointer across paired entries in the schedule and tool list. |
| 9 | The phone answer broke after “in”. The dog began moving while the panel still hid it. | The location stays together. The dog appears after a short delay and has a clearer outline in dark mode. |
| 10 | The ending repeated the cover pose without acknowledging the last FAQ action. | Opening the dog answer also reveals the dog behind the hill. Clouds and birds frame the larger desktop illustration. |

### Round 3 checks

Headless Chromium opened the local file offline at 1440 × 900 and 390 × 844 in light and dark modes. Each run waited two seconds, selected section 4 from Contents and scrolled to FAQ. The first and third answers stayed open through the final scroll. Back to top returned to the cover.

The contents marked FAQ and then Contacts at 14 viewport sizes. All three FAQ topic links opened their answers at both requested widths. Keyboard checks covered opening and closing the menus. Reduced motion disabled animations.

Across 41 widths from 320 to 1920 pixels, the page had no horizontal overflow. The schedule and tool descriptions aligned. The closure dates fitted on one line.

The main text matched round 2 after normalising whitespace. All local references resolved. The page had no duplicate IDs, scripts or external requests.

## Polish round 2 of 3

The ten largest remaining faults appear in priority order. Each row records the fix made in round 2.

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | At 1440 × 900, the last scroll moved only 68 pixels. The footer cut off the cover character. | The final scroll now moves 278 pixels. Both contact cards lead to a full illustration of the handbook walking through a meadow. |
| 2 | Dogs and Pay landed on three closed questions. | Dogs, Pay and Changing pods link to the answers. Direct links skip the height transition so the browser can scroll to the revealed text. |
| 3 | The closure dates had the same weight and layout as the spending warning. | The dates have a larger line of their own beside a coastal drawing. The approval rule keeps its yellow warning strip. |
| 4 | Expanded questions left a wide gap before each answer. The third opening looked much like the first. | Open questions sit closer to their answers. A dog peeks over the lower edge of the third panel. |
| 5 | The phone menu moved Close below the topic link. Focusing Menu could shift the reading position. | The fixed header keeps its place. Close occupies the same corner as Menu. Short desktop screens also fit the contents more comfortably. |
| 6 | The chain icons gave touch users no hint about copying. They sat midway across the desktop heading column. | Links align at the edge of each heading column. The menu explains long presses and a desktop hint explains right-clicking. |
| 7 | Large pastel cards stayed at full brightness against the dark page. | Dark mode uses deeper shades for the cards, active links, badges and callouts. |
| 8 | Hover could leave a second highlight in the contents or a stray underline after a tap. | The current section alone has a filled background. Hover effects apply only on devices that support hover. |
| 9 | At 390 pixels, tool descriptions started 26 pixels further right than the schedule entries. | Both lists share a column width at each breakpoint. |
| 10 | The cover character faded in close to the title. Its ink marks touched and the first-week link had a faint underline. | The character arrives at full contrast with a small bounce. The marks have more space and the link has a stronger underline. |

## Polish round 1 of 3

The ten largest faults are in priority order. Each row records the change made in this round.

| Rank | Fault | Fix |
| --- | --- | --- |
| 1 | Scrolling to the closed FAQ highlighted Contacts and left part of the last value above the questions. | The closing sections share enough vertical space for separate FAQ and Contacts positions on desktop. |
| 2 | Tight cover lettering crowded adjacent characters. Small typewriter labels were hard to read. | Looser spacing separates the display letters. DM Sans now carries the date, version, section labels and tabular numbers. |
| 3 | The first card titles fell below the opening phone screen. | A shorter cover and tighter welcome spacing show both first-row titles at 390 × 844. |
| 4 | Phone line breaks split the closure dates and stranded words such as “notice”. | Balanced lines and grouped amounts, dates and notice periods keep the rules readable. |
| 5 | The topic link resembled a search field with a Mac shortcut. Keyboard focus could leave the phone menu. | A chevron signals a topic list. The panel explains browser Find. The menu disables background interaction in supporting browsers. |
| 6 | Answers looked detached from questions. The layout jumped while only the plus sign moved. | Each question and answer shares a panel. Open panels change colour and show a minus. Supporting browsers animate expansion unless readers prefer reduced motion. |
| 7 | Tool names and descriptions sat on different baselines. Short pairs took two rows on phones. | Aligned columns pair each icon and tool with its purpose. The desktop description column aligns with the week table. |
| 8 | Time off lacked a clear landing cue among similar chapters. Link icons floated beside labels. | The current contents entry matches its card colour. The destination badge has a ring. Section links have consistent 44-pixel targets. |
| 9 | Phone values barely exceeded the heading size. A straight underline resembled a link. | Larger display type and a drawn coral stroke distinguish the three values. |
| 10 | Small contact labels and a repeated logo made the ending easy to miss. | Clearer labels and address-only hover underlines lead into a yellow footer with the cover character and Back to top. |

## Needs met

| Need | Implementation |
| --- | --- |
| N01 | The cover names the handbook, audience, version and date. |
| N02 | Contents links mark the current section with colour, weight and a dot. Browsers without CSS scroll tracking use the selected section or Welcome. |
| N03 | The wide contents rail stays visible and can scroll independently on short screens. |
| N04 | Eight illustrated cards link to the numbered sections. |
| N05 | The five-day schedule uses a table with row and column headings. The brief contains no charts. |
| N06 | Each tool has an inline vector icon and a description. |
| N07 | Separate callouts highlight the studio closure and spending approval rule. |
| N08 | Three native disclosures allow several answers to stay open. |
| N09 | The values use large display lettering with an italic middle line. |
| N10 | A custom mark, yellow cover, pastel illustrations and embedded DM Sans identify Field Studio. |
| N13 | The page follows the system colour preference. |
| N14 | Menu opens the phone contents. Choosing a section closes the menu. Cards use two columns. |
| N15 | Operations and IT help each have a linked email card. |

## Partial needs

- **N11** — Find a topic links to common subjects. Browser Find provides text search. A custom live search requires script, which R2 excludes.
- **N12** — Right-click or hold a section’s chain icon to copy its link. R2 excludes the script needed for one-click clipboard access.

## Round 2 checks

Headless Chromium opened the local file offline at 1440 × 900 and 390 × 844 in light and dark modes. Each run waited two seconds and selected Time off from the contents. It then scrolled to the FAQ, opened the first and third questions and scrolled to the end. Both answers stayed open. Back to top returned to the cover.

The three FAQ topic links opened their answers at both widths. Keyboard activation, phone menu position and reduced motion also passed. With reduced motion enabled, the page ran no animations.

Checks at 25 widths from 320 to 1920 pixels found no horizontal overflow. Schedule and tool descriptions aligned at every width. At ten desktop heights from 720 to 1080 pixels, the contents marked FAQ and then Contacts.

The main handbook text matched round 1 after normalising whitespace. All local links and SVG references resolved. The page made no external requests.
