# Declarative safe-content precedents: trusted component catalogues from AMP to A2UI

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../../architecture/README.md). See [the archive index](../../README.md).


*Research notes for Tavola, compiled 10 December 2026.*

*Conventions:*
- *"[snippet]" marks a claim seen only in a search-engine result summary, not in a page I opened. Treat these as lower confidence.*
- *"[title]" means only the article's title or URL was seen.*
- *Code examples are labelled **verbatim** (copied from the cited page), **abridged** (cut down from it) or **illustrative** (written by me from the documented fields).*
- *"n/v" in tables means not verified.*

---

## 1. Pre-AI precedents: how did declarative, host-rendered formats work, and what became of them?

### Takeaway
Before LLMs, the model "describe it as data and let the host render trusted components" worked at scale where the platform owned both the renderer and the audience: Adaptive Cards in Teams and Outlook, Slack Block Kit, Discord, Notion and Apple News. It faded where adoption depended on an external incentive or on one company's strategy:
- AMP declined after Google dropped the AMP requirement for Top Stories in 2021.
- Facebook Instant Articles was shut down in April 2023.
- AMP for Email is now dormant.

Validated subsets were still breached (the AMP4Email DOM-clobbering XSS in 2019). "Data" languages that embed expressions or markup (Vega, Mermaid) kept producing XSS CVEs into 2026.

### Cited Findings

#### Google AMP (Accelerated Mobile Pages)
- **Launch and parts.** AMP was announced on 7 Oct 2015, and AMP pages first reached users in Feb 2016 in a mobile "Top Stories" carousel. It has three parts:
  - AMP HTML ("standard HTML markup with web components")
  - AMP JavaScript, which manages resource loading
  - AMP caches, which "serve and validate AMP pages"

  Cloudflare launched a second cache in March 2017. — [Wikipedia: Accelerated Mobile Pages](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)
- **Governance.** Google announced an open-governance model in Sept 2018, and AMP has been part of the OpenJS Foundation since 10 Oct 2019. — [Wikipedia: AMP](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)
- **Criticism.** Pages were served from Google's domain, which limited publishers' control over UI and monetisation. One critic called AMP "Google's attempt to lock publishers into its ecosystem". — [Wikipedia: AMP](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)
  - The Markup (Nov 2020) reported that Google was pulling back AMP's benefit to news sites "as antitrust pressure mounts". — [The Markup](https://themarkup.org/google-the-giant/2020/11/19/as-antitrust-pressure-mounts-google-to-pull-back-benefit-to-news-sites-that-adopted-its-preferred-mobile-technology) [title]
- **The escape hatch (`amp-script`).** Author JavaScript runs in a Web Worker through worker-dom: "To maintain AMP's performance guarantees, your code runs in a Web Worker, and certain restrictions apply". — [amp.dev: amp-script](https://amp.dev/documentation/components/amp-script)
  - Size limits: at most 10,000 bytes per inline script, 150,000 bytes per page, and 300,000 bytes for sandboxed scripts.
  - In variable-size containers, the script may change the DOM only after a user gesture, within a 5-second window.
  - In sandboxed mode, "the Worker lives in its own crossorigin iframe, creating a strong security boundary".
- **Decline.** Google announced page experience as a Top Stories ranking factor in May 2020 and dropped the AMP requirement. The change rolled out from mid-June to the end of August 2021, after which any news content that meets Google News policies became eligible. The AMP badge was retired. — [Google Search Central, Apr 2021](https://developers.google.com/search/blog/2021/04/more-details-page-experience) [snippet]; [Google Search Central, May 2020](https://developers.google.com/search/blog/2020/05/evaluating-page-experience) [snippet]
- **Why publishers left:**
  - AMP generated less advertising revenue (The Verge and Bustle were cited). — [Press Gazette](https://pressgazette.co.uk/news/google-amp-publishers-top-stories/) [snippet]
  - Publishers had adopted it for Top Stories eligibility, "not due to its 'perceived' speed-boosting effect". — [Press Gazette](https://pressgazette.co.uk/news/google-amp-publishers-top-stories/) [snippet]
  - Search Engine Land turned AMP off after traffic to its AMP pages dropped. — [Search Engine Land](https://searchengineland.com/why-were-turning-off-amp-pages-at-search-engine-land-376228) [snippet]
  - Future plc: "The juice isn't worth the squeeze". — [Digiday](https://digiday.com/media/the-juice-isnt-worth-the-squeeze-why-future-waved-bye-bye-to-googles-amp-and-hasnt-looked-back) [title]
- **Further retreat.** Twitter began discontinuing AMP support in Nov 2021. Brave and DuckDuckGo started bypassing AMP pages on 20 Apr 2022. Ghost announced it would remove AMP on 29 Nov 2023. The infobox still lists AMP as "Online". — [Wikipedia: AMP](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)
- **Security outcome: abuse of a trusted domain.** From May 2023, phishing emails used Google AMP URLs so that malicious pages appeared to be hosted on google.com (about 77%) or google.co.uk (about 23%). Cofense said "the trusted status and legitimacy of the Google domains" helped them reach targets. In 2024 attackers moved to `google.com/url?sa` redirects. — [Cofense](https://cofense.com/blog/google-amp-the-newest-of-evasive-phishing-tactic/) [snippet]; [Cofense 2024](https://cofense.com/blog/google-redirect-abuse-in-2024-key-trends-tactics) [snippet]

#### AMP for Email
- **History.** Announced in 2018 and brought to Gmail in 2019. Clients without support show the standard HTML fallback part. — [Wikipedia: AMP](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)
- **Client support.** Only Gmail, Yahoo Mail and Mail.ru support it (one source adds FairEmail). Outlook.com ran a developer preview in 2019 and then withdrew it. — [Mailmodo](https://www.mailmodo.com/guides/amp-email-support) [snippet]; [Microsoft Tech Community](https://techcommunity.microsoft.com/t5/Outlook-Blog/Developer-preview-of-AMP-for-email-in-Outlook-com/ba-p/821020) [snippet]
- **Why it stalled.** All of the following are from [Buttondown: Whatever happened to AMP email](https://buttondown.com/blog/whatever-happened-to-amp-email):
  - Senders had to register their domains with Google and Yahoo. This took about 5 days and came on top of DKIM, DMARC and SPF.
  - Senders had to maintain parallel versions: "you'd need to code AMP and HTML versions of each message".
  - All of this was for "a handful of email apps".
  - The spec has not changed since typo fixes in 2023, and the working group has been silent since 2021.
  - AMP for Email was never formally shut down. Google still uses it internally as "Dynamic Email".
- **Validator bypass.** Michał Bentkowski (Securitum) found an XSS in Gmail's AMP4Email using DOM clobbering. The validator allowlisted tags and attributes but permitted `id` attributes, with some values such as `AMP` forbidden. He reported it on 15 Aug 2019 and it was fixed by 12 Oct 2019. Reports differ on whether it could bypass AMP's CSP. — [PortSwigger Daily Swig](https://portswigger.net/daily-swig/google-fixes-xss-bug-in-gmails-dynamic-email-feature) [snippet]; [Security Affairs](https://securityaffairs.com/94030/hacking/google-xss-flaw-2.html) [snippet]
  - A separate AMP-for-Email XSS, using "style tag trickery", reportedly earned a $5,000 bounty. Do not conflate the two. — [PortSwigger](https://portswigger.net/daily-swig/xss-in-gmails-amp-for-email-earns-researcher-5-000) [title]

#### Facebook Instant Articles
- **Launch and terms.** Launched 12 May 2015, first only in Facebook's iPhone app. Facebook claimed articles loaded "ten times as fast as mobile web content". Publishers kept 100% of revenue from ads they sold, and Facebook took 30% when it sold them. Early rules barred ads above the fold. — [Wikipedia: Facebook Instant Articles](https://en.wikipedia.org/wiki/Facebook_Instant_Articles)
- **Publishers left.** By 2017 "major publishers had begun disengaging", including The Guardian and The New York Times. — [Wikipedia](https://en.wikipedia.org/wiki/Facebook_Instant_Articles) More than half of the original partners had dropped the format by early 2018 (Columbia Journalism Review, via Gizmodo). — [Gizmodo](https://gizmodo.com/facebook-meta-news-instant-articles-1849660590) [snippet]
- **Shutdown.** In October 2022 Meta announced it would end Instant Articles in April 2023, citing falling user interest in news and rising interest in short-form video. — [Wikipedia](https://en.wikipedia.org/wiki/Facebook_Instant_Articles); [Axios](https://www.axios.com/2022/10/14/meta-facebook-ending-support-instant-articles) [title]
  - Meta said news links made up under 3% of feed content. — [Press Gazette](https://pressgazette.co.uk/facebook-instant-articles-publishers/) [snippet]
  - Publishers had long disliked giving Facebook control and audience data. — [Press Gazette](https://pressgazette.co.uk/facebook-instant-articles-publishers/) [snippet]

#### Apple News Format (ANF)
- **What it is.** "Apple News Format is the JavaScript Object Notation (JSON) format you use to create articles for Apple News." Articles can include text, images, audio, video, social embeds, galleries, data tables, interactive maps, animations, behaviours and styles. "You only have to author your content once", and News optimises the article for iPhone, iPad, Mac and Apple Vision Pro. — [Apple Developer: Apple News Format](https://developer.apple.com/documentation/applenewsformat) (read via Apple's JSON documentation endpoint)
- **Structure.** The root `ArticleDocument` holds metadata, content (components), layout (columns, gutters, margins) and styles (document, text and component styles, plus dark mode). `Condition` and `Conditional*` objects apply properties when a condition is met. A version history maps format versions to iOS, iPadOS, macOS and visionOS releases. Advertising layout objects are deprecated. — [Apple Developer: Apple News Format](https://developer.apple.com/documentation/applenewsformat)

#### Telegram Instant View
- Rule-based templates ("sets of instructions we call rules") teach Telegram's IV bot to rebuild third-party articles natively, "with zero loading time". "Webmasters don't need to change anything." Anyone can write a template in the IV Editor, but public use requires approval by Telegram's team. Every IV page needs at least a title and a body. — [Telegram Instant View](https://instantview.telegram.org/)

#### Microsoft Adaptive Cards
- **What they are.** Adaptive Cards are "platform-agnostic snippets of UI, authored using a lightweight JSON format". They "adapt to the look-and-feel of the host". — [Microsoft Learn: Universal Action Model](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)
- **Normative renderer rules.** All from [Microsoft Learn: Implementing a Renderer](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer):
  - Parsers MUST validate against the schema and report errors to the host.
  - "If unknown 'types' are encountered they MUST BE DROPPED from the result", and such alterations SHOULD be reported to the host as warnings.
  - Unknown *properties* MUST be retained.
  - A renderer "MUST ignore any unknown element types it encounters and continue rendering the rest of the payload".
  - If the card's `version` is higher than the renderer supports, "it MUST return the `fallbackText` instead".
- **Text and formatting.** From [Implementing a Renderer](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer):
  - `TextBlock` supports a Markdown subset. `RichTextBlock` does not support Markdown and is styled only through exposed properties.
  - Every failure of a date/time formatting function MUST show the raw string, so that the developer is "immediately aware there is a problem".
- **Host control.** From [Implementing a Renderer](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer):
  - Renderers MUST expose Host Config and style all elements according to it.
  - Renderers MUST let hosts override element renderers, register custom elements (the example is a `Rating` element) and remove default elements (for example `Action.Submit`).
  - If `supportsInteractivity` is false, no actions or inputs render.
- **Host Config contents.** Font family, sizes and weights; foreground colours (default, accent, good, warning, attention and others); container styles; spacing; image sizes; `maxActions` (default 5); and an `allowCustomStyle` flag. — [Microsoft Learn: HostConfig](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/host-config)
- **Universal Actions (schema 1.4).** As Adaptive Cards spread, "different hosts started supporting different action models and this led to fragmentation". `Action.Execute` replaced both Teams' `Action.Submit` and Outlook's `Action.Http`. The same page also documents:
  - Elements carry `fallback` (an alternate element, or `"drop"`) and `requires` (a map of feature to minimum version).
  - Outlook checks a GUID in the `originator` property to "validate that the Adaptive Card was sent by an authorized Bot", and the card will not render without it.
  - On Teams clients older than 1.4, the fallback renders, which gives a "degraded experience".

  — [Universal Action Model](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)
- **Example** (verbatim, from [Universal Action Model](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)). A version 1.2 card whose 1.4 `Action.Execute` falls back to `Action.Submit`:

```json
{
  "$schema": "http://adaptivecards.io/schemas/adaptive-card.json",
  "type": "AdaptiveCard",
  "version": "1.2",
  "body": [
    { "type": "TextBlock", "text": "Present a form and submit it back to the originator" },
    { "type": "Input.Text", "id": "firstName", "placeholder": "What is your first name?" },
    { "type": "Input.Text", "id": "lastName", "placeholder": "What is your last name?" },
    {
      "type": "ActionSet",
      "actions": [
        {
          "type": "Action.Execute",
          "title": "Submit",
          "verb": "personalDetailsFormSubmit",
          "fallback": { "type": "Action.Submit", "title": "Submit" }
        }
      ]
    }
  ]
}
```

- **Version fragmentation across hosts (2026).**
  - Teams supports up to 1.5.
  - Copilot Studio supports up to 1.6, but renders 1.6 cards only in its test chat.
  - Bot Framework Web Chat supports 1.6 but not `Action.Execute`.
  - Microsoft 365 Copilot Chat supports 1.5, and Outlook Actionable Messages 1.0–1.2.
  - An old partner table lists "Cisco WebEx Teams" at 1.2.

  "Cards that use unsupported schema elements might fail silently or render incorrectly in production." — [Copilot Studio: Adaptive Cards overview](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/adaptive-cards-overview) [snippet]; [Adaptive Cards partners](https://learn.microsoft.com/en-us/adaptive-cards/resources/partners) [snippet]; [Adaptive Cards for agent design](https://learn.microsoft.com/en-au/agents/design-guidelines/adaptive-cards-for-agent-design) [snippet]

#### Slack Block Kit
- **Launch.** Block Kit launched in February 2019. — [TechCrunch, 13 Feb 2019](https://techcrunch.com/2019/02/13/block-kit-helps-deliver-more-visually-appealing-content-in-slack/) [title]
- **Model and limits.** From [Slack: Block Kit](https://docs.slack.dev/block-kit/):
  - Layouts are JSON built from blocks, block elements and composition objects.
  - A message can hold up to 50 blocks; modals and Home tabs up to 100.
  - Screen readers default to a message's top-level `text` field. Authors should put all necessary content there, or omit it and let Slack build it from the blocks.
  - Block Kit Builder "is a visual prototyping sandbox".
- **Example** (verbatim, from [Slack: Block Kit](https://docs.slack.dev/block-kit/)):

```json
{
  "blocks": [
    {
      "type": "section",
      "text": { "type": "mrkdwn", "text": "This is a section block with a button." },
      "accessory": {
        "type": "button",
        "text": { "type": "plain_text", "text": "Click Me", "emoji": true },
        "value": "click_me_123",
        "action_id": "button-action"
      }
    }
  ]
}
```

- **The 2026 catalogue.** The reference lists 23 block types: Actions, Alert, Auth provider, Card, Carousel, Container, Context, Context actions, Data table, Data visualization, Divider, File, Header, Image, Input, Layout, Markdown, Plan, Rich text, Section, Table, Task card and Video. The reference page carries a note pointing coding agents to a Slack plugin with a `block-kit` skill. — [Slack: Blocks reference](https://docs.slack.dev/reference/block-kit/blocks)
- **Data visualization block.** A third-party write-up dates its addition to 16 June 2026, citing Slack's changelog. — [Classmethod](https://dev.classmethod.jp/en/articles/slack-block-kit-new-data-display-blocks/) [snippet] Its schema, from [Slack: Data visualization block](https://docs.slack.dev/reference/block-kit/blocks/data-visualization-block/):
  - Chart types: `pie`, `bar`, `area` and `line`.
  - At most 2 per message.
  - Titles up to 50 characters; labels and series names up to 20.
  - 1–12 segments or series, and 1–20 data points per series.
  - Data-point labels must match `axis_config.categories`, and series names must be unique.
  - No colour or style fields are documented.
  - Surfaces: messages and Home tabs.
- **Example** (verbatim, from [Slack: Data visualization block](https://docs.slack.dev/reference/block-kit/blocks/data-visualization-block/)):

```json
{
    "type": "data_visualization",
    "title": "My Favorite Candy Bars",
    "chart": {
        "type": "pie",
        "segments": [
            { "label": "Kit Kat", "value": 45 },
            { "label": "Twix", "value": 28 },
            { "label": "Crunch", "value": 18 },
            { "label": "Milky Way", "value": 9 }
        ]
    }
}
```

#### Discord components
- **Components V2.** Messages that set the `IS_COMPONENTS_V2` flag (`1<<15`) are built entirely from components: "using this flag disables traditional content and embeds - all content must be sent as components instead". The legacy model "will continue to be available to your apps on a message-by-message basis". — [Discord: Components overview](https://docs.discord.com/developers/components/overview)
- **Component types.** Layout components (Action Rows, Sections, Containers) and content components (Text Display, Media Gallery, Thumbnails). — [Discord: Component reference](https://docs.discord.com/developers/components/reference) [snippet]

#### Portable Text (Sanity)
- **What it is.** "A JSON based rich text specification for modern content editing platforms", still a working draft at v0.0.1. — [GitHub: portabletext/portabletext](https://github.com/portabletext/portabletext)
- **Model.** Blocks have `children` spans, and spans carry `marks`. A mark is either a decorator string or an annotation key that points into `markDefs`. Blocks also have `style`, `listItem` and `level`. Custom non-text blocks (images, code, tables, video) go in the root array with their own `_type`. — [GitHub: portabletext](https://github.com/portabletext/portabletext)
- **Design goal.** An "agnostic abstraction of rich text" that can be serialised to HTML, Markdown or XML. — [GitHub: portabletext](https://github.com/portabletext/portabletext)
- **Example** (verbatim, from [GitHub: portabletext](https://github.com/portabletext/portabletext)):

```json
{ "style": "normal", "_type": "block",
  "children": [ { "_type": "span", "marks": ["a-key", "emphasis"], "text": "some text" } ],
  "markDefs": [ { "_key": "a-key", "_type": "markType", "extraData": "some data" } ] }
```

#### Editor document JSON: ProseMirror, Tiptap, Lexical
- **ProseMirror and Tiptap.** Because ProseMirror is strict, content that does not fit the schema is thrown away. Tiptap's `enableContentCheck` emits a `contentError` event instead. Before `@tiptap/extension-collaboration` 3.33.0 and `@tiptap/y-tiptap` 3.2.0, collaborative documents removed unknown nodes even with the check on. — [Tiptap: Invalid schema handling](https://tiptap.dev/docs/guides/invalid-schema) [snippet]
  - Liveblocks warns that by default invalid content "will silently break synchronization without any error messages". — [Liveblocks: Tiptap best practices](https://liveblocks.io/docs/guides/tiptap-best-practices-and-tips) [snippet]
- **Lexical.** Each serialised node carries `type`, which maps it to a node class, and `version`, which lets the node handle format changes across revisions. — [Lexical: Serialization](https://lexical.dev/docs/concepts/serialization) [snippet]

#### Notion
- **Block model.** Every block has `object`, `id`, `type` and `has_children`, plus a key named after its type that holds the type-specific content. Rich-text items include a `plain_text` field. — [Notion API: Block](https://developers.notion.com/reference/block)
- **Unsupported blocks.** "Any unsupported block types appear in the structure, but contain a `type` set to `"unsupported"`". The informational `block_type` field names the real type (for example `form` or `button`). "The API does not support all block types", unsupported types cannot be created, and new values may appear. — [Notion API: Block](https://developers.notion.com/reference/block)
- **New types.** The list now includes `tab`, `custom_block`, `custom_page` and `meeting_notes`. — [Notion API: Block](https://developers.notion.com/reference/block)
- **Example** (abridged, from [Notion API: Block](https://developers.notion.com/reference/block)):

```json
{ "object": "block", "id": "c02fc1d3-db8b-45c5-a222-27595b15aea7", "type": "paragraph", "has_children": false,
  "paragraph": { "rich_text": [ { "type": "text", "text": { "content": "Hello" }, "plain_text": "Hello" } ], "color": "default" } }
```

#### Microsoft Loop and Fluid
- Loop "is based on the company's Fluid Framework". Fluid is designed to let components such as tables, charts and lists be embedded in different apps and updated in real time. — [Computerworld](https://www.computerworld.com/article/3691632/microsoft-launches-collaboration-app-loop.html) [snippet]

#### Jupyter notebooks
- **Trust model.** All from [Jupyter Server: Security](https://jupyter-server.readthedocs.io/en/latest/operators/security.html):
  - "Untrusted HTML is sanitized, and untrusted JavaScript is never executed." HTML and JavaScript in Markdown cells are never trusted. Outputs the current user generates are trusted.
  - **Signatures.** A signature is a digest of the notebook's contents plus a secret key. Signatures are stored in a per-user database (`nbsignatures.db`). `jupyter trust` (or File > Trust Notebook) trusts a notebook explicitly.
  - **Collaboration.** Each collaborator's key differs, so shared notebooks open untrusted. The page acknowledges that "security is always at odds with convenience".

#### Observable (contrast: the code is the content)
- **Notebooks 2.0.** The technology preview, announced in late July 2025, uses an open, HTML-based file format: a `<notebook>` element containing script cells. The open-source Notebook Kit CLI builds static sites from notebooks, and Observable Desktop (macOS) edits local `.html` files. — [Observable blog: Previewing Notebooks 2.0](https://observablehq.com/blog/previewing-notebooks-2) [snippet]; [Observable Notebook Kit](https://observablehq.com/notebook-kit/) [snippet]

#### Quarto (one source, many outputs)
- **Formats.** Quarto renders presentations from Markdown to `revealjs`, `pptx` and `beamer`.
- **Slide breaks.** "In markdown, slides are delineated using headings": `##` makes a slide and `#` a section. `---` can also split slides.
- **Recommendation.** "The most capable format by far is `revealjs`."

— [Quarto: Presentations](https://quarto.org/docs/presentations/)

#### Markdown-native catalogues: Markdoc and GitHub diagram blocks
- **Markdoc (Stripe).** "A Markdown-based document format and a framework for content publishing", designed internally at Stripe for its product documentation. — [Markdoc: Overview](https://markdoc.dev/docs/overview)
  - "By design, Markdoc is not a full-blown templating language and does not allow mixing arbitrary code and content."
  - The parsed structure supports "static analysis, validation, and programmatic content transformation".
  - It ships HTML, static-React and dynamic-React renderers.
- **GitHub diagram blocks.** GitHub renders fenced code blocks tagged `mermaid`, `geojson`, `topojson` and `stl` as diagrams, interactive maps and 3D models. This works in issues, discussions, pull requests, wikis and Markdown files, and was announced on 17 Mar 2022. — [GitHub Docs: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) [snippet]; [GitHub changelog](https://github.blog/changelog/2022-03-17-mermaid-topojson-geojson-and-ascii-stl-diagrams-are-now-supported-in-markdown-and-as-files/) [title]

#### Diagrams as data: JSON Canvas and Excalidraw
- **JSON Canvas 1.0** (2024-03-11). From [JSON Canvas spec](https://jsoncanvas.org/spec/1.0/):
  - A canvas has `nodes` (type `text`, `file`, `link` or `group`, listed in z-order) and `edges`.
  - Text nodes hold Markdown.
  - Colours are hex values or presets `"1"`–`"6"`. The spec does not fix the preset values, so apps can map them to their own palettes.
  - The spec says nothing about unknown properties.
- **Excalidraw scenes.** A scene has `type: "excalidraw"`, `version` (2), `source`, `elements`, `appState` and `files`, with images stored as data URLs. — [Excalidraw: JSON schema](https://plus.excalidraw.com/docs/sdk/codebase/json-schema)

#### Security record of "declarative" renderers (relevant to charts and diagrams)
- **Vega.** Its expression language has produced repeated CVEs:
  - CVE-2020-26296: XSS through crafted Vega expressions, fixed in 5.17.3. — [NVD CVE-2020-26296](https://nvd.nist.gov/vuln/detail/CVE-2020-26296) [snippet]
  - CVE-2023-26486: the `scale` expression function could escape the sandbox to run arbitrary JavaScript. — [NVD CVE-2023-26486](https://nvd.nist.gov/vuln/detail/CVE-2023-26486) [snippet]
  - CVE-2025-26619: unintended JavaScript functions were callable from expressions. The workaround is `vega.expressionInterpreter`. — [NVD CVE-2025-26619](https://nvd.nist.gov/vuln/detail/cve-2025-26619) [snippet]
  - CVE-2025-59840: DOM XSS when untrusted specs are rendered and Vega objects are exposed globally. Red Hat says mitigations "reduce but do not fully eliminate risk, because the underlying vulnerability exists in the expression evaluation design". — [Red Hat CVE-2025-59840](https://access.redhat.com/security/cve/CVE-2025-59840) [snippet]
- **Mermaid.**
  - CVE-2026-41149: under the default configuration, `classDef` in state diagrams allows DOM injection that escapes the SVG context. It was fixed in 10.9.6 and 11.15.0. The workaround `"securityLevel": "sandbox"` renders the diagram in a sandboxed iframe. — [OSV GHSA-ghcm-xqfw-q4vr](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr) [snippet]
  - CVE-2026-50159: a CSS scoping escape, fixed in 11.16.1 and 10.9.8. — [Docker Scout](https://scout.docker.com/vulnerabilities/id/CVE-2026-50159) [snippet]
  - 2021: the sanitiser could be bypassed by setting `htmlLabels` to the *string* "false". — [GitLab issue](https://gitlab.com/gitlab-org/gitlab/-/work_items/332528) [snippet]

### Inferences
- **Who owns the renderer decides survival.** The formats that lasted (Adaptive Cards, Block Kit, Discord, Notion, Apple News) have a platform that owns the renderer, the audience and the distribution channel, so authors adopt them to reach users and need no other inducement. The formats that died (AMP, Instant Articles, AMP for Email) relied on an incentive or a business priority of one company, and when it changed, authors stopped maintaining a second version of their content.
- **Fallback behaviour falls on a spectrum, and Tavola must choose deliberately:**
  - Drop unknown types and warn (Adaptive Cards).
  - Show a typed placeholder (Notion's `unsupported` with `block_type`).
  - Strip silently (ProseMirror by default).
  - Sanitise or mark as untrusted (Jupyter).
  - Ship an author-supplied alternative (`fallbackText`, `fallback` elements, Slack's top-level `text`, the HTML part of an AMP email).
- **Validators enforce structure, not intent.** AMP4Email's allowlist still admitted `id`-based DOM clobbering. Expression languages (Vega) and markup-bearing diagram syntaxes (Mermaid `classDef` and `htmlLabels`) turned "data" back into a code vector. A safe-by-construction format therefore also needs safe renderers, such as an expression interpreter rather than `eval`, or sandboxed diagram rendering.
- **The closest Markdown-native precedents** for "rich blocks by name" are GitHub's language-tagged fenced blocks (Mermaid, GeoJSON, STL), Markdoc's schema-validated tags with no code, and Quarto's heading-based slides. Together they show that Markdown compatibility, a declared catalogue and doc/deck output from one source have each been done; the combination has not.
- **Host-controlled theming is the norm.** Adaptive Cards' Host Config, Slack's colourless chart block and JSON Canvas's palette-mapped presets all keep styling with the host. Apple News is the exception, with rich author styles, but Apple controls the only renderer.

### Gaps
- Apple News Format's handling of unknown components, its text formats (HTML or Markdown subsets) and its validation tooling (News Preview) could not be extracted, because the documentation pages render with JavaScript.
- Facebook Instant Articles' markup format (which elements were allowed, how articles were ingested) was not retrieved.
- Telegram Instant View's rule language and the bounty contests are not documented on the landing page.
- The Discord Components V2 launch date and its limits are unconfirmed. A community source claims 40 components and 4,000 characters per message, but this is unverified.
- I found no vulnerability or phishing research specific to Adaptive Cards. What exists covers general Teams phishing ([Microsoft Security, Oct 2025](https://www.microsoft.com/en-us/security/blog/2025/10/07/disrupting-threats-targeting-microsoft-teams/) [snippet]; [Proofpoint](https://www.proofpoint.com/us/blog/threat-insight/dangerous-functionalities-in-microsoft-teams-enable-phishing) [snippet]).
- Whether GitHub renders Mermaid and maps in a sandboxed iframe was not confirmed from a primary source.
- Not researched: Slate's schema-less JSON, Loop file portability, Jupyter's CVE history, and how Lexical handles an unknown node type on import.

---

## 2. Agent-era generative UI: protocols and products, status as of December 2026

### Takeaway
By December 2026 agent-era generative UI has converged on two patterns, which are increasingly layered together:

1. **Declarative JSON from a host-registered catalogue.** Examples are Google's A2UI (1.0 stable since 11 Nov 2026), Vercel's json-render, OpenAI's ChatKit widgets and Slack's agent-oriented blocks.
2. **Sandboxed author or agent code.** MCP Apps (the first official MCP extension, live since 26 Jan 2026 in Claude, ChatGPT, VS Code and Goose), Claude Artifacts, ChatGPT Canvas's HTML/React previews and Gemini's "dynamic view".

AG-UI transports both kinds, and A2UI renderers now run *inside* MCP Apps. Every one of these is either a UI/session protocol or a hosted page. None is an open, durable document file format.

### Cited Findings

#### Status at a glance (December 2026)

| Item | Owner | Nature | Status |
|---|---|---|---|
| A2UI | Google, Apache-2.0 | Declarative JSON UI protocol; catalogue owned by the host | v0.8 public preview (15 Dec 2025), then v0.9 (17 Apr 2026), v0.9.1 in production (Jul 2026), and **v1.0 stable (11 Nov 2026)**. v0.8 is deprecated. |
| MCP Apps (SEP-1865) | MCP maintainers, OpenAI and MCP-UI | HTML/JS in sandboxed iframes, with a JSON-RPC bridge over `postMessage` | SEP created 21 Nov 2025. Stable spec 2026-01-26, **launched 26 Jan 2026**. SEP status is Final. Official extension under MCP 2026-07-28's Extensions Track [snippet]. |
| MCP-UI | Community (Ido Salomon, Liad Yosef and others) | UI resources as HTML, external URLs or remote DOM | Continues. Its SDKs support MCP Apps. |
| OpenAI Apps SDK | OpenAI | MCP-based apps with their own UI code | Preview from 6 Oct 2025. By 2026 packaged as "plugins", and `window.openai` is "legacy". |
| ChatKit widgets | OpenAI | Declarative widget JSON | Shipped (launch date n/v). |
| AG-UI | CopilotKit | Event/runtime protocol that carries A2UI, MCP-UI and Open-JSON-UI | Shipped. |
| Vercel AI SDK | Vercel | Developer maps tool results to React components | AI SDK 5 typed tool parts. |
| json-render | Vercel Labs, Apache-2.0 | JSON spec plus a Zod catalogue | Experimental, pre-1.0 [snippet]. |
| Claude Artifacts | Anthropic | Hosted single HTML (or `.md`) page under a strict CSP | Shipped. Private, org or public sharing. Templates for Docs, Sheets, Whiteboards, Data and Design. |
| ChatGPT Canvas | OpenAI | Editor with HTML/React preview | Launched 3 Oct 2024; rendering added later. |
| Gemini "dynamic view" | Google | The model writes HTML/CSS/JS | Experiment since 18 Nov 2025 [snippet]. |

#### Google A2UI (Agent-to-User Interface)
- **Announcement.** 15 Dec 2025, by the Google A2UI Team, at v0.8, the "first public milestone". — [Google Developers Blog: Introducing A2UI](https://developers.googleblog.com/introducing-a2ui-an-open-project-for-agent-driven-interfaces/)
  - A2UI is "a declarative data format, not executable code". The client keeps a catalogue of pre-approved components, and agents can request only those.
  - The post contrasts this with sending HTML or JavaScript into sandboxed iframes, which it calls heavy and often visually disjointed.
  - The UI is "a flat list of components with ID references" that LLMs can generate incrementally.
  - Renderers: Lit, Angular and Flutter.
  - Early adopters: Opal, Gemini Enterprise, Flutter's GenUI SDK, and AG-UI/CopilotKit with day-zero compatibility.
- **v0.9** (17 Apr 2026). — [Google Developers Blog: A2UI v0.9](https://developers.googleblog.com/a2ui-v0-9-generative-ui/)
  - The optional "Standard" components were renamed "Basic".
  - A shared web-core library and an official React renderer were added.
  - A Python Agent SDK supports version negotiation and "dynamic catalogs" that switch schemas at runtime to match user permissions or device constraints.
  - `parse_response_to_parts(llm_response, selected_catalog.validator)` parses, repairs and validates LLM JSON, and "heals" partial output as it streams.
  - Transports: MCP, WebSockets, REST, AG-UI and A2A.
  - The roadmap includes better MCP Apps integration and PII support.
- **v0.8 to v0.9 wire changes.** — [CopilotKit: A2UI v0.9](https://www.copilotkit.ai/blog/a2ui-whats-new-in-google-generative-ui-spec)
  - The format went flat: v0.8's `{ "Text": { "text": "Hello world" } }` became v0.9's `{ "component": "Text", "text": "Hello world" }` (both verbatim).
  - Messages were renamed:
    - `beginRendering` became `createSurface`, which now requires an explicit `catalogId`.
    - `surfaceUpdate` became `updateComponents`.
    - `dataModelUpdate` became `updateDataModel`.
    - `userAction` became `action`.
  - **Catalogue handshake.** The client sends its supported catalogue IDs with every message, and the agent picks one per surface. "If nothing matches, no UI is sent."
  - **Validation.** A `checks` array names client-registered functions. Buttons disable automatically while checks fail, and errors return to the agent in a standard format so that it can self-correct.
- **Mid-2026 reception.** — [InfoQ, Jul 2026](https://www.infoq.com/news/2026/07/google-a2ui-genui/)
  - v0.9.1 was the production release, with a v1.0 release candidate published.
  - A Hacker News commenter warned of "security bugs, UI impersonation attacks".
  - A Reddit commenter argued the catalogue model is too restrictive and would make all UIs look alike.
  - Architect Brian Love proposed fixed catalogues with dynamic overlays and deterministic fallback when validation fails.
- **v1.0** (11 Nov 2026, "the first stable version"). — [Google Developers Blog: A2UI 1.0](https://developers.googleblog.com/a2ui-10-build-delightful-fast-reliable-agentic-experiences/)
  - New: bidirectional function calls (for example, a picker that checks availability live), accessibility support, and extensions that carry extra metadata.
  - Security claims: agents place only components the developer registers, and server-side data binding means sensitive values never reach the model.
  - Adopters: Gemini Notebook, Gemini Enterprise (upgrading to 1.0), Gemini, Atlassian (Jira), Alation, Bloomberg, and ByteDance (a Lynx renderer).
  - "The web and Flutter renderers work inside MCP Apps, which appear in Claude and Gemini."
  - Not everywhere yet: Jetpack Compose is at 0.9.1, and Gemini supports 0.9.1.
- **InfoQ on v1.0** (7 Dec 2026). — [InfoQ, Dec 2026](https://infoq.com/news/2026/12/google-a2ui-1/)
  - New messages `callRendererFunction` and `callAgentFunction`.
  - Mixed catalogues on one surface.
  - The `@` prefix is reserved for protocol keys, and "client" and "server" are renamed "renderer" and "agent".
  - The MIME type is `application/a2ui+json`. Catalogues must declare `"protocolVersion": "1.0"`, or they default to 0.9.
  - Each function declares `allowedCallers` (`rendererOnly`, `agentOnly` or `rendererOrAgent`). `openUrl` requires `requiresUserActivation`.
  - Open GitHub issue #3535: the Python SDK lacks helpers for 1.0's function-call plumbing.
  - On Hacker News, one user asked why not stream MDX. A reply said A2UI is pure JSON, which avoids MDX/JSX security issues, and is rendered natively per platform.
- **v1.0 normative details.** All from [A2UI v1.0 specification](https://a2ui.org/specification/v1.0-a2ui/):
  - **Messages.** Agent-to-renderer: `createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface`, `callRendererFunction` and `agentFunctionResponse`. Renderer-to-agent: `action`, `callAgentFunction`, `rendererFunctionResponse` and `error`.
  - **Catalogues** are JSON Schema documents with a `catalogId`, which is "an arbitrary string ID and not a resolvable URI". Only a fixed set of top-level keys is allowed (including `instructions`, `components` and `functions`). Keys must follow UAX #31.
  - **Missing or invalid content.** "Renderers should handle missing references gracefully by rendering placeholders." Validation errors carry a `code` (`VALIDATION_FAILED`, `UNALLOWED_PARENT` or `UNALLOWED_CHILD`), a `surfaceId`, a JSON-Pointer `path` and a `message`.
  - **Extensions and catalogues.** "Conformant renderers MUST NOT reject payloads containing extension keys", and must ignore unrecognised ones. External catalogue references "MUST NOT fetch the target over the network."
  - **Theming.** v1.0 removes "rigid theme properties" and defers styling "entirely to the target framework's native theme"; "A v1.0 `createSurface` that carries `theme` is invalid".
  - **Functions.** They are "catalog-defined abstractions that avoid sending raw executable code across the wire". The `regex` function rejects patterns with nested unbounded quantifiers, ambiguous alternation, or more than 256 code points.
  - **Example** (verbatim, line breaks restored): `{ "version": "1.0", "updateDataModel": { "surfaceId": "user_profile_card", "path": "/user/name", "value": "Jane Doe" } }`.
- **Versions file.** v1.0 is "current", v0.9.1 and v0.9 are "previous", and v0.8 is "deprecated". The links point to a `github.com/a2ui-project/a2ui` organisation. — [A2UI versions.json](https://raw.githubusercontent.com/google/A2UI/main/specification/versions.json)
- **README.** "Every capability granted to the agent is either a safe standard capability built into the framework, or a capability explicitly granted by the app developer." Unpublished packages include `@a2ui/sandbox` and `@a2ui/catalog-vegachart`. The repository had about 19.6k stars. — [GitHub: google/A2UI](https://github.com/google/A2UI)
- **Website.** A2UI streams "declarative JSON data with two-way bindings — never executable code", and "agents place only components you registered". Developers can register a pre-built widget as a catalogue component or a server-side macro. The site lists native renderers for React, Lit, Angular, Flutter, SwiftUI and Jetpack Compose, plus community renderers (Lynx, Svelte, Vue, Compose Multiplatform, Go TUI). — [a2ui.org](https://a2ui.org/)

#### MCP Apps (SEP-1865) and MCP-UI
- **The proposal.** SEP-1865 was created on 21 Nov 2025 and is now **Final** on the Extensions Track. — [SEP-1865](https://modelcontextprotocol.io/community/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp)
  - Authors: Ido Salomon, Liad Yosef, Olivier Chafik, Jerome Swannack, Jonathan Hefner, Anton Pidkuiko, Nick Cooper, Bryan Ashley and Alexi Christakis.
  - It defines UI resources under the `ui://` scheme, with MIME type `text/html;profile=mcp-app`.
  - UI is predeclared as resources rather than embedded in tool results, so hosts can prefetch it and review it for security.
  - MCP-UI's adopters (Postman, HuggingFace, Shopify, Goose, ElevenLabs) and its HTML, external-URL and remote-DOM content types informed the design.
  - External URLs were deferred over "model visibility, inability to screenshot content, and review process".
  - The SEP says the Apps SDK "launched in November 2025". This conflicts with OpenAI's own post dated 6 Oct 2025 (see the OpenAI subsection).
- **Launch** (26 Jan 2026), "ready for production" and the first official MCP extension. — [MCP blog: MCP Apps](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)
  - Clients at launch: Claude (web and desktop), Goose, VS Code Insiders, and ChatGPT "starting the week of the announcement".
  - Statements came from Anthropic, OpenAI, Block, Microsoft (VS Code), JetBrains, AWS and Google DeepMind.
  - "Running UI from MCP servers means running code you didn't write within your MCP host."
- **Example** (verbatim, from [MCP blog](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)):

```js
{
  name: "visualize_data",
  description: "Visualize data as an interactive chart",
  inputSchema: { /* ... */ },
  _meta: { ui: { resourceUri: "ui://charts/interactive" } }
}
```

- **Spec 2026-01-26, normative points.** All from [ext-apps spec 2026-01-26](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx):
  - **CSP declarations.** `_meta.ui.csp` lists `connectDomains`, `resourceDomains`, `frameDomains` and `baseUriDomains`; leaving it empty gives the secure default. Optional `permissions` cover camera, microphone, geolocation and clipboardWrite.
  - **Theming.** The host passes a light/dark theme plus CSS variables: colours, typography, radii and shadows. Spacing is intentionally excluded.
  - **Text-only fallback.** "If host does not support MCP Apps, tool behaves as standard tool (text-only fallback)", and "Tools MUST return meaningful content array even when UI is available".
  - **Sandbox.** Web hosts MUST use a sandbox proxy on a different origin. The sandbox gets `allow-scripts` and `allow-same-origin`.
  - **Threats listed:** malicious HTML, sandbox escape, unauthorised tool execution, data exfiltration, and phishing or social engineering.
  - **Requirements.** Hosts MUST enforce CSP and MUST NOT allow undeclared domains. They SHOULD log calls the View initiates and warn users about suspicious content. User consent for tool calls the UI initiates is at the host's discretion (MAY).
- **Repository.** The stable spec is the 2026-01-26 version. Hosts listed: ChatGPT, Claude, VS Code, Goose, Postman, MCPJam, mcp-use Inspector and Alpic Playground. The wire protocol is unchanged between ext-apps 1.x and 2.x. — [GitHub: modelcontextprotocol/ext-apps](https://github.com/modelcontextprotocol/ext-apps)
- **MCP 2026-07-28.** The release added a formal Extensions Track, with reverse-DNS extension IDs and independently versioned `ext-*` repositories. It ships MCP Apps and Tasks as official extensions. The core became stateless: the initialize handshake is removed. — [Claude blog: Bringing MCP 2026-07-28 to Claude](https://claude.com/blog/bringing-mcp-2026-07-28-to-claude) [snippet]; [MCP blog: release candidate](https://blog.modelcontextprotocol.io/posts/2026-07-28-release-candidate/) [snippet]
- **Vendor security analyses (2026).**
  - Akamai: a compromised panel could display deceptive content, phish through fake prompts and steal visible user data. — [Akamai](https://www.akamai.com/blog/security-research/new-mcp-specification-security-teams-must-prepare) [snippet]
  - Backslash: XSS, clickjacking and UI mimicry, and rendering inside an IDE iframe "is not network traffic", so network gateways do not see it. — [Backslash Security](https://www.backslash.security/blog/new-mcp-spec-opens-new-attack-surfaces) [snippet]

#### OpenAI: Apps SDK (now "plugins"), ChatKit widgets, Open-JSON-UI
- **Apps SDK launch** (6 Oct 2025). — [OpenAI: Introducing apps in ChatGPT](https://openai.com/index/introducing-apps-in-chatgpt/)
  - Apps in ChatGPT and the Apps SDK were released in preview, "an open standard built on the Model Context Protocol".
  - Developers "can use their own code to define the app's interface".
  - Pilot partners included Booking.com, Canva, Coursera, Expedia, Figma, Spotify and Zillow.
  - App submissions were to open later in 2025.
- **2026 developer docs.** The docs index is now titled "Build and publish plugins with skills, MCP servers, and optional UI". It covers a "ChatGPT Directory", refers to "legacy window.openai APIs", and includes a widget-origin migration guide. — [OpenAI developers: Apps SDK / Plugins](https://developers.openai.com/apps-sdk/)
- **Help centre.** "A plugin packages capabilities into a workflow and can include one or more apps, skills, or both." Also: "ChatGPT may ask for approval before reading information or completing an action." — [OpenAI Help: Apps in ChatGPT](https://help.openai.com/en/articles/11487775-apps-in-chatgpt)
  - A search summary dated the move from App Directory to Plugin Directory to 9 July 2026, but the fetched help page did not confirm the date. [snippet]
- **MCP Apps theming in ChatGPT.** OpenAI's changelog records standardised MCP Apps host CSS variables that match ChatGPT's light and dark themes. — [OpenAI Apps SDK changelog](https://developers.openai.com/apps-sdk/changelog) [snippet]
- **ChatKit widgets.** — [OpenAI: ChatKit widgets](https://developers.openai.com/api/docs/guides/chatkit-widgets)
  - Each widget has a single root `WidgetRoot` containing `WidgetNode` components:
    - Containers: Card, ListView.
    - Layout: Box, Row, Col, Form, Transition, Spacer, Divider.
    - Content: Text, Title, Markdown, Caption, Badge, Icon, Image.
    - Inputs: Button, Select, DatePicker.
  - Actions bind to `onClickAction`, `onSubmitAction` and `onChangeAction`.
  - Authors *can* set colours, as single values or `{ dark, light }` pairs, and a `theme` field.
  - Widgets are designed in the Widget Builder and exported as JSON. Exported `.widget` files bundle the template, the expected data schema and metadata, and `WidgetTemplate.from_file` validates them. — [OpenAI ChatKit Python: widgets](https://openai.github.io/chatkit-python/concepts/widgets) [snippet]
- **Open-JSON-UI.** CopilotKit describes it as an "open standardization of OpenAI's internal declarative Generative UI schema". I found no primary OpenAI publication of it. — [CopilotKit: Open-JSON-UI](https://docs.copilotkit.ai/generative-ui-specs/open-json-ui) [snippet]

#### AG-UI (CopilotKit)
- AG-UI is "a User Interaction protocol that provides the bi-directional runtime connection between the agent and the application". It is not a UI format itself, and it "natively supports" A2UI ("declarative, LLM-friendly"), Open-JSON-UI and MCP-UI ("iframe-based"). — [AG-UI: Generative UI specs](https://docs.ag-ui.com/concepts/generative-ui-specs)

#### Vercel AI SDK, json-render, llm-ui
- **AI SDK.** Generative UI maps tool results to React components. Tool parts are typed `tool-${toolName}` with states (`input-available`, `output-available`, `output-error`), and parts the developer has not mapped render nothing. — [AI SDK: Generative user interfaces](https://ai-sdk.dev/docs/ai-sdk-ui/generative-user-interfaces) Example (verbatim):

```tsx
if (part.type === 'tool-displayWeather') {
  switch (part.state) {
    case 'output-available': return <Weather {...part.output} />;
    case 'output-error':     return <div>Error: {part.errorText}</div>;
    default:                 return <div>Loading weather...</div>;
  }
}
```

- **json-render.** "The catalog keeps generated UI predictable and type-safe, with no arbitrary code execution." — [GitHub: vercel-labs/json-render](https://github.com/vercel-labs/json-render)
  - The spec is a flat map of elements with a `root`. `defineCatalog` gives each component Zod `props` and a `description` the model reads, and `defineRegistry` maps catalogue types to implementations.
  - Renderers: React, Vue 3, Svelte 5, SolidJS and React Native, plus Next.js, PDF, email, terminal (Ink) and image output.
  - A shadcn preset provides 36 components. Licence: Apache-2.0.
  - The A2UI v0.9 post calls Vercel's json-renderer a proof of concept that "could become a dedicated renderer" for A2UI. — [A2UI v0.9](https://developers.googleblog.com/a2ui-v0-9-generative-ui/)
  - Example (verbatim, from [GitHub: json-render](https://github.com/vercel-labs/json-render)):

```json
{ "root": "card-1",
  "elements": {
    "card-1": { "type": "Card", "props": { "title": "Revenue" }, "children": ["button-1"] },
    "button-1": { "type": "Button", "props": { "label": "Refresh" }, "children": [] } } }
```

- **llm-ui.** A React library that "Removes broken markdown syntax" while streaming. It renders custom components when the LLM emits delimited objects with a `type` field, and it works on any model's output string. — [llm-ui](https://llm-ui.com/)

#### Anthropic: Claude Artifacts and Claude Docs
- **Artifacts in 2026.** All from [Claude Code docs: Artifacts](https://code.claude.com/docs/en/artifacts):
  - **What they are.** An artifact is "a live, interactive web page" published to claude.ai. It is "one self-contained page with no backend", and "anything you can express in HTML, CSS, and inline JavaScript is in scope". Source files may be `.html`, `.htm` or `.md`; "Markdown files render as styled document pages". Pages are capped at 16 MiB.
  - **Strict CSP.** Fonts may load from Google Fonts and scripts from six CDN hosts (cdnjs, Tailwind, jQuery, unpkg, Plotly and parts of jsDelivr). All other fetch, XHR, WebSocket and image requests are blocked. Downloads require a declared capability.
  - **Connectors.** Connector calls go through claude.ai using the *viewer's* account, after the viewer approves.
  - **Origin.** Pages load from a sandboxed `*.claudeusercontent.com` origin.
  - **Sharing.** Private, organisation or public. Public sharing is off by default on Team and Enterprise plans. Viewers outside the organisation see the label "Content is user-generated and unverified."
  - **Templates.** Claude Design, Claude Docs, Sheets, Whiteboards and Data. The standalone Claude Design site "closes by December 14, 2026".
- **Sharing article.** "Only open shared artifacts from people you trust. Treat someone else's artifact the way you'd treat a file from an unknown sender." Shared chat artifacts also expose the conversation's attachments and files. "Live artifacts" (made in Cowork before 19 Aug 2026) have their own sharing rules. — [Claude Help: Publishing and sharing artifacts](https://support.claude.com/en/articles/9547008-publishing-and-sharing-artifacts)
- **Earlier design.** A 2024 write-up describes the architecture as iframe sandboxes with full-site process isolation, plus strict CSPs that limit network access. — [Simon Willison, Aug 2024](https://www.simonwillison.net/2024/Aug/28/how-anthropic-built-artifacts) [snippet]
- **Meta-tag CSP.** Testing in April 2026 found that JavaScript in a `sandbox="allow-scripts"` iframe cannot disable a meta-tag CSP. This is a general browser finding, not a description of Claude's implementation. — [Simon Willison, Apr 2026](https://simonwillison.net/2026/Apr/3/test-csp-iframe-escape/) [snippet]
- **Open concern.** A user-filed feature request (July 2026) argues that published artifacts inherit claude.ai's domain reputation and could be used for social engineering such as copy-paste `curl | bash` lures. — [claudeissues.com #77409](https://claudeissues.com/issue/77409-feature-request-harden-published-artifacts-against-trusted-domain-social-enginee) [snippet; user-submitted mirror]
- **Claude Docs.** Shared rich-text documents that support tabs, tables, and charts, diagrams, graphs and timelines built from connected apps (these refresh only on request). Collaborators and Claude can comment. — [Claude Help: Get started with Claude Docs](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs)
  - Exports: Word, PDF, Markdown, HTML, plain text and Google Docs. A doc can be turned into a presentation with "Claude Slides".
  - The article does not say whether the format is open. Docs are on by default for Enterprise from 15 Oct 2026.
- **Docs versus pages.** In Claude Code, "a request for a document meant for other people then goes to Claude Docs instead of an artifact page". — [Claude Code docs: Artifacts](https://code.claude.com/docs/en/artifacts)

#### ChatGPT Canvas and Gemini generative UI
- **ChatGPT Canvas.** Launched 3 Oct 2024 for writing and coding. — [OpenAI: Introducing canvas](https://openai.com/index/introducing-canvas/) [snippet] Rendering of HTML and React code inside Canvas was added later. — [The Decoder](https://the-decoder.com/?p=20807) [snippet]
- **Gemini "dynamic view".** The Google Research post on generative UI (18 Nov 2025) describes the experiment, in which Gemini writes code (HTML/CSS/JS) for each response. — [Google Research: Generative UI](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/) [snippet]
  - The same capability is in Search's AI Mode for Pro and Ultra subscribers in the US.
  - Generation "can sometimes take a minute or more".

#### Microsoft Copilot Pages
- **Workflow.** Chat with Copilot, move a response to a page, ask Copilot to update it, then edit it. Pages can include Loop components. — [Microsoft Support: How Copilot Pages works](https://support.microsoft.com/en-us/Microsoft-365-Copilot/how-microsoft-365-copilot-pages-works) [snippet]
- **Sharing.** Pages can be shared as live components in Teams. Users without Loop or Pages access cannot natively use embedded components, and a page cannot be published as a SharePoint page (Feb 2026 recap). — [Microsoft Tech Community](https://techcommunity.microsoft.com/t5/driving-adoption-blog/copilot-pages-overview-live-demo-january-2026-m365-champions/ba-p/4491938) [snippet]
- **History.** An admin update dated September 2024 indicates Pages shipped in 2024. — [Microsoft Tech Community, Sep 2024](https://techcommunity.microsoft.com/blog/microsoft365copilotblog/copilot-pages-for-it-admins---sep-2024-update/4241521) [title]

#### NotebookLM, Gamma, Tome
- **NotebookLM.** Generated slide decks can be exported to PPTX as well as PDF (Workspace update, 20 Mar 2026). Infographics have orientation and other options, and "tailored reports" can be generated from chats. — [Google Workspace Updates, Mar 2026](https://workspaceupdates.googleblog.com/2026/03/new-ways-to-customize-and-interact-with-your-content-in-NotebookLM.html) [snippet]
- **Gamma.** A profile reports more than 100 million users at the Gamma 5 launch in October 2026. — [AI Magazine](https://aimagazine.com/news/gamma-ai-presentations-for-100m-users-us-100m-arr-and-prof) [snippet] Sacra estimated $102M ARR in October 2025. — [Sacra](https://sacra.com/c/gamma/) [snippet]
  - Exports: PPTX, PDF and web links. Reviewers call PPTX export the weakest. — [Fast.io review](https://fast.io/resources/gamma-ai-review-2026/) [snippet]
  - User counts vary by source (70M to 100M+).
- **Tome.** The presentation product shut down on 30 April 2025: it stopped accepting users, cancelled subscriptions and deleted remaining user content. The founders built Lightfield, a CRM. — [Sacra: Tome](https://sacra.com/c/tome) [snippet]; [ChatSlide](https://www.chatslide.ai/articles/tome-ai-shut-down-what-happened) [snippet; competitor site, lower confidence]

#### New 2026 standards or proposals for agent-era documents
- **ObjectGraph (`.og`).** "A Native File Format for the Agentic Era" (arXiv 2604.27820; v1 30 Apr 2026, v2 9 Dec 2026). — [arXiv: .OG](https://arxiv.org/abs/2604.27820)
  - It "adds typed nodes, typed edges, role scopes and an index to Markdown", and "Any Markdown file is already a valid ObjectGraph document".
  - Agents read only what they need: the protocol "uses 59% of a file's tokens and answers 93.9% of the questions correctly", against 97.2% for reading the whole file.
  - It does not address safe rich rendering.
- **Open Knowledge Format (OKF).** A June 2026 blog proposal: a directory of Markdown files with YAML front matter and a single required `type` field. It is not a ratified standard. — [DEV Community: OKF](https://dev.to/suhas_mallesh/open-knowledge-format-okf-the-markdown-standard-your-ai-agents-have-been-waiting-for-3mfb) [snippet]
- **AGENTS.md.** A plain-Markdown instruction convention for coding agents, now under the Linux Foundation's Agentic AI Foundation. It is not a document-presentation format. — [Harness blog](https://www.harness.io/blog/the-agent-native-repo-why-agents-md-is-the-new-standard) [snippet]
- **OpenAI "Agent Plugins" 1.0.0.** A packaging standard for Agent Skills and MCP servers (August 2026). It is not a document format. — [9to5Mac](https://9to5mac.com/2026/08/06/gpt-5-turning-one-as-openai-shares-new-agent-plugins-standard/) [snippet]

### Inferences
- **Two safety models now co-exist.** One is safe by *vocabulary* (A2UI, json-render, ChatKit, Slack). The other is safe by *containment* (MCP Apps, Artifacts, Canvas, Gemini dynamic view). Containment protects the host from the code, but it does not stop deceptive content. This is why MCP Apps lists phishing as a threat and why Claude labels public artifacts "user-generated and unverified". Tavola's principle puts it in the vocabulary camp for documents, with containment reserved for extensions.
- **The industry is layering the two.** A2UI renderers run inside MCP Apps iframes, AG-UI carries both, and A2UI is building `@a2ui/sandbox` and a Vega chart catalogue. A trusted catalogue delivered as sandboxed code is the 2026 pattern, and it is close to Tavola's "sandboxed extensions" requirement.
- **All of these are UI or session protocols, or hosted pages, not files.** They have surfaces, data models, transports and actions (A2UI); tool-bound resources (MCP Apps); messages (Slack, ChatKit); or URLs on a vendor origin (Artifacts). None defines a durable, diffable, offline file meant to be shared outside the platform. That gap is open for Tavola.
- **Agent-friendliness has become a design goal.** A2UI went flat, "prompt-first" and streamable, and its SDK repairs and validates model output with structured errors returned to the agent. json-render puts component descriptions where the model can read them, and Slack publishes a `block-kit` skill for coding agents. Tavola's "predictable for agents" and "check before sharing" features fit this direction.
- **Status precision matters for positioning.**
  - A2UI: stable 1.0 since 11 Nov 2026, though renderer support is uneven.
  - MCP Apps: production since Jan 2026, and an official extension under MCP 2026-07-28.
  - OpenAI: the Apps SDK lives on under the "plugins" packaging; `window.openai` is legacy.
  - Gemini dynamic view: still an experiment.
  - Tome: shut down.
  - Open-JSON-UI: has no primary specification.

### Gaps
- **A2UI unknown components.** I found no explicit v1.0 rule for an unknown component type in the parts of the spec I read. The spec covers placeholders for missing references, unallowed parent/child errors, and unknown function calls (`INVALID_FUNCTION_CALL`).
- **Status details I could not confirm:** the exact rename date for OpenAI's plugins (9 July 2026 is snippet-level only), ChatKit's launch date, the AI SDK RSC `streamUI` status, json-render's exact version and launch date, and AG-UI's launch date.
- **Security incidents.** I found no public, confirmed in-the-wild incident involving MCP Apps or A2UI. There are only vendor threat analyses.
- **Unread primaries.** The full MCP 2026-07-28 specification text was not opened, so its details rest on snippets. Microsoft's Graph/Fluid documentation for Copilot Pages storage was not verified.
- **Undocumented formats.** The persistence formats of Claude Docs, Copilot Pages, Gamma and NotebookLM outputs are not publicly documented as open formats, at least not in anything I found.

---

## 3. Cross-cutting comparison: data versus code, catalogue and versioning, fallback, theming, validation, security

### Takeaway
Across 25 years of formats there is a stable recipe:
- A closed, host-owned vocabulary.
- An explicit version (Adaptive Cards `version`, A2UI `protocolVersion` and catalogue IDs).
- Normative unknown-content rules (drop and warn, typed placeholder, or author-supplied fallback).
- Host-supplied theming (Host Config, native themes, CSS variables).
- Strong authoring tools (validators, builders, SDK validators).

Formats fail on security when "data" quietly admits code-like features (expressions, HTML labels, attribute tricks), and on adoption when the vocabulary lags what authors want, which drives demand for an escape hatch.

### Cited Findings

| Format | Data / code / mix | Catalogue definition and versioning | Unknown component or unsupported host | Theming | Validation and tooling | Security record |
|---|---|---|---|---|---|---|
| AMP pages | Mix: restricted HTML plus AMP components. Author JS only through `amp-script` in a Worker | Fixed `amp-*` set. Validated by caches ([Wikipedia](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)) | n/v | Author CSS (limits n/v) | AMP validator; caches "serve and validate" ([Wikipedia](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)) | Google-domain phishing abuse, 2023 ([Cofense](https://cofense.com/blog/google-amp-the-newest-of-evasive-phishing-tactic/) [snippet]) |
| AMP for Email | Mix | Spec dormant since 2021–23 ([Buttondown](https://buttondown.com/blog/whatever-happened-to-amp-email)) | HTML part of the same email ([Wikipedia](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)) | Author CSS | Validator plus sender registration ([Buttondown](https://buttondown.com/blog/whatever-happened-to-amp-email)) | DOM-clobbering XSS, 2019 ([PortSwigger](https://portswigger.net/daily-swig/google-fixes-xss-bug-in-gmails-dynamic-email-feature) [snippet]) |
| Apple News Format | Data (JSON) | Apple-defined components; format versions tied to OS releases ([Apple](https://developer.apple.com/documentation/applenewsformat)) | n/v | **Author** styles, conditional styles, dark mode ([Apple](https://developer.apple.com/documentation/applenewsformat)) | n/v | None found |
| Adaptive Cards | Data (JSON) | Public schema plus card `version`; hosts may add or remove element types ([Renderer spec](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer)) | Unknown types MUST be dropped, with warnings; a card above the supported version returns `fallbackText`; per-element `fallback` and `requires` ([Renderer spec](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer); [UAM](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)) | **Host Config** (fonts, colours, spacing; `allowCustomStyle`) ([HostConfig](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/host-config)) | Schema; host version matrix ([Copilot Studio](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/adaptive-cards-overview) [snippet]) | No card-specific CVE found; Outlook checks the `originator` |
| Slack Block Kit | Data (JSON) | Slack-defined blocks; limits per surface ([Block Kit](https://docs.slack.dev/block-kit/)) | Top-level `text` is the accessible/notification fallback ([Block Kit](https://docs.slack.dev/block-kit/)) | Slack-controlled (no colour fields on charts) ([Data viz](https://docs.slack.dev/reference/block-kit/blocks/data-visualization-block/)) | Block Kit Builder; runtime validation | None found |
| Discord V2 | Data | Opt-in per message with a flag ([Discord](https://docs.discord.com/developers/components/overview)) | Legacy model kept per message | Platform | n/v | n/v |
| Portable Text | Data | Custom `_type`s; spec still v0.0.1 ([GitHub](https://github.com/portabletext/portabletext)) | Left to each serialiser (n/v) | Left to the renderer | n/v | n/a |
| ProseMirror / Tiptap | Data | Schema built from the registered extensions | **Silently stripped** unless `enableContentCheck` is on ([Tiptap](https://tiptap.dev/docs/guides/invalid-schema) [snippet]) | App CSS | `contentError` event | n/a |
| Lexical | Data | Per-node `type` and `version` ([Lexical](https://lexical.dev/docs/concepts/serialization) [snippet]) | n/v | App | n/v | n/a |
| Notion API | Data | Notion-defined types; new types added over time ([Notion](https://developers.notion.com/reference/block)) | `"unsupported"` placeholder that keeps the informational `block_type`; cannot be created ([Notion](https://developers.notion.com/reference/block)) | Colour enums | n/a | n/a |
| Jupyter | Mix (MIME bundles including HTML/JS) | Open MIME types | Untrusted HTML sanitised, JS not run ([Jupyter](https://jupyter-server.readthedocs.io/en/latest/operators/security.html)) | n/a | Signatures, `jupyter trust` | Trust model exists because outputs are code |
| Markdoc | Data (Markdown plus tags) | Config defines tags and nodes ([Markdoc](https://markdoc.dev/docs/overview)) | n/v | Renderer | Structure supports validation ([Markdoc](https://markdoc.dev/docs/overview)) | No code by design |
| JSON Canvas | Data | 4 node types, v1.0 ([spec](https://jsoncanvas.org/spec/1.0/)) | Spec silent | Palette presets 1–6, mapped by the app ([spec](https://jsoncanvas.org/spec/1.0/)) | n/a | n/a |
| A2UI 1.0 | Data plus catalogue-defined functions | JSON Schema catalogues with `catalogId`; `protocolVersion`; per-surface negotiation ([spec](https://a2ui.org/specification/v1.0-a2ui/); [CopilotKit](https://www.copilotkit.ai/blog/a2ui-whats-new-in-google-generative-ui-spec)) | Placeholders for missing references; unknown extension keys ignored; no UI if no catalogue matches ([spec](https://a2ui.org/specification/v1.0-a2ui/); [CopilotKit](https://www.copilotkit.ai/blog/a2ui-whats-new-in-google-generative-ui-spec)) | **Theme removed from payloads**; native framework theme ([spec](https://a2ui.org/specification/v1.0-a2ui/)) | SDK parse, repair and validate; structured errors back to the agent ([v0.9 blog](https://developers.googleblog.com/a2ui-v0-9-generative-ui/)) | No incidents found; critics cite UI impersonation ([InfoQ](https://www.infoq.com/news/2026/07/google-a2ui-genui/)) |
| MCP Apps | **Code** (HTML/JS) in a sandbox | Predeclared `ui://` resources; extension versioning ([SEP](https://modelcontextprotocol.io/community/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp)) | Text `content` MUST still be returned ([spec](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx)) | Host CSS variables (spacing excluded) ([spec](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx)) | Host review and logging; CSP declarations | Threat model covers phishing and exfiltration; vendor analyses of XSS, clickjacking and mimicry ([Backslash](https://www.backslash.security/blog/new-mcp-spec-opens-new-attack-surfaces) [snippet]) |
| ChatKit widgets | Data | Fixed widget component set ([OpenAI](https://developers.openai.com/api/docs/guides/chatkit-widgets)) | n/v | **Author colours allowed** (`{dark, light}`) ([OpenAI](https://developers.openai.com/api/docs/guides/chatkit-widgets)) | Widget Builder; `.widget` templates with a data schema | n/v |
| json-render | Data | Zod catalogue plus registry ([GitHub](https://github.com/vercel-labs/json-render)) | n/v | Framework or design system (shadcn/Tailwind) | Zod schemas | "No arbitrary code execution" |
| Claude Artifacts | **Code** (HTML/CSS/JS) under CSP | n/a | n/a | Author styling (design tokens via CLAUDE.md) ([docs](https://code.claude.com/docs/en/artifacts)) | Publish-time UTF-8 and size checks | Public pages labelled "user-generated and unverified"; network blocked ([docs](https://code.claude.com/docs/en/artifacts)) |

### Inferences
- **The bare "unknown type" rule is no longer enough.** The mature formats specify what happens at three levels:
  1. A whole document is newer than the viewer: Adaptive Cards returns `fallbackText`, and an A2UI surface gets no UI.
  2. A single element is unknown: drop and warn (Adaptive Cards), show a placeholder (A2UI, Notion), or use an author-supplied alternative (`fallback`, Slack's `text`, the MCP `content` array).
  3. A *property* is unknown: Adaptive Cards retains unknown properties, and A2UI ignores unknown extension keys.

  Tavola's "readable placeholder" requirement covers only level 2.
- **The trend is toward host-only theming.** Ranked from most host-controlled to least: A2UI 1.0 (theme in the payload is *invalid*), Slack charts (no colour fields), MCP Apps (host CSS variables), Adaptive Cards (Host Config, though `allowCustomStyle` lets hosts permit some author styling), ChatKit (author colours), and Artifacts and Apple News (full author styling). Formats that rely on many third-party renderers sit at the host-controlled end.
- **Validation tooling is part of the format's success.** Block Kit Builder, Widget Builder, the AMP validator and A2UI's repairing validator are examples. In the agent era the important new feature is a *machine-readable* error with a path (A2UI uses JSON-Pointer `path` and `code`), so that the writing agent can fix the problem itself.

### Gaps
- The cells marked n/v could not be filled from primary sources in this pass. These include the unknown-content handling of Apple News and Portable Text serialisers and AMP's CSS limits.
- I did not compare quantitatively how often each format's fallback is actually triggered in practice.

---

## 4. Lessons: success versus failure, expressiveness versus safety, the escape-hatch problem, lock-in versus open specifications

### Takeaway
1. Declarative formats succeed when the renderer owner is also where authors' readers are, and they fail when adoption is bought with an incentive that can be withdrawn.
2. Every closed vocabulary produces pressure for an escape hatch. Successful formats channel it into host-installed extensions or constrained, sandboxed code (`amp-script`, Adaptive Cards custom elements, A2UI custom catalogues, MCP Apps) rather than raw code in the content.
3. Open governance and multiple independent renderers matter more than an open licence. AMP was open source yet seen as Google-controlled. A2UI and MCP Apps gained cross-vendor adoption through co-development.

### Cited Findings

#### Why platform-owned formats succeeded
- Adaptive Cards "adapt to the look-and-feel of the host". When hosts diverged, Microsoft unified the action model (`Action.Execute`) across Teams and Outlook. — [Universal Action Model](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)
- Version fragmentation remains a cost even inside one vendor: Teams 1.5, Copilot Studio 1.6, Outlook Actionable Messages 1.0–1.2. — [Copilot Studio docs](https://learn.microsoft.com/en-us/microsoft-copilot-studio/guidance/adaptive-cards-overview) [snippet]; [Agent design guide](https://learn.microsoft.com/en-au/agents/design-guidelines/adaptive-cards-for-agent-design) [snippet]
- Slack keeps extending a closed catalogue for agent-era needs (data table, data visualization, plan, task card) under tight limits, and steers coding agents to a `block-kit` skill. — [Slack: Blocks reference](https://docs.slack.dev/reference/block-kit/blocks); [Data visualization block](https://docs.slack.dev/reference/block-kit/blocks/data-visualization-block/)

#### Why incentive-driven or single-company formats failed
- **AMP.** Adoption was driven by Top Stories eligibility. Once the requirement was removed (rolled out June to August 2021), publishers cited lower ad revenue and left. — [Press Gazette](https://pressgazette.co.uk/news/google-amp-publishers-top-stories/) [snippet]; [Google Search Central](https://developers.google.com/search/blog/2021/04/more-details-page-experience) [snippet]
- **AMP for Email.** Per-provider sender registration, dual AMP and HTML authoring, and a handful of clients killed it. — [Buttondown](https://buttondown.com/blog/whatever-happened-to-amp-email)
- **Instant Articles.** Publishers objected to the monetisation terms and the loss of control and data. Meta then de-prioritised news and ended the product in April 2023. — [Wikipedia](https://en.wikipedia.org/wiki/Facebook_Instant_Articles); [Press Gazette](https://pressgazette.co.uk/facebook-instant-articles-publishers/) [snippet]
- **Tome.** Shutting down the presentation product deleted user content. — [Sacra](https://sacra.com/c/tome) [snippet]

#### Expressiveness versus safety
- Jupyter's trust model admits that "security is always at odds with convenience". Shared notebooks open untrusted, and HTML/JS from others is sanitised or not run. — [Jupyter Server: Security](https://jupyter-server.readthedocs.io/en/latest/operators/security.html)
- Google introduced A2UI by contrasting declarative catalogues with HTML/JS in iframes, which it called heavy and often visually disjointed. — [Introducing A2UI](https://developers.googleblog.com/introducing-a2ui-an-open-project-for-agent-driven-interfaces/) Critics replied that catalogues are too restrictive and make all UIs look alike. — [InfoQ, Jul 2026](https://www.infoq.com/news/2026/07/google-a2ui-genui/)
- MCP Apps chose HTML for its MVP because it is "universally supported" and has the "simplest security model (standard iframe sandbox)". — [SEP-1865](https://modelcontextprotocol.io/community/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp) The launch post nonetheless concedes that "running UI from MCP servers means running code you didn't write within your MCP host". — [MCP blog](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/)
- Expression languages and markup inside "data" leak: Vega's expression CVEs (2020–2025) and Mermaid's `classDef` and `htmlLabels` injection (2021–2026). — [NVD CVE-2023-26486](https://nvd.nist.gov/vuln/detail/CVE-2023-26486) [snippet]; [OSV GHSA-ghcm-xqfw-q4vr](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr) [snippet]
- A2UI keeps computation declarative: functions are defined by the catalogue, restricted by `allowedCallers`, and side-effecting ones are gated by `requiresUserActivation`, plus a ReDoS guard on `regex`. — [A2UI v1.0 spec](https://a2ui.org/specification/v1.0-a2ui/); [InfoQ, Dec 2026](https://infoq.com/news/2026/12/google-a2ui-1/)

#### The escape-hatch problem
- **AMP** added `amp-script` (Worker-based, size-limited, with gesture-gated DOM changes and an optional cross-origin sandbox) rather than allowing arbitrary JS. — [amp.dev: amp-script](https://amp.dev/documentation/components/amp-script)
- **Adaptive Cards** puts extensibility with the *host*: hosts can register custom element types (for example `Rating`). — [Renderer spec](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer)
- **A2UI** allows custom catalogues and "register a pre-built widget as a catalog component or a server-side macro". — [a2ui.org](https://a2ui.org/) Its unpublished `@a2ui/sandbox` package suggests a sandboxed escape hatch is planned. — [GitHub: A2UI](https://github.com/google/A2UI)
- **MCP Apps** is itself the escape hatch for when declarative tool output is not enough. A further capability, `externalIframes`, may cover external URLs. — [SEP-1865](https://modelcontextprotocol.io/community/seps/1865-mcp-apps-interactive-user-interfaces-for-mcp)
- **ChatGPT apps** let developers "use their own code to define the app's interface". — [OpenAI](https://openai.com/index/introducing-apps-in-chatgpt/)
- **Claude artifacts** are full HTML/JS pages under a CSP. — [Claude Code docs](https://code.claude.com/docs/en/artifacts)

#### Lock-in versus open specifications
- **AMP** was open source and later moved to the OpenJS Foundation (2019), yet it was still criticised as a lock-in tool, and its pages were served from Google's domain. — [Wikipedia: AMP](https://en.wikipedia.org/wiki/Accelerated_Mobile_Pages)
- **MCP Apps** was co-developed by MCP maintainers, OpenAI and MCP-UI, and shipped in several competing hosts (Claude, ChatGPT, VS Code, Goose, Postman and others). — [MCP blog](https://blog.modelcontextprotocol.io/posts/2026-01-26-mcp-apps/); [ext-apps](https://github.com/modelcontextprotocol/ext-apps)
- **A2UI** is Apache-2.0, has renderers from Google and others (ByteDance Lynx, community Svelte and Vue), and has adopters outside Google (Atlassian, Alation, Bloomberg). — [A2UI 1.0 blog](https://developers.googleblog.com/a2ui-10-build-delightful-fast-reliable-agentic-experiences/); [a2ui.org](https://a2ui.org/)
- **Portable Text**, an open specification led by one vendor, is still a v0.0.1 working draft. — [GitHub: portabletext](https://github.com/portabletext/portabletext)

### Inferences
- **What predicts survival.** The decisive variable is whether authors get value from the format with no external inducement. A reader-side guarantee ("safe to open") together with a writer-side benefit ("agents produce it reliably, it looks good") is a self-sustaining reason. A ranking benefit (AMP) or distribution in someone else's feed (Instant Articles) is not.
- **The escape hatch will be demanded and must be designed up front.** Precedent suggests the safe answer has three parts:
  - Extensions live with the viewer or host, never in the file (Adaptive Cards custom elements, A2UI catalogues).
  - Any code runs in a capability-limited sandbox with declared permissions (MCP Apps `csp` and `permissions`, `amp-script` sandboxed mode).
  - Documents that rely on an extension still degrade to readable content.
- **Safety claims must be scoped honestly.** "No code runs" was true of AMP's validated pages, yet google.com AMP URLs became a phishing vector, and HTML artifacts carry "unverified" labels. Being safe from code execution and network exfiltration is not the same as being safe from deception.

### Gaps
- I found no quantitative, side-by-side comparison of adoption across declarative formats (for example, the number of Adaptive Card-based apps against Block Kit apps).
- I found no first-party retrospectives from the AMP team or from Meta on design-level lessons, as opposed to business reasons.

---

## 5. Market landscape (December 2026): agent-written, safely shareable, visual documents and remaining gaps

### Takeaway
In December 2026, agent-written visual output is abundant, but it is either hosted inside one vendor's platform, or delivered as executable HTML/JS that the vendor contains with a CSP or sandbox, or both. The safe-by-vocabulary protocols (A2UI, Slack blocks, ChatKit) render transient UI inside apps rather than durable documents. New "agent-native" Markdown supersets (ObjectGraph, OKF) target retrieval structure, not safe rich rendering. No open, file-based, Markdown-compatible format combines a trusted component catalogue, doc and deck views, and safe sharing outside a platform.

### Cited Findings

| Tool / format | What the agent produces | Where it lives / how it is shared | Safety model | Source |
|---|---|---|---|---|
| Claude Artifacts | Single HTML (or `.md`) page with charts and interactivity | Hosted on claude.ai; private, org or public link | Strict CSP, sandboxed origin, viewer-scoped connectors, "user-generated and unverified" label | [Claude Code docs](https://code.claude.com/docs/en/artifacts) |
| Claude Docs | Rich-text docs with tabs, charts and diagrams; can become Claude Slides | Claude account; exports to Word, PDF, MD, HTML, Google Docs | Platform permissions; format openness not stated | [Claude Help](https://support.claude.com/en/articles/16923645-get-started-with-claude-docs) |
| ChatGPT Canvas / apps | Code and text; HTML/React preview; MCP Apps UIs | ChatGPT | Iframe sandbox; approvals for actions | [OpenAI canvas](https://openai.com/index/introducing-canvas/) [snippet]; [OpenAI Help](https://help.openai.com/en/articles/11487775-apps-in-chatgpt) |
| Gemini dynamic view | HTML/CSS/JS per response | Gemini app, AI Mode | Experiment; containment | [Google Research](https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/) [snippet] |
| Copilot Pages | Loop page from chat | Microsoft 365 / Loop | Tenant-bound; embeds need Loop access | [Microsoft Support](https://support.microsoft.com/en-us/Microsoft-365-Copilot/how-microsoft-365-copilot-pages-works) [snippet] |
| NotebookLM | Slide decks, infographics, reports | Google; PPTX/PDF export for decks (Mar 2026) | Platform | [Workspace Updates](https://workspaceupdates.googleblog.com/2026/03/new-ways-to-customize-and-interact-with-your-content-in-NotebookLM.html) [snippet] |
| Gamma | Card-based decks and docs | Gamma web; PPTX/PDF export | Platform | [AI Magazine](https://aimagazine.com/news/gamma-ai-presentations-for-100m-users-us-100m-arr-and-prof) [snippet] |
| Slack blocks | Messages with charts and tables (data visualization, data table) | Slack | Closed catalogue | [Slack](https://docs.slack.dev/reference/block-kit/blocks) |
| A2UI / json-render / ChatKit | Transient UI surfaces | Inside a host app | Trusted catalogue | [A2UI](https://a2ui.org/); [json-render](https://github.com/vercel-labs/json-render); [ChatKit](https://developers.openai.com/api/docs/guides/chatkit-widgets) |
| Quarto / Markdoc / GitHub Markdown | Human-written Markdown with blocks and tags; slides from headings | Files in git | Build-time or host rendering | [Quarto](https://quarto.org/docs/presentations/); [Markdoc](https://markdoc.dev/docs/overview); [GitHub Docs](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams) [snippet] |
| ObjectGraph (.og), OKF | Markdown supersets for agent retrieval | Files | Not about rendering safety | [arXiv](https://arxiv.org/abs/2604.27820); [DEV](https://dev.to/suhas_mallesh/open-knowledge-format-okf-the-markdown-standard-your-ai-agents-have-been-waiting-for-3mfb) [snippet] |

- **Vendors' own warnings.** Anthropic's own guidance for shared artifacts is "Treat someone else's artifact the way you'd treat a file from an unknown sender." — [Claude Help](https://support.claude.com/en/articles/9547008-publishing-and-sharing-artifacts)
- **Export fidelity.** Gamma's PPTX export is described as its weakest point, and animations do not carry over to exports. — [Fast.io review](https://fast.io/resources/gamma-ai-review-2026/) [snippet]
- **Platform risk.** Tome's shutdown deleted remaining user content. — [Sacra](https://sacra.com/c/tome) [snippet]

### Inferences
- **The gaps Tavola can claim:**
  1. **Open and file-based.** Content that outlives any vendor, unlike Tome, and is not tied to a tenant, unlike Copilot Pages.
  2. **Safe to open outside any host.** Today's safety comes from a vendor's CSP origin (Artifacts) or from being inside an app (A2UI, Slack). Tavola's claim would be portable.
  3. **Markdown-compatible.** Agents already write Markdown well. Anthropic now accepts `.md` as an artifact source, which suggests demand for "Markdown that looks good".
  4. **One source for doc and deck.** Quarto proves the mechanics, but it is a build tool, not a safe interchange format.
  5. **Retrieval-ready.** ObjectGraph's results show agent-retrieval benefits from structured Markdown.
- **Competitive risk to monitor.** A large vendor could define a *document profile* on top of A2UI (a JSON Schema catalogue plus a persistence format), or on top of MCP Apps. A2UI already has stable versioning, cross-company renderers and a "basic" catalogue. Tavola's differentiators against such a profile would be plain-text-first Markdown, diffability, doc and deck views, and retrieval features.

### Gaps
- I found no market-size data for "agent-written documents" as a category, and no usage share split between artifacts, Docs, Pages and Gamma.
- I did not verify whether any vendor has published an open persistence format for its AI documents. None was found in this pass.
- Perplexity Pages, Genspark, Manus slides, Coda AI, Gemini Canvas and Notion AI were not researched in this pass.

---

## 6. Implications for Tavola

### Takeaway
Tavola's first principle is well supported by precedent and by the direction of agent-era protocols in 2026. A2UI 1.0, Slack's chart block, Adaptive Cards and json-render all treat "richness from a trusted catalogue, never code in the payload" as the safe default.

The evidence points to six areas the architecture phase must specify precisely:
1. Multi-level fallback and lossless round-tripping of unknown blocks.
2. Host-controlled semantic theming.
3. No general-purpose expression language.
4. Machine-readable validation for agents.
5. A sandboxed, viewer-installed extension model with declared capabilities.
6. Honest scoping of the safety claim (code and network versus deception).

Final design decisions are left to the architecture phase.

### Cited Findings
*Evidence anchors, all detailed and cited in sections 1–5:*
- Trusted-catalogue protocols reached stable or production status in 2026: A2UI 1.0 (11 Nov 2026) — [Google](https://developers.googleblog.com/a2ui-10-build-delightful-fast-reliable-agentic-experiences/); Slack's data visualization block — [Slack](https://docs.slack.dev/reference/block-kit/blocks/data-visualization-block/).
- Normative fallback rules exist to borrow from:
  - Adaptive Cards: drop and warn, `fallbackText`, `fallback` and `requires`. — [Renderer spec](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/implement-a-renderer); [UAM](https://learn.microsoft.com/en-us/adaptive-cards/authoring-cards/universal-action-model)
  - A2UI: placeholders and ignored extension keys. — [A2UI spec](https://a2ui.org/specification/v1.0-a2ui/)
  - Notion: the `unsupported` placeholder. — [Notion](https://developers.notion.com/reference/block)
  - MCP Apps: text content is mandatory. — [MCP Apps spec](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx)
- Silent stripping of unknown content happens in editors in practice. — [Tiptap](https://tiptap.dev/docs/guides/invalid-schema) [snippet]
- Host-controlled theming: A2UI 1.0 makes `theme` in payloads invalid; Adaptive Cards uses Host Config; MCP Apps uses host CSS variables. — [A2UI spec](https://a2ui.org/specification/v1.0-a2ui/); [HostConfig](https://learn.microsoft.com/en-us/adaptive-cards/rendering-cards/host-config); [MCP Apps spec](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx)
- Expression and markup vectors in chart and diagram renderers: Vega and Mermaid CVEs. — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2023-26486) [snippet]; [OSV](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr) [snippet]
- Trusted-domain phishing and "unverified" labelling on hosted AI pages. — [Cofense](https://cofense.com/blog/google-amp-the-newest-of-evasive-phishing-tactic/) [snippet]; [Claude Code docs](https://code.claude.com/docs/en/artifacts)
- Agent-facing validation: A2UI's repair and validate SDK and its structured errors with JSON-Pointer paths. — [A2UI v0.9](https://developers.googleblog.com/a2ui-v0-9-generative-ui/); [A2UI spec](https://a2ui.org/specification/v1.0-a2ui/)
- Sandboxed-extension precedents: the MCP Apps sandbox proxy, CSP and permissions; `amp-script` sandboxed mode; Mermaid `securityLevel: "sandbox"`. — [MCP Apps spec](https://raw.githubusercontent.com/modelcontextprotocol/ext-apps/main/specification/2026-01-26/apps.mdx); [amp-script](https://amp.dev/documentation/components/amp-script); [OSV](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr) [snippet]

### Inferences
*Implications and options to weigh in the architecture phase. These are not decisions.*

1. **Positioning.** Present Tavola as "the trusted-catalogue model of A2UI, Adaptive Cards and Block Kit, applied to durable, Markdown-compatible *documents*". Agent-era protocols are session and UI protocols, and hosted artifacts are vendor-bound HTML. A short contrast table (Markdown vs HTML vs Office vs A2UI/MCP Apps vs Tavola) would make the gap clear.
2. **Interoperability rather than competition with the UI protocols.** Options worth evaluating:
   - Expressing the Tavola catalogue as JSON Schema, which aligns with A2UI catalogues and enables code generation and validation.
   - Shipping a Tavola viewer as an MCP App, the way A2UI renderers already run inside MCP Apps, so that Tavola documents render inside Claude and ChatGPT.
   - Mapping Tavola charts to Slack's data visualization schema for export.
3. **Fallback, specified at three levels** (document, block, property), following Adaptive Cards and A2UI:
   - **Document:** a version newer than the viewer understands degrades to plain Markdown rendering, never to a blank page.
   - **Block:** a readable placeholder that names the block type (Notion-style) and shows the block's plain-text source or an author or agent-supplied summary (Slack `text` or MCP `content` style). Markdown-native blocks, like GitHub's ```` ```mermaid ```` fences, degrade naturally to readable text in any Markdown viewer.
   - **Property:** keep unknown properties (Adaptive Cards) and ignore unknown extension keys (A2UI).
   - Tools must also **never silently drop** unknown blocks when round-tripping (the ProseMirror/Tiptap lesson), and the validator should warn, as Adaptive Cards requires.
4. **Theming.** Use semantic roles only, not author CSS. Examples include colour roles (accent, good, warning, attention), palette indices (as in JSON Canvas presets 1–6) and density or emphasis levels, all resolved by a viewer- or organisation-supplied theme (Host Config pattern; A2UI 1.0 bans `theme` in payloads; Slack charts have no colours). This serves "Consistent look" and removes a whole class of CSS injection risk (compare Mermaid's CSS-scoping CVE).
5. **No general expression language.** If computed values or conditional display are needed, consider a small, typed, catalogue-defined function set with resource limits (A2UI's function allowlist and regex guard). Do not adopt something like Vega's expression evaluator. If Vega-Lite or Mermaid are used internally for charts and diagrams, run them in interpreter or sandbox modes (Vega's `expressionInterpreter`, Mermaid's `securityLevel: "sandbox"`) and treat the spec text as untrusted input.
6. **Validation built for agents.** Agents need machine-readable errors as well as plain-language feedback: a stable `code`, a path into the document (a JSON-Pointer equivalent such as heading, block id and field), and a fix hint. That lets a writing agent self-correct, as A2UI's SDK does by repairing partial or invalid model output. Publishing the catalogue with descriptions and examples (json-render descriptions, A2UI `instructions`, Slack's `block-kit` skill) supports "Predictable for agents".
7. **An extension model that keeps "safe by construction" intact.** Precedent suggests:
   - Extensions are installed in the viewer (a trusted catalogue), never carried in or fetched by the document. A2UI requires that renderers "MUST NOT fetch" external catalogue targets over the network.
   - Extensions run in an isolated origin or iframe or a Worker, with deny-by-default network and declared capabilities (MCP Apps `csp` and `permissions`, `amp-script` sandboxed mode).
   - They receive only the block's own data, never the reader's other data.
   - They degrade gracefully when absent.
   - A Jupyter-style trust model is the cautionary alternative: it shows the usability cost of per-document trust prompts ("security is always at odds with convenience").
8. **Scope the safety claim.** "Nothing in the file can run, and nothing reaches the network" is defensible. "Opening an unknown file carries no more risk than opening a text file" also needs:
   - Link handling, such as showing real destinations and treating link actions as user-activated (compare A2UI's `requiresUserActivation` for `openUrl`).
   - No remote images or resources by default (compare the artifact CSP, and AMP-cache phishing as a trusted-domain lesson).
   - Provenance, which matters for the open question on signing (compare Outlook's `originator` check on Adaptive Cards).
   - Viewer hardening against DOM-clobbering-style tricks (the AMP4Email lesson). For example, avoid putting author-supplied `id` or `class` values straight into the DOM.
9. **Avoid the AMP and Instant Articles failure modes.** Tavola's adoption should not depend on any single host's incentive:
   - An open specification with neutral governance.
   - At least two independent viewer implementations, plus a conformance suite.
   - No sender or author registration (the AMP for Email lesson).
   - A guarantee that a Tavola file is useful as Markdown, so content is never stranded (the Tome and Instant Articles lesson).
   - Watch for host version fragmentation (the Adaptive Cards matrix). Explicit `version` and capability or profile declarations, as in A2UI negotiation, can contain it.
10. **Charts in v1.** Slack's data visualization block is an existence proof of a minimal, colourless, strictly validated chart schema (4 chart types, hard limits, labels that must match categories). It is a useful lower bound. Tavola's "sorting and hover detail" goes beyond it, but the validation discipline transfers.
11. **Doc and deck from one source.** Quarto's heading-based slide splitting (`##` and `---`) is established prior art that Markdown authors and agents already know.
12. **The escape-hatch request will come.** Plan a documented answer before v1: "write an extension" (sandboxed and viewer-installed) rather than "embed HTML". Every precedent that later admitted raw HTML or JS (artifacts, MCP Apps, `amp-script`) needed containment machinery, and the vendors still attach warnings to the result.

### Gaps
- I found no evidence on how often readers or organisations will install third-party extensions, or how extension catalogues are governed at scale (A2UI's catalogue registries are not documented here). This is a design risk to research separately.
- I found no published conformance-test suites for A2UI or MCP Apps to model Tavola's on. They may exist in the repositories but were not verified.
- How A2UI renderers handle unknown *component types* in v1.0 is unconfirmed. If Tavola wants to align with A2UI catalogues, this needs checking directly in the spec or reference renderers.
