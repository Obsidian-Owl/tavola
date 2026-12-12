# Security of rich document formats: threats, safe rendering, extension sandboxing, consent, provenance and prompt injection

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../../architecture/README.md). See [the archive index](../../README.md).


Research notes for Tavola. State of the art as of 10 December 2026. Dates and browser-support statements are given as precisely as the sources allow; where sources conflict, both are cited.

## 1. Threat landscape: what real attacks are delivered through documents?

### Takeaway
Nearly every rich format has been weaponised through features that work as designed: scripting (HTML, SVG, PDF JavaScript), automatic fetching of remote resources (Office templates, images, fonts), launch and URI-handler actions, and complex parsers (fonts, images, regex-heavy Markdown and diagram parsers). Attackers have moved towards formats that look like plain markup (HTML, SVG) because gateways treat them as benign. The pattern is that any ability to execute code, fetch a URL or navigate gets abused in the end. Removing capabilities removes whole classes of attack. Parser and decoder bugs remain whatever the format allows.

### Cited Findings

**HTML attachments and HTML smuggling**
- Microsoft (11 Nov 2021) describes HTML smuggling as "a highly evasive malware delivery technique that leverages legitimate HTML5 and JavaScript features". An encoded payload inside an HTML attachment or page is assembled locally by the browser, so the malware never crosses the perimeter as a file. NOBELIUM used it in a May 2021 spear-phishing campaign, and it was later used to deliver Trickbot, Mekotio and AsyncRAT/NJRAT. — [Microsoft Security Blog](https://www.microsoft.com/en-us/security/blog/2021/11/11/html-smuggling-surges-highly-evasive-loader-technique/)
- Hoxhunt's 2026 phishing trends data puts malicious SVGs as the third most common malicious email attachment type, behind only PDF and HTML. That ranking confirms HTML and PDF remain the top two. — [Hoxhunt SVG mini-report 2026](https://hoxhunt.com/blog/svg-phishing-email-attachments-mini-report)

**SVG with script or `<foreignObject>`**
- SVG phishing grew sharply in 2025:
  - Kaspersky/Securelist counted 2,825 such emails in Q1 alone, with volume still rising in April. — [Securelist](https://securelist.com/svg-phishing/116256/)
  - Hoxhunt reports roughly a fiftyfold increase in 2025 over 2024, and SVGs at 4.9% of phishing lures in H1 2025. — [Hoxhunt](https://hoxhunt.com/blog/svg-phishing-email-attachments-mini-report)
  - KnowBe4 found SVGs in 6.6% of malicious attachments between January and early March 2025. — [KnowBe4](https://blog.knowbe4.com/245-increase-in-svg-files-used-to-obfuscate-phishing-payloads)
  - The vendors' methodologies differ, so the percentages are not directly comparable.
- Techniques: SVGs embed JavaScript that automatically redirects to credential-harvesting sites when the file is viewed ([Cloudflare Cloudforce One](https://www.cloudflare.com/cloudforce-one/research/svgs-the-hackers-canvas)). Payloads hide in data:/Base64 blobs, styles, unusual attributes, or nested elements such as `<foreignObject>` with `onload` handlers ([Hoxhunt](https://hoxhunt.com/blog/svg-phishing-email-attachments-mini-report)).

**PDF: JavaScript, Launch actions and renderer bugs**
- In March 2010 Didier Stevens showed a PDF that runs an embedded executable through a `/Launch` action on open, without exploiting any bug and without JavaScript ("I don't use JavaScript in my PoC PDF"). Adobe Reader showed a warning whose text he could partly control. Foxit Reader executed the action with no warning. — [Didier Stevens](https://blog.didierstevens.com/2010/03/29/escape-from-pdf)
- Adobe pointed out that the Launch action is defined in ISO 32000-1:2008 §12.6.4.5. Within weeks the Zeus botnet used `/Launch`, which was "strictly speaking, not a security vulnerability but actually a by-design function". — [Computerworld](https://www.computerworld.com/article/2756874/zeus-botnet-exploits-unpatched-pdf-flaw.html)
- **CVE-2024-4367 (PDF.js):** a missing type check in font handling let a malicious PDF run arbitrary JavaScript in the PDF.js context.
  - Affected: Firefox < 126, Firefox ESR < 115.11, Thunderbird < 115.11, and PDF.js < 4.2.67. — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-4367)
  - Codean Labs traced it to Type 1 font `FontMatrix` values from the PDF being used in generated JavaScript. — [Codean Labs write-up (mirror)](https://gwern.net/doc/www/codeanlabs.com/c74c249034db02586025db4218dbbb79da073837.html); [Mozilla bug 1893645](https://bugzilla.mozilla.org/show_bug.cgi?id=1893645)
  - Severity scores vary by source, from 6.4 to 8.8.

**Office: macros, Follina and remote template injection**
- **Follina, CVE-2022-30190:** Microsoft issued the CVE on 30 May 2022 and shipped Windows fixes on 14 June 2022. The attack "uses the Word remote template feature to retrieve an HTML file from a remote webserver", then uses the `ms-msdt` URI scheme to load code and run PowerShell. The interim workaround was to disable the MSDT URL protocol. — [MSRC](https://msrc.microsoft.com/blog/2022/05/guidance-for-cve-2022-30190-microsoft-support-diagnostic-tool-vulnerability)
  - Rapid7 notes it is not strictly a "remote code execution" bug despite the label. — [Rapid7](https://www.rapid7.com/blog/post/2022/05/31/cve-2022-30190-follina-microsoft-support-diagnostic-tool-vulnerability/)
- **MITRE ATT&CK T1221 (Template Injection):** OOXML documents reference templates that are fetched on load. Documents "may evade static detections since no typical indicators (VBA macro, script, etc.) are present until after the malicious payload is fetched".
  - APT28 and Lazarus (Operation Dream Job) are listed users.
  - The technique can also inject SMB/HTTPS URLs to force authentication attempts, which disabling macros does not stop.
  - — [MITRE ATT&CK T1221](https://attack.mitre.org/techniques/T1221/)
- **Internet macros blocked by default:** Microsoft announced on 7 Feb 2022 that VBA macros in files carrying Mark of the Web are blocked by default in Access, Excel, PowerPoint, Visio and Word. It temporarily rolled the change back on 8 July 2022. — [Microsoft Tech Community](https://techcommunity.microsoft.com/blog/microsoft_365blog/helping-users-stay-safe-blocking-internet-macros-by-default-in-office/3071805)
  - Current admin documentation is titled "Macros from the internet are blocked by default in Office". It notes that the default does not apply to Office on Mac, iOS, Android or the web, and recommends the "Block macros from running in Office files from the Internet" policy. — [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-365-apps/security/internet-macros-blocked)

**Tracking pixels and remote content**
- **Apple Mail Privacy Protection:** remote content is downloaded privately in the background "regardless of whether you open an email or not", through a two-hop relay. The second hop provides "a generalized identity" (a region-level IP), not the user's IP. As a result, messages register an "open" whether or not they were read. — [Apple MPP privacy page](https://www.apple.com/legal/privacy/data/en/mail-privacy-protection/)
  - Users who turn MPP off can separately hide their IP and block all remote content. — [Apple Support](https://support.apple.com/en-za/guide/mail/mlhl03be2866/16.0/mac/26)
- **Gmail image proxy (2013):** Gmail began showing images by default through an anonymising proxy that rewrote image URLs to googleusercontent.com. Each image was fetched once and cached, so senders could see the first open but not later ones. — [Filippo Valsorda](https://words.filippo.io/how-the-new-gmail-image-proxy-works-and-what-this-means-for-you/); [Word to the Wise](https://www.wordtothewise.com/2013/12/gmail-deploys-image-proxy-servers)
  - Google describes the proxy as protecting users "against image-based security vulnerabilities", and admins can allowlist URLs that bypass it. — [Google Workspace Admin Help](https://support.google.com/a/answer/3299041)

**CSS-based exfiltration and dangling markup**
- **Blind CSS exfiltration (PortSwigger, Gareth Heyes):** this works where an attacker can inject HTML and styles but not JavaScript, for example because of CSP or a sanitiser such as DOMPurify. Attribute selectors combined with background images, CSS variables and the `:has` selector can exfiltrate form and anchor data without knowing the page's structure. — [PortSwigger Research](https://portswigger.net/research/blind-css-exfiltration)
  - Chained `@import` statements extract larger amounts of data. The recommended defence is nonce-based `style-src`. — [PortSwigger slides](https://portswigger.net/kb/papers/blind-css-exfiltration-exfiltrate-unknown-web-pages-slides.pdf)
  - Inline `style` attributes alone can leak data through chained CSS conditionals. At the time of writing this worked only in Chromium. — [PortSwigger: Inline Style Exfiltration](https://portswigger.net/research/inline-style-exfiltration)
- **Dangling markup:** an unclosed attribute swallows page content into a URL that is sent to the attacker. — [PortSwigger Web Security Academy](https://portswigger.net/web-security/cross-site-scripting/dangling-markup)
  - Chromium blocks fetches of URLs that contain both a raw newline and `<`. This is non-standard: the Fetch PR was never merged. — [blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/KaA_YNOlTPk)
  - A 2023 Chrome change closed a bypass through navigable target names. — [blink-dev intent](https://groups.google.com/a/chromium.org/g/blink-dev/c/UKk_LnqinxA)
  - Firefox "never implemented Chrome's non-standard heuristic". — [Mozilla bug 1848514](https://bugzilla.mozilla.org/show_bug.cgi?id=1848514)

**Link spoofing, homographs, clickjacking**
- Chrome decides per domain label whether to show Unicode or punycode. Punycode display "is only intended to defeat homoglyph attacks". One check compares the hostname's confusable "skeleton" against top domains. — [Chromium IDN policy](https://chromium.googlesource.com/chromium/src/+/main/docs/idn.md)
  - Bypasses have occurred, for example CVE-2020-6401. — [Aleph Security](https://alephsecurity.com/2020/07/23/revised-homograph-attacks2/)
  - Firefox fixed a U+30FC (Japanese prolonged sound mark) spoof by adopting Chromium's checker rules. The reporter noted that you cannot simply blacklist the character, because "it's perfectly valid in Japanese words". — [Mozilla bug 1645958](https://bugzilla.mozilla.org/show_bug.cgi?id=1645958)
- **Clickjacking** depends on the target being embedded in an attacker's iframe. CSP `frame-ancestors` supersedes `X-Frame-Options`. — [MDN Glossary](https://developer.mozilla.org/en-US/docs/Glossary/Clickjacking)
  - An XFO `<meta>` tag does not work; the header must be sent as an HTTP response header. — [OWASP Clickjacking Defense Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Clickjacking_Defense_Cheat_Sheet.html)

**XSS in Markdown renderers, diagram libraries and editors**
- **Mermaid** has had repeated XSS in its default configuration:
  - **CVE-2025-54881:** sequence-diagram labels were passed to `innerHTML` during size calculation. Fixed in 10.9.4 and 11.10.0; CVSS 5.4. — [GitLab Advisory DB](https://advisories.gitlab.com/pkg/npm/mermaid/CVE-2025-54881/)
  - **CVE-2025-54880:** architecture-diagram icon text was passed to d3 `html()`. Fixed in 11.10.0. — [GitLab Advisory DB](https://advisories.gitlab.com/pkg/npm/mermaid/CVE-2025-54880/)
  - **CVE-2026-41149 / GHSA-ghcm-xqfw-q4vr:** a state-diagram `classDef` DOM injection "that escapes the SVG" under the default configuration, even though `<script>` tags are removed. Fixed in 11.15.0 and 10.9.6. The workaround is `securityLevel: "sandbox"`, which renders the diagram in a sandboxed iframe. — [OSV](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr)
- **Joplin** (Electron):
  - **CVE-2024-49362:** clicking a link in an untrusted note could run untrusted HTML in an Electron window "which has full access to Node.js APIs, enabling arbitrary shell command execution". — [OSV](https://osv.dev/vulnerability/CVE-2024-49362)
  - **CVE-2025-25187:** an XSS in note titles; Joplin's Electron shell "does not define a Content-Security-Policy that restricts inline script execution". — [SentinelOne DB](https://www.sentinelone.com/vulnerability-database/cve-2025-25187/)
  - **CVE-2018-1000534:** arbitrary HTML in note content combined with Electron's `nodeIntegration` could escalate XSS to code execution. — [Miggo DB](https://www.miggo.io/vulnerability-database/cve/CVE-2018-1000534)
  - An independent write-up describes a further Joplin XSS-to-RCE chain. — [Jarlob](https://jarlob.github.io/en/blog/joplin-electron-rce)
- **Obsidian:**
  - CodeAnt (2026) reports two rendering paths that "turned attacker-controlled Markdown into JavaScript inside Obsidian's Node-enabled Electron renderer". One is a MathJax 3.2.2 URL-scheme check bypassed with embedded TAB bytes; the other is a Slides iframe. Reported as fixed before 1.14.0. — [CodeAnt](https://codeant.ai/security-research/from-markdown-to-a-shell-obsidian-desktop-rce) (CVE identifiers not verified on NVD)
  - Separately, CVE-2023-2110 (fixed in 1.2.8) let a crafted page access local files and exfiltrate them. — [Rapid7](https://www.rapid7.com/db/vulnerabilities/cve-2023-2110/)
- **VS Code webviews:**
  - **GHSA-fj7x-w8c2-xx4c:** an attacker able to run script inside a webview could bypass the `localResourceRoots` check and read arbitrary files. Fixed in 1.71.1. — [VS Code advisory](https://www.github.com/microsoft/vscode/security/advisories/GHSA-fj7x-w8c2-xx4c)
  - Trail of Bits escalated HTML injection in a misconfigured extension webview, using `srcdoc` iframes and "DNS-based leaks to get around restrictive CSPs". — [Trail of Bits](https://blog.trailofbits.com/2023/02/21/vscode-extension-escape-vulnerability/)

**Resource exhaustion (ReDoS, zip bombs, entity expansion, huge diagrams)**
- **marked CVE-2022-21681:** the `inline.reflinkSearch` regex could cause catastrophic backtracking (CVSS 7.5). Fixed in 4.0.10. The suggested workaround is to run the parser "in a worker thread with a time limit". — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2022-21681); [Snyk](https://security.snyk.io/vuln/SNYK-JS-MARKED-2342073)
- **Zip bombs:** Fifield's non-recursive zip bomb (USENIX WOOT 2019, Best Paper) overlaps files so that many entries reference one compressed "kernel". The ratio grows quadratically and beats DEFLATE's 1032:1 limit; a 46 MB file expands to about 4.5 PB. ClamAV was vulnerable. Detection is "just look for overlapping files". — [USENIX WOOT 2019](https://www.usenix.org/conference/woot19/presentation/fifield)
- **Billion laughs and quadratic blowup:** XML entity expansion can reach several gigabytes. Expat 2.4.1 and later is not vulnerable, and Python recommends `defusedxml` for untrusted XML. — [Python docs](https://docs.python.org/pa/3.11/library/xml.html); [defusedxml](https://github.com/tiran/defusedxml)
- **Diagram size limits:** Mermaid ships `maxTextSize` (default 50,000) and `maxEdges` (default 500). A `secure` list of keys, including `securityLevel`, `maxTextSize` and `maxEdges`, cannot be overridden by diagram directives. — [Mermaid config schema](https://mermaid.js.org/config/schema-docs/config.html)

**Malicious images and fonts**
- **libwebp CVE-2023-4863:** a heap buffer overflow affecting libwebp 0.5.0 up to (not including) 1.3.2. — [Red Hat](https://access.redhat.com/security/cve/CVE-2023-4863)
  - It is listed in CISA's Known Exploited Vulnerabilities catalogue and is widely believed to be linked to the zero-click BLASTPASS iOS chain (CVE-2023-41064). The link is speculative. — [Wiz](https://www.wiz.io/blog/cve-2023-4863-and-cve-2023-5217-exploited-in-the-wild)
- **FreeType CVE-2025-27363:** an out-of-bounds write when parsing TrueType GX and variable-font subglyph structures. Affects FreeType 2.13.0 and below; CVSS 8.1. Meta warned in March 2025 that it may have been exploited. — [SecurityWeek](https://www.securityweek.com/freetype-zero-day-being-exploited-in-the-wild/)
  - CISA added it to KEV in May 2025. — [oss-security](https://openwall.com/lists/oss-security/2025/05/06/3)
  - WhatsApp linked it to a Paragon spyware exploit. — [SecurityWeek](https://www.securityweek.com/freetype-zero-day-found-by-meta-exploited-in-paragon-spyware-attacks/amp/)

### Inferences
- The attack surface is roughly capabilities × parsers. Tavola's "nothing can run" and "reaches nothing outside itself" principles remove the capability half:
  - script;
  - auto-fetch, which covers tracking pixels, template injection, the Follina chain and CSS exfiltration sinks;
  - launch and URI handlers.
- Parser and decoder risk remains: Markdown regexes, diagram layout, fonts and images. It has to be handled with memory-safe parsers, size and time limits, and well-fuzzed decoders. Restricting embedded fonts and image formats are levers.
- Many incidents came from features that looked inert: templates, remote images, `<foreignObject>`, CSS, link schemes. A small, closed vocabulary with no raw HTML/SVG passthrough is much easier to secure than "Markdown plus HTML plus sanitiser".
- Diagram renderers such as Mermaid produce HTML/SVG from text and use `innerHTML`/`html()` internally, and their XSS history recurs. If Tavola uses such a library, its output should be treated as untrusted (sanitised and/or sandboxed), even though the library is "trusted code".
- Electron editors (Joplin, Obsidian) show that XSS becomes remote code execution whenever the renderer has a privileged bridge. A native Tavola viewer's renderer must have no such bridge.

### Gaps
- FORCEDENTRY (CVE-2021-30860, JBIG2 in PDF) details were not retrieved.
- No Notion- or Jupyter-specific XSS CVEs were retrieved, and no CVE specific to VS Code's built-in Markdown preview (only webview-level advisories).
- No markdown-it-specific ReDoS CVE was retrieved.
- The Obsidian 2026 CVE identifiers rest on a single research firm's write-up and were not verified on NVD.

## 2. Safe rendering techniques in browsers and native apps

### Takeaway
Defence in depth is the norm, in four layers:

- **Allow-list sanitisation** of any HTML/SVG that must be injected. Browsers now have a native option: the HTML Sanitizer API shipped in Firefox 148 (24 Feb 2026) and Chrome 146 (10 Mar 2026), but not in Safari. DOMPurify and ammonia/nh3 are the fallbacks.
- **CSP plus Trusted Types**, so that injection sinks fail closed. Trusted Types has been cross-browser since early 2026.
- **Isolation** of anything that executes (diagram libraries, third-party components) in sandboxed, opaque-origin or separate-origin iframes. GitHub and GitLab do this for Mermaid.
- **Static/native renderers** that never invoke a script engine. These give the strongest guarantee.

No single layer suffices. Sanitisers keep having mutation-XSS (mXSS) bypasses, CSP has channels it does not cover (see Section 4), Shadow DOM is not a security boundary, and Fenced Frames are being removed from Chrome.

### Cited Findings

**HTML Sanitizer API (status and semantics)**
- **Safe methods** (`Element.setHTML()`, `Document.parseHTML()` and others) "always remove XSS-unsafe elements and attributes by applying the XSS-safe baseline configuration". When a custom sanitizer is passed, "it will be used on top of the XSS-safe baseline configuration", and the baseline "cannot be removed from the safe methods". — [MDN HTML Sanitizer API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Sanitizer_API)
  - The baseline removes `<base>`, `<embed>`, `<frame>`, `<iframe>`, `<object>`, `<script>`, SVG `<script>` and `<use>`, all event-handler attributes, and `javascript:` URLs.
  - The default configuration is stricter. It also removes clickjacking/spoofing-related elements and attributes, comments, processing instructions and `data-*` attributes.
- **Caveats** (same MDN page):
  - It is "still not safe to serialize the HTML and re-parse it using `innerHTML`" (mXSS).
  - Safe methods "are not secured or validated using the Trusted Types API".
  - Unsafe methods (`setHTMLUnsafe`) apply only the configuration passed in, and nothing if none is given.
  - MDN marks the API "Limited availability… not Baseline".
- **Shipping status:**
  - Chrome 146 (stable 10 Mar 2026) lists the Sanitizer API under Security. — [Chrome 146 release notes](https://developer.chrome.com/release-notes/146)
  - Google says "this new version is also available in Firefox". — [New in Chrome 146](https://developer.chrome.com/blog/new-in-chrome-146)
  - web.dev lists Chrome/Edge 146 and Firefox 148 as supported, and Safari as not supported. — [web.dev: Sanitizer API](https://web.dev/articles/sanitizer)
  - Firefox 148 shipped on 24 Feb 2026. — [secondary: lilting.ch](https://lilting.ch/en/articles/sethtml-xss-protection-firefox-148)
  - **Conflict:** a May 2026 blog post says Chrome had the API only in Canary behind a flag ([alfy.blog](https://alfy.blog/2026/05/07/html-sanitizer-api.html)). Chrome's own release notes contradict it.

**Trusted Types**
- Mozilla's intent to ship (Dec 2025) enabled Trusted Types by default from Firefox 148, citing Safari 26's alignment with the spec. — [Mozilla dev-platform](https://groups.google.com/a/mozilla.org/g/dev-platform/c/WA8vLAbvzB0)
- caniuse lists Safari 26.0+ (Sept 2025), Firefox 148+ and Chromium 83+ as supported. — [caniuse: Trusted Types](https://caniuse.com/trusted-types); [web.dev](https://web.dev/articles/trusted-types)

**DOMPurify and server-side sanitisers**
- **DOMPurify mXSS history:**
  - **CVE-2020-26870** (fixed in 2.0.17) was a namespace confusion. Serialise/parse round-trips do not always return the original tree, and MathML `mglyph`/`malignmark` let markup parse as HTML first and as MathML on reparse. A follow-up bypass appeared "mere days after the patch". — [PortSwigger Daily Swig](https://portswigger.net/daily-swig/dompurify-mutation-xss-bypass-achieved-through-mathml-namespace-confusion)
  - **CVE-2026-0540:** five rawtext elements were missing from the `SAFE_FOR_XML` regex. — [Red Hat](https://access.redhat.com/security/cve/CVE-2026-0540)
  - **CVE-2026-65914:** mXSS when sanitised HTML is reinserted into a new parsing context. Affects 3.3.1, fixed in 3.3.2. — [mvnrepository](https://mvnrepository.com/vulnerabilities/CVE-2026-65914)
  - **CVE-2026-49459:** `IN_PLACE` mode preserved attributes of a DOM-clobbered root. Affects ≤ 3.4.5. — [Docker Scout](https://scout.docker.com/vulnerabilities/id/CVE-2026-49459)
- **Bleach and nh3:** Bleach was deprecated on 23 Jan 2023 because html5lib is "essentially no longer being developed", with security updates promised. — [bleach issue #698](https://github.com/mozilla/bleach/issues/698)
  - The usual replacement is nh3, a Python binding to the Rust ammonia library, about 20 times faster. — [nh3 on PyPI](https://pypi.org/project/nh3/0.2.17)
  - nh3/ammonia are not fully compatible: they remove disallowed tags where bleach escaped them, and there is no `linkify` equivalent. — [Fedora Bodhi issue](https://www.github.com/fedora-infra/bodhi/issues/5509)
- **GitHub's html-pipeline:** the open-source `SanitizationFilter` uses an allow-list (`ALLOWLIST`, plus `LIMITED` and `FULL` presets) and delegates to the Sanitize gem. — [html-pipeline docs](https://www.rubydoc.info/gems/html-pipeline/HTMLPipeline/SanitizationFilter)
  - Sanitize warns that it "cannot fully sanitize the contents of math or svg elements". — [rgrove/sanitize](https://github.com/rgrove/sanitize)
- **markdown-it link validation:**
  - By default `validateLink` blocks `javascript:`, `vbscript:`, `file:` and `data:` URLs, except gif/png/jpeg/webp images. The maintainers accept that it "can prohibit more than really needed… a tradeoff to keep code simple and to be secure by default".
  - markdown-it-py's CommonMark mode differs; its maintainers recommend the `js-default` preset for user content.
  - — [markdown-it-py security docs](https://markdown-it-py.readthedocs.io/en/latest/security.html); [markdown-it 4.1.0 diff](https://socket.dev/npm/package/markdown-it/diff/4.1.0)

**Sandboxed iframes**
- **`sandbox` semantics:** an empty `sandbox` attribute applies all restrictions, and each token lifts one. Without `allow-same-origin`, content is "treated as being from a special origin that always fails the same-origin policy". — [MDN `<iframe>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
- **MDN warnings** (same page):
  - "When the embedded document has the same origin as the embedding page, it is **strongly discouraged** to use both `allow-scripts` and `allow-same-origin`, as that lets the embedded document remove the `sandbox` attribute."
  - "Sandboxing is useless if the attacker can display content outside a sandboxed `iframe` — such as if the viewer opens the frame in a new tab. Such content should be also served from a separate origin."
  - Popups and new tabs inherit the sandbox unless `allow-popups-to-escape-sandbox` is set.
  - Top-level navigation is blocked unless `allow-top-navigation` or `allow-top-navigation-by-user-activation` is set.
- **`srcdoc` and `credentialless`:** `srcdoc` documents have `about:srcdoc` as their location but use the embedder's URL as their base URL. `credentialless` iframes load "in a new, ephemeral context" without the origin's cookies or storage. — [MDN `<iframe>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
- **GitHub (blog of 14 Feb 2022, updated 2024):** Mermaid rendering is "a two-stage process—GitHub's HTML pipeline and Viewscreen, our internal file rendering service". The pipeline replaces `mermaid` code blocks with a template. If JavaScript is enabled, GitHub "injects an iframe" whose `src` points to Viewscreen, so "user-supplied content is locked away in an iframe". Non-JavaScript clients get the original Markdown. — [GitHub Blog](https://github.blog/developer-skills/github/include-diagrams-markdown-files-mermaid/)
  - The post does not name the iframe's domain. A third-party PlantUML proof-of-concept claims GitHub executes untrusted renderers "inside an isolated iframe on a separate origin" (render.githubusercontent.com); this is unverified. — [PlantUML PoC](https://plantuml.github.io/plantuml/js-plantuml/github-integration-poc.html)
- **GitLab:** each Mermaid diagram renders in a separate iframe, loaded cross-origin in a sandbox, with the diagram source sent by `postMessage`. — [GitLab MR 74414](https://gitlab.com/gitlab-org/gitlab/-/merge_requests/74414)
  - A GitLab issue notes that `srcdoc` avoids needing a separate domain. — [GitLab issue 342208](https://gitlab.com/gitlab-org/gitlab/-/issues/342208)
- **Mermaid's own `securityLevel`:** `strict` is the default (HTML tags encoded, clicks disabled); `loose` and `antiscript` allow HTML; `sandbox` renders inside a sandboxed iframe with JavaScript disabled. — [Mermaid securityLevel](https://mermaid.js.org/config/schema-docs/config-properties-securitylevel.html); [Mermaid usage](https://mermaid.js.org/config/usage)

**Fenced Frames, Shadow DOM, Electron**
- **Fenced Frames:** a Chrome Intent to Ship proposes removing the `FencedFrame` element and `window.fence` APIs, with stubs from M154. Fenced frames can only be navigated with a `FencedFrameConfig` obtained from ad-auction/`selectURL` APIs, and "were not implemented by other browser vendors". — [blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/c9w5uH3eSuo/)
  - Protected Audience was deprecated in Chrome 144, with removal planned for Chrome 150. — [blink-dev](https://groups.google.com/a/chromium.org/g/blink-dev/c/k_nubsMb97g)
- **Shadow DOM:** "Shadow DOM (or its closedness) is not a security boundary" (Krzysztof Kotowicz). — [public-webapps](https://lists.w3.org/Archives/Public/public-webapps-github/2020Oct/0796.html)
  - Ryosuke Niwa notes that a closed root is defeated by overriding `Element.prototype.attachShadow`. — [public-webapps](https://lists.w3.org/Archives/Public/public-webapps-github/2017May/0790.html)
  - The 2012 W3C draft separates "functional encapsulation" from "trust encapsulation". — [W3C WD 2012](https://www.w3.org/TR/2012/WD-shadow-dom-20121016)
- **Electron:** display remote content with `<webview>`/`WebContentsView`, with `nodeIntegration` disabled and `contextIsolation` enabled; `nodeIntegration: false` alone is insufficient. Renderer sandboxing has been the default since Electron 20, and disabling context isolation also disables sandboxing. — [Electron security checklist](https://electronjs.org/docs/latest/tutorial/security)

**Static and native renderers that never touch a JavaScript engine**
- **resvg** renders "only… the static SVG subset; i.e. no `a`, `script`, `view` or `cursor` elements, no events and no animations". It is written in Rust with "no non-Rust code in the final binary". — [resvg](https://github.com/linebender/resvg)
- **Adaptive Cards** are "Purely declarative - No code is needed or allowed". The host transforms the JSON "into native UI", and interactivity "is expressed declaratively to help reduce risk of custom code injection". — [Microsoft Learn: Adaptive Cards](https://learn.microsoft.com/en-us/adaptive-cards/)
  - Loop components built on Adaptive Cards (v1.6+) render across Teams, Outlook, Whiteboard and Loop. — [Microsoft Learn: Loop components](https://learn.microsoft.com/en-us/microsoftteams/platform/m365-apps/cards-loop-component)

### Inferences
- **Browser viewer:** build the DOM from a typed document tree with trusted code (`createElement`, `textContent`) rather than HTML strings. Where markup strings are unavoidable (for example an SVG returned by a component), inject them only with `setHTML()` and a strict allow-list `SanitizerConfig`, with a DOMPurify fallback for Safari. Enforce `require-trusted-types-for 'script'` so that any accidental `innerHTML` fails closed.
- **Sanitisers do not stop network access:** MDN's baseline concentrates on script execution and does not list stripping remote `src`/`href`/CSS `url()`. Blocking network requests ("self-contained by default") therefore needs CSP (`img-src`, `font-src`, `style-src`, `connect-src`, `media-src`) plus Tavola's own rule that the renderer never dereferences undeclared URLs. This is an inference from the documented baseline lists.
- **Raw HTML in Markdown:** CommonMark-style passthrough is the hardest point for "any Markdown file is valid Tavola". The options, from safest to riskiest, are:
  - render raw HTML as inert text;
  - sanitise it to a tiny allow-list;
  - render it inside a sandboxed, opaque-origin iframe with no scripts.

  Jupyter, for comparison, always sanitises Markdown cells (Section 5).
- **Native viewers** can follow the Adaptive Cards/resvg model: a static vocabulary rendered by native code, with no script engine anywhere in the process.

### Gaps
- The exact GitHub Viewscreen hostname and GitHub's current production allow-list could not be confirmed from primary sources.
- MDN reference pages for CSP `default-src` and `connect-src`, and Google's "strict CSP" (nonce/hash) guidance, were not fetched in this pass.
- Safari's plans for the Sanitizer API are unknown.
- Platform-native Markdown text views (Apple and Android text frameworks) were not researched.

## 3. Sandboxes for third-party extension code

### Takeaway
The leading answer for running untrusted plug-in code with nothing but what the host hands it is WebAssembly with capability-based imports. Users include Zed (Wasm components plus WIT on Wasmtime), Shopify Functions (deterministic Wasm with instruction budgets), Extism, and Figma, which moved to QuickJS compiled to Wasm after the Realms-shim escapes of 2019. The Component Model gives typed, versioned interfaces, and WASI 0.3.0 (ratified 11 June 2026) added native async.

Isolation at the JavaScript language level has a long escape history: the Realms shim, then vm2, which was discontinued. ShadowRealm is still at TC39 Stage 2.7. Unsandboxed ecosystems such as Obsidian explicitly disclaim safety. Strong sandboxes also fail occasionally (Wasmtime CVE-2023-26489, Zed's installer escape) and leak through side channels (Spectre), so layered limits and process isolation matter.

### Cited Findings

**Wasmtime and Wasm isolation**
- **Wasmtime's security model:**
  - "All interaction with the outside world is done through imports and exports"; there is no ambient authority.
  - Linear-memory accesses are bounds-checked, and calls and branches go to type-checked destinations.
  - WASI filesystem access is capability-based.
  - Defence in depth: a 2 GB guard region before linear memories, zeroing of memory after use, and Spectre mitigations for `call_indirect`/`br_table` and dynamic-memory bounds checks.
  - "Mitigating Spectre continues to be a subject of ongoing research."
  - — [Wasmtime security docs](https://docs.wasmtime.dev/security.html)
- **CPU limits:** fuel is deterministic but has more overhead. Epoch interruption is faster (about a 10% slowdown) but non-deterministic. — [Wasmtime: interrupting execution](https://docs.wasmtime.dev/examples-interrupting-wasm.html)
- **Memory limits:** `ResourceLimiter` governs memory. CPU must be limited with `consume_fuel`/`epoch_interruption`, and some host-side allocations are not counted. — [Wasmtime ResourceLimiter](https://docs.wasmtime.dev/api/wasmtime/trait.ResourceLimiter.html)
- **Escape example, CVE-2023-26489:** Cranelift's x86_64 lowering folded shifted Wasm addresses into addressing modes, giving 35-bit instead of 33-bit effective addresses. CVSS 9.9. Fixed in 4.0.1, 5.0.1 and 6.0.1; AArch64 was unaffected. — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2023-26489); [GitLab advisory](https://advisories.gitlab.com/pkg/cargo/wasmtime/CVE-2023-26489/)
  - The out-of-bounds read/write reached up to about 34 GB past the linear-memory base, beyond the 6 GB default guard. — [PT advisory](https://dbugs.ptsecurity.com/vulnerability/PT-2023-2185)

**Component Model and WASI status**
- **WASI 0.3.0** was ratified, announced 11 June 2026. It adds `stream<T>`, `future<T>` and `async func` to the canonical ABI, is completion-based, and adds `wasi:http` `service`/`middleware` worlds.
  - "Wasmtime 46 will ship WASI 0.3.0 with Component Model Async enabled by default"; Wasmtime 45 runs the latest release candidate.
  - jco supports all of WASI 0.3.
  - Guest toolchains (Rust, Python, JavaScript, C#, C, Go) are still in progress.
  - Patch releases (0.3.x) are planned every two months, with no WASI 1.0 date.
  - — [Bytecode Alliance](https://bytecodealliance.org/articles/WASI-0.3); [WASI.dev](https://wasi.dev/releases/wasi-p3)
  - Some blogs date "WASI 0.3" to February 2026; those posts describe release-candidate builds.

**Plug-in frameworks on Wasm**
- **Extism** manifests declare:
  - `allowed_hosts` for HTTP. The official docs say an empty list blocks all hosts; the .NET SDK docs say the opposite (conflict).
  - `allowed_paths`, which only apply with WASI.
  - `timeout_ms`.
  - `memory.max_pages`.
  - — [Extism manifest docs](https://extism.org/docs/concepts/manifest)
- **Shopify Functions:**
  - Wasm functions are limited to about 11 million instructions for carts of up to 200 lines, scaling with cart size; going over raises `InstructionCountLimitExceededError`.
  - Counts are deterministic: the same module and input give the same count, and runs can be reproduced locally.
  - — [Shopify: instruction counts](https://shopify.dev/docs/apps/build/functions/optimize-instruction-counts)
  - Network access is not a default capability. It must be requested, and the fetch target is limited to custom apps on Enterprise stores. — [Shopify: language considerations](https://shopify.dev/docs/apps/build/functions/programming-languages)
- **Zed:**
  - Extensions are written in Rust, compiled to Wasm components via WIT, and run on Wasmtime. — [Zed blog](https://zed.dev/blog/zed-decoded-extensions)
  - Operations are "governed by a capability system". Users restrict them with `granted_extension_capabilities`, and calls without the capability return errors; capabilities include `process:exec`. — [Zed capabilities docs](https://zed.dev/docs/extensions/capabilities.html)
  - Zed 1.16.2 (24 Aug 2026) fixed a filesystem sandbox escape in the extension installer's archive-extraction step, before Wasmtime, so not a break of Wasm itself. Single source. — [TechTimes](https://www.techtimes.com/articles/325481/20260825/zed-extension-sandbox-escape-patched-archive-layer-bypassed-wasm-isolation.htm)

**JavaScript isolation**
- **Figma (Aug 2019):**
  - Rejected iframes because of forced async APIs and copying cost ("14 seconds just to serialize the document").
  - Prototyped Duktape compiled to Wasm ("WebAssembly has no browser API access by default").
  - Chose the Realms shim for JIT speed and devtools.
  - Plug-in UI runs in a separate null-origin iframe that talks to the plug-in by message passing.
  - An approximately 500-line API layer follows the "membrane pattern" and "still works as a whitelist rather than a blacklist".
  - — [Figma blog](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/)
- **Realms-shim escape (2019):** bug #48, a sandbox escape, was filed on 14 Sep 2019 and fixed in realms-shim 1.2.0 and SES 0.6.3 on 2 Oct 2019. — [Agoric](https://agoric.com/realms-shim-security-updates/)
  - Figma (2 Oct 2019) disabled publishing of new plug-in code, applied the patch, and switched: "We now use QuickJS, a JavaScript VM written in C and cross-compiled to WebAssembly". It describes this as "somewhat slower for certain plugins, but intrinsically more secure", and made possible by a "swappable architecture". It had "no evidence that the vulnerabilities were ever exploited". — [Figma: An update on plugin security](https://madebyevan.com/figma/an-update-on-plugin-security/)
  - realms-shim was later deprecated, with an unfixed sandbox-bypass CVE rated CVSS 9.8. — [Snyk](https://security.snyk.io/vuln/SNYK-JS-REALMSSHIM-2309908)
- **Figma network rules then and now:** in 2019 plug-ins could "Communicate with any server over the internet". — [Figma update post](https://madebyevan.com/figma/an-update-on-plugin-security/)
  - Today a `networkAccess.allowedDomains` manifest key (which can be `["none"]`) is enforced: requests to unlisted domains are blocked "and throws a content-security policy (CSP) error". Enforcement covers requests made by the plug-in. — [Figma docs: network requests](https://developers.figma.com/docs/plugins/making-network-requests); [Figma manifest](https://developers.figma.com/docs/plugins/manifest)
- **SES / Hardened JavaScript (Endo):** the model is `lockdown()`, `harden()` and `Compartment`. "After lockdown, no compartment can tamper with these intrinsics and undeniable objects." Each compartment has its own global object, and powers are granted explicitly through `globals`/endowments. — [Endo SES README](https://github.com/endojs/endo/blob/HEAD/packages/ses/README.md)
- **ShadowRealm** is listed at **Stage 2.7** in the TC39 proposals table, although a December 2024 agenda item asked for Stage 3. — [tc39/proposals](https://github.com/tc39/proposals)
  - The spec draft is dated 10 Feb 2025. — [ShadowRealm spec draft](https://tc39.es/proposal-shadowrealm)
  - It reached Stage 3 in 2021; demotion was discussed in Sept 2023 pending HTML integration. — [TC39 notes 2023-09-27](https://github.com/tc39/notes/blob/HEAD/meetings/2023-09/september-27.md)
- **vm2 (cautionary tale):** discontinued in 2023 after repeated escapes, with users told to move to isolated-vm. — [Semgrep](https://semgrep.dev/blog/2023/discontinuation-of-node-vm2)
  - CVE-2023-32314 (Proxy). — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2023-32314)
  - CVE-2023-37466 (Promise `@@species`). — [OSV](https://osv.dev/vulnerability/CVE-2023-37466)
  - A new escape, CVE-2026-22709 (CVSS 9.8), was reported in 2026; single source. — [heise](https://heise.de/-11158187)
- **V8 isolates (Cloudflare Workers):**
  - Many tenants share one OS process.
  - Spectre defences: timers are frozen (`Date.now()` is locked while code runs and no other timers are offered), and multithreading and shared memory are disallowed.
  - Dynamic Process Isolation moves suspicious scripts into separate processes.
  - The V8 sandbox and Memory Protection Keys were added later.
  - Cloudflare says "there is no known complete defense against Spectre".
  - — [Cloudflare security model](https://developers.cloudflare.com/workers/reference/security-model/); [Cloudflare: Safe in the sandbox](https://blog.cloudflare.com/safe-in-the-sandbox-security-hardening-for-cloudflare-workers/); [Cloudflare/TU Graz](https://blog.cloudflare.com/spectre-research-with-tu-graz/)
- **Deno** is "sandboxed by default". — [Deno security docs](https://docs.deno.com/runtime/fundamentals/security.md) Its permission model has had repeated bypasses:
  - CVE-2024-34346: `/proc`, `/dev` and `/etc` access through `--allow-read`/`--allow-write`. — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-34346)
  - CVE-2025-48888: `--allow-read --deny-read` resolved to allowed. — [NVD](https://nvd.nist.gov/vuln/detail/CVE-2025-48888)
  - CVE-2025-48935: `node:sqlite` `ATTACH DATABASE`. — [OSV](https://api.osv.dev/v1/vulns/CVE-2025-48935)
  - CVE-2026-49411: numeric IP aliases bypassing net permissions. — [SentinelOne DB](https://www.sentinelone.com/vulnerability-database/cve-2026-49411/)

**Iframe plus `postMessage` hosts and declarative platforms**
- **VS Code webviews** are "an iframe within VS Code that your extension controls". Guidance is a CSP `<meta>` tag starting from `default-src 'none'`, `cspSource` for resources, and narrow `localResourceRoots`. — [VS Code Webview API](https://code.visualstudio.com/api/extension-guides/webview)
  - An origin-check weakness in webview message handling was reported. — [Hacktron](https://www.hacktron.ai/blog/vscode-rce)
- **Office Add-ins** declare a permission tier: Restricted, ReadDocument, WriteDocument or ReadWriteDocument. When requested permissions change, "users will be prompted to upgrade and re-consent". — [Microsoft: requesting permissions](https://msdn.microsoft.com/en-us/library/jj220081)

**Other platforms**
- **Obsidian (unsandboxed):** "Obsidian is unable to reliably restrict plugins to specific permissions or access levels". Community plug-ins can access files, connect to the internet and install programs, and "inherit Obsidian's access levels". Plug-ins get an initial review; later releases rely on community reporting. — [Obsidian Help: Plugin security](https://obsidian.md/help/plugin-security)
- **Grafana plug-in signing:**
  - Signature levels: private (self-signed for listed instance URLs), community (reviewed, free), commercial, and marketplace.
  - Unsigned plug-ins are not loaded unless `allow_loading_unsigned_plugins` is set, which logs a warning; they are unsupported in Grafana Cloud.
  - — [Grafana docs: plugin signatures](https://grafana.com/docs/grafana/latest/administration/plugin-management/plugin-sign/)
- **Miro:** Web SDK apps request scopes in the manifest, such as `boards:read`, `boards:write`, `identity:read` and `webcam:record`, and users consent at install. — [Miro scopes](https://developers.miro.com/docs/scopes); [Miro app manifest](https://developers.miro.com/docs/app-manifest)
- **Notion** integrations have read/insert/update content capabilities. These cannot exceed the user's own permissions, and changing them on a public integration requires users to re-authenticate. — [Notion changelog](https://developers.notion.com/changelog/integrations-support-granular-permissions)

### Inferences
- The closest proven pattern to "new components, same safety" is a Shopify-style pure function: a Wasm component with no network-capable imports, a deterministic budget (fuel or instruction count) and a memory cap.
- Figma's experience argues for a stable, narrow host API with a swappable sandbox behind it. JS-authored components could run in QuickJS-in-Wasm rather than relying on SES or ShadowRealm (Stage 2.7, not shippable) or on iframes alone.
- Language-level JavaScript sandboxes (Realms shim, vm2) and permission flags in general-purpose runtimes (Deno) have a steady record of bypasses. A sandbox whose default is "no imports at all" has a much smaller surface than one whose default is "everything, minus a deny-list".
- Signing (Grafana) and review (Obsidian) address who published code, not what the code can do. They complement a capability sandbox but cannot replace it.
- Zed's escape sat in the packaging and install path, not the runtime. The extension distribution pipeline (unpacking, caching, updating) is part of the trusted computing base.

### Gaps
- Proxy-Wasm and WAMR were not researched in this pass.
- Office Add-in runtime isolation (process and webview model) and the security model of Loop's Fluid components were not retrieved.
- No catalogue of browser Wasm-engine (V8, SpiderMonkey, JavaScriptCore) sandbox escapes was compiled.
- No independent security evaluation of QuickJS-in-Wasm deployments was found.

## 4. Guaranteeing "no network access and no access to the reader's data" for extensions in a browser-based viewer

### Takeaway
In a browser, CSP alone cannot guarantee "no network" for code that has DOM or script access:

- WebRTC is outside `connect-src`.
- Self-navigation is outside it too: `navigate-to` was dropped.
- DNS-based leaks bypass restrictive policies.
- Policy inheritance has had bugs, for example CVE-2025-6427 and CVE-2023-23602.

The design that holds up is based on data flow:

1. Run extension logic where no network-capable API exists at all: a Wasm instance whose only imports are host-defined.
2. Give it only its own block's data.
3. Accept only inert output: a declarative description or a restricted SVG subset, which the host validates, strips of every URL, and renders itself.
4. Keep the viewer page's own CSP as a backstop.

Spectre-class side channels call for no shared memory and no high-resolution timers in the extension context, plus process isolation where possible.

### Cited Findings
- **WebRTC bypasses `connect-src`:** "WebRTC doesn't go through Fetch", so `connect-src` doesn't govern it, and Mozilla tracks a request for a `webrtc` directive. — [Mozilla bug 1783489](https://bugzilla.mozilla.org/show_bug.cgi?id=1783489)
  - A W3C issue proposes applying `connect-src` to TURN/STUN servers. — [w3c/webappsec-csp #92](https://github.com/w3c/webappsec-csp/issues/92)
  - A WebRTC list post states that "WebRTC bypass completely the CSP rules". — [public-webrtc 2018](https://lists.w3.org/Archives/Public/public-webrtc/2018Jan/0073.html)
- **Navigation and WebRTC are outside `connect-src`.** — [Report URI](https://blog.report-uri.com/connection-allowlist-an-egress-firewall-for-the-browser/)
  - The `navigate-to` directive has been removed from the CSP specification. — [CTF write-up, secondary](https://vicevirus.github.io/posts/csp-challenge-exfil) (primary spec history not retrieved)
- **Inheritance bugs:**
  - CVE-2025-6427: in Firefox, closed windows and removed iframes could be used to bypass an inherited `connect-src`. — [Mozilla bug 1966927](https://bugzilla.mozilla.org/show_bug.cgi?id=1966927)
  - CVE-2023-23602: `connect-src` did not apply to WebSockets opened from Web Workers in Firefox. — [Mozilla bug 1800890](https://bugzilla.mozilla.org/show_bug.cgi?id=1800890)
- **Worker CSP:** blob workers clone their creator's policy container, while dedicated workers loaded over HTTP use their own response headers. Chrome previously inherited the parent's policy, so behaviour has varied. — [Mozilla bug 1735696](https://bugzilla.mozilla.org/show_bug.cgi?id=1735696); [CSP3 WD](https://www.w3.org/TR/2024/WD-CSP3-20241206/)
- **DNS-based leaks** have been used to get around restrictive CSPs in VS Code webviews. — [Trail of Bits](https://blog.trailofbits.com/2023/02/21/vscode-extension-escape-vulnerability/)
- **Sandboxed iframes are not enough alone:** MDN says sandboxing "is useless if the attacker can display content outside a sandboxed iframe" and recommends a separate origin. Popups inherit the sandbox only if `allow-popups-to-escape-sandbox` is absent. — [MDN `<iframe>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe)
- **Spectre and timers:**
  - Browsers coarsened `performance.now()` (100 µs or coarser in many browsers, versus 5 µs when cross-origin isolated) and gate `SharedArrayBuffer`, which can build a high-resolution timer, behind COOP plus COEP cross-origin isolation. — [web.dev: why COOP/COEP](https://web.dev/articles/why-coop-coep)
  - Firefox 79 (July 2020) shipped `SharedArrayBuffer` under this restriction first. — [Mozilla Hacks](https://hacks.mozilla.org/2020/07/safely-reviving-shared-memory/)
  - Chrome followed: Android 88, desktop 92. — [Chrome blog](https://developer.chrome.com/blog/enabling-shared-array-buffer)
  - Cloudflare's isolate design freezes timers and forbids threads and shared memory. — [Cloudflare security model](https://developers.cloudflare.com/workers/reference/security-model/)
- **Capability-free execution:** Wasm "has no browser API access by default" (Figma). — [Figma blog](https://www.figma.com/blog/how-we-built-the-figma-plugin-system/) Wasmtime's model routes all outside interaction through imports and exports. — [Wasmtime security](https://docs.wasmtime.dev/security.html)
- **Allowlisted fetch targets can become exfiltration channels:** in EchoLeak (CVE-2025-32711), Copilot's CSP allowed images only from Microsoft-related domains. Exfiltration still worked through "image-based auto-fetch", SharePoint server-side fetch and a Teams URL. — [EchoLeak paper, arXiv 2509.10540](https://arxiv.org/abs/2509.10540v1)
- **Deterministic, budgeted execution is deployable at scale:** Shopify's instruction budgets and reproducible runs. — [Shopify](https://shopify.dev/docs/apps/build/functions/optimize-instruction-counts)

### Inferences
- **Candidate data-flow design** (for the architecture phase to evaluate):
  1. The host parses the document and hands an extension only its block's payload, plus theme tokens and layout constraints. It never passes the rest of the document, reader identity, storage or other blocks.
  2. The extension runs as a Wasm component that imports nothing (or only pure host helpers), inside a dedicated Worker or a cross-origin sandboxed iframe whose own CSP is `default-src 'none'`.
  3. The output is a declarative scene description or a restricted SVG subset. The host validates it against a schema, removes every URL-bearing construct (`href`, `xlink:href`, CSS `url()`, `@import`, fonts, `<foreignObject>`, `<use>` pointing outside the fragment), caps its size, and renders it through trusted code.
  4. Interactivity such as hover and sort is implemented by the host from declarative metadata (the Adaptive Cards model), so extension code never receives DOM events and cannot navigate.
  5. Limits: an instruction budget (or a hard wall-clock timeout that terminates the worker), a Wasm memory maximum, and output-size caps.
  6. Expose no clocks or shared memory to the extension, which defeats Spectre-style timing measurement inside it.
- **Residual covert channels in this design:**
  - **The output channel.** Data from the block can only be encoded into what the reader is shown anyway. This is harmless if the block's data is all the extension sees, and if URLs and fetchable references are stripped from the output.
  - **Timing and resource consumption** observable by co-resident code. This is mitigated by having no co-resident untrusted code with timers and, where feasible, by process isolation.
  - **The packaging and update pipeline** (Zed precedent).
  - Because no extension can reach the network, cross-block leakage is impossible unless the host mixes blocks' data.
- **Running extension JavaScript directly in an iframe** gives DOM access and therefore navigation and WebRTC channels. That option cannot meet a strict "no network" guarantee in current browsers without further, browser-specific measures.

### Gaps
- No authoritative cross-browser matrix was found of the network channels that remain under `sandbox="allow-scripts"` plus `default-src 'none'` (DNS prefetch, `<link rel=prefetch>`, WebRTC, self-navigation, `window.open`). This needs Web Platform Tests-style testing.
- The implementation status of the CSP `webrtc` directive was not confirmed.
- Browser-side Wasm memory-limit and worker-termination semantics were not sourced in this pass.

## 5. Consent models for external data

### Takeaway
Consent models that work share a pattern: deny by default, declare up front in a manifest with exact origins or scopes, ask at the moment of need with context, scope and remember the decision, and keep prompts rare. Research shows:

- install-time permission lists are mostly ignored (17% attention and 3% full comprehension in Felt et al.);
- habituation to warnings sets in within days (fMRI and eye-tracking studies);
- changing-appearance ("polymorphic") warnings and contextual prompts degrade more slowly;
- whether the requesting app is visible strongly predicts what users would allow.

Several products avoid asking altogether by proxying or blocking: Apple MPP, Gmail's proxy, Office blocking internet macros via Mark of the Web, and Jupyter auto-trusting only the user's own outputs.

### Cited Findings
- **Jupyter notebook trust model:**
  - The rule is "Outputs generated by the user are trusted", while "Any other HTML or Javascript (in Markdown cells, output generated by others) is never trusted". Untrusted HTML is sanitised, and "Untrusted Javascript is never executed". Markdown cells are always sanitised.
  - A signature is "computed from a digest of the notebook's contents plus a secret key" and stored in a per-user database (e.g. `~/.local/share/jupyter/nbsignatures.db`). A notebook becomes trusted when it is saved with no untrusted outputs, or explicitly via `jupyter trust` or File → Trust Notebook.
  - Limitations: "A newly loaded notebook file is either trusted or not in its entirety", and "Since each collaborator's key will differ, this will result in each share starting in an untrusted state."
  - — [Jupyter Server security docs](https://jupyter-server.readthedocs.io/en/latest/operators/security.html)
- **VS Code Workspace Trust:**
  - Restricted Mode disables tasks, debugging, the terminal, some workspace settings and AI agents. Extensions that have not opted in are disabled.
  - Trust is granted per folder or parent folder. The default startup prompt is `never`, so a banner is used instead of a modal.
  - "Workspace Trust can't prevent a malicious extension from executing code and ignoring Restricted Mode."
  - It was introduced in 1.57, inferred from the docs' reference to behaviour "before the 1.57 release".
  - — [VS Code Workspace Trust](https://code.visualstudio.com/docs/editing/workspaces/workspace-trust)
- **Mark of the Web gating:** Office blocks internet macros, identified by Mark of the Web, by default, and admins can enforce this by policy. — [Microsoft Learn](https://learn.microsoft.com/en-us/microsoft-365-apps/security/internet-macros-blocked)
- **Email remote content:**
  - Apple MPP preloads remote content through relays and hides the IP; users can instead choose to block all remote content. — [Apple](https://www.apple.com/legal/privacy/data/en/mail-privacy-protection/); [Apple Support](https://support.apple.com/en-za/guide/mail/mlhl03be2866/16.0/mac/26)
  - Gmail proxies and caches images, so only the first open is visible to senders. — [Word to the Wise](https://www.wordtothewise.com/2013/12/gmail-deploys-image-proxy-servers)
- **Android permissions research:**
  - Felt et al. (SOUPS 2012) surveyed 308 users and ran a lab study with 25. Only 17% paid attention to install-time permissions, and 3% of survey respondents answered all three comprehension questions correctly. They concluded the warnings "do not help most users make correct security decisions". — [Google Research](https://research.google/pubs/android-permissions-user-attention-comprehension-and-behavior/); [UC Berkeley tech report](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2012/EECS-2012-26.html)
  - Android 6.0 introduced ask-on-first-use. Wijesekera et al. studied 6,048 hours of use and 27 million permission requests. Predicting user decisions from app plus permission alone agreed with users 51.3% of the time; adding whether the app was visible raised this to 83.5%. They note that request frequency makes prompting on every request impractical. — [USENIX Security 2015 slides](https://usenix.org/sites/default/files/conference/protected-files/sec15_slides_wijesekera.pdf)
  - Votipka et al. (SOUPS 2018) study when to ask. — [SOUPS 2018](https://usenix.org/system/files/conference/soups2018/soups2018-votipka.pdf)
- **Habituation research** (Vance, Anderson, Kirwan, Jenkins et al., BYU):
  - A five-day longitudinal fMRI and eye-tracking study found a steep decline in attention across a workweek, with polymorphic warnings staying more resistant to habituation. — [Vance et al., presented at SHB 2017](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf)
  - A three-week field experiment with mobile permission warnings (MIS Quarterly 2018, "Tuning Out Security Warnings") found adherence fell at a "substantially lower rate" with polymorphic warnings. — [MISQ PDF](https://misq.umn.edu/pub/skin/frontend/default/misq/pdf/V42I2/14124_RA_VanceJenkins.pdf); [AIS eLibrary](https://aisel.aisnet.org/misq/vol42/iss2/3)
- **Manifest-style declarations in plug-in ecosystems:**
  - Figma `networkAccess.allowedDomains`, enforced by CSP; entries need a scheme, and `["none"]` and `["*"]` are allowed. — [Figma docs](https://developers.figma.com/docs/plugins/making-network-requests)
  - Extism `allowed_hosts`/`allowed_paths`. — [Extism](https://extism.org/docs/concepts/manifest)
  - Miro scopes consented at install. — [Miro](https://developers.miro.com/docs/scopes)
  - Office Add-in tiers with re-consent on change. — [Microsoft](https://msdn.microsoft.com/en-us/library/jj220081)
  - Notion capabilities limited to explicitly shared pages. — [Notion](https://developers.notion.com/changelog/integrations-support-granular-permissions)

### Inferences
- A Tavola "external data source" declaration could look like Figma's `allowedDomains` or a CSP source list:
  - exact scheme, host and path prefix, with no wildcards;
  - the HTTP method (read-only GET);
  - purpose text written by the author;
  - which blocks use it.

  The viewer would render a static fallback or snapshot by default and offer "load live data" on the block itself (context at the moment of need, as with ask-on-first-use). Approvals would be remembered per document identity and origin.
- Jupyter shows that keying trust to a content hash forces re-approval after every edit and does not travel between collaborators. Keying approval to a signer identity plus origin (when signed), or to a stable document ID plus origin, are alternative keys with different risks.
- Organisational policy (admin allow-lists and block-lists, as with Gmail's proxy allowlist and Office's macro GPO) can pre-decide most cases. That reduces prompt frequency, which is the main driver of habituation.
- Prompts should display the exact host in a homograph-safe form (Section 1) and, if the document is signed, who signed it. Rare, specific and visually distinct prompts are supported by the habituation research.

### Gaps
- macOS Gatekeeper and quarantine-attribute behaviour, and iOS purpose-string requirements, were not retrieved.
- No controlled study was found measuring whether ask-on-first-use improves comprehension over install-time prompts.
- No research was found on consent for data sources declared inside documents specifically, as opposed to apps.

## 6. Document signing and provenance

### Takeaway
There are two realistic families of approach.

**C2PA Content Credentials.** Spec 2.4 (April 2026) now defines embedding for HTML, for structured text including Markdown and YAML (a comment or front-matter block between `-----BEGIN/END C2PA MANIFEST-----` with a hash exclusion), and for unstructured text (invisible Unicode variation selectors, still "under review"). Signatures are X.509/COSE, backed by a C2PA Trust List and a conformance programme; the Interim Trust List was frozen on 1 Jan 2026. This is heavyweight public-key infrastructure, but it gives interoperability with the media-provenance ecosystem.

**Developer-style signatures.** Options include Sigstore keyless signing (an OIDC identity, short-lived Fulcio certificates and the public Rekor transparency log, already used beyond software for ML models), SSH signatures as in git, OpenPGP, JWS/COSE detached signatures, and DSSE/in-toto envelopes.

Signing text formats has known pitfalls:

- byte-exact bindings break on any re-serialisation;
- normalisation of line endings, trailing whitespace and Unicode form must be specified explicitly;
- PDF incremental-update ("shadow") attacks show that validators must bind exactly what is displayed to exactly what was signed.

### Cited Findings

**C2PA**
- **Version and formats:** the C2PA Technical Specification 2.4 is dated April 2026, and a 2.5 appears in the site navigation. — [C2PA 2.4 spec](https://spec.c2pa.org/specifications/specifications/2.4/specs/C2PA_Specification.html)
  - Embeddable formats include JPEG, PNG, BMFF, PDF, SVG, fonts, ZIP-based formats (EPUB, OOXML, ODF, OpenXPS) and others.
  - The 2.4 change log adds HTML and "structured text formats (source code, YAML, Markdown, AsciiDoc, etc.)"; unstructured text appears in the 2.3 change log.
- **HTML (A.7)** (same spec):
  - The manifest is Base64 in `<script type="application/c2pa">` in the `<head>`, or linked with `<link rel="c2pa-manifest">`.
  - The `c2pa.hash.data` exclusion covers the whole inline script element.
  - Any re-serialisation (whitespace, attribute order, quote style) breaks the binding, by design, so manifests must be embedded after final serialisation.
- **Structured text (A.9)** (same spec):
  - Applies to `text/*` types without a format-specific section (not HTML/SVG; CSV is unsupported).
  - The block is delimited by `-----BEGIN C2PA MANIFEST-----` and `-----END C2PA MANIFEST-----`, modelled on OpenPGP ASCII armour.
  - It can be a single comment line carrying a URL (preferred) or a `data:application/c2pa;base64,` URI, or a multi-line block inside front matter.
  - It is placed at the start of the file, or at the end if the first line is reserved; only one block per file is allowed.
  - The hash exclusion covers the block, and files are read in binary mode.
  - Only LF or CRLF line endings are supported, and line endings outside the block must not change. No Unicode normalisation is specified.
  - The spec warns that comment-based embedding depends on toolchains preserving comments.
- **Unstructured text (A.8)** (same spec):
  - The manifest is encoded as Unicode variation selectors (U+FE00–FE0F, U+E0100–E01EF), prefixed by U+FEFF, with the magic value `C2PATXT\0`, at the end of the visible text.
  - The hash is computed "over NFC-normalized UTF-8 bytes" with the wrapper excluded.
  - The section "should only be used with unstructured text assets where no other embedding method is feasible" and "remains under review and may be subject to change".
- **Signing** (same spec):
  - The claim is CBOR with deterministic encoding, signed with COSE.
  - "Only X.509 certificates may be used for signing"; RFC 3161 timestamps are used.
  - A C2PA Trust List (certificates with the `c2pa-kp-claimSigning` extended key usage) and a separate list of trusted time-stamping authorities apply.
- **Conformance programme:** generator products, validator products and certificate authorities are evaluated, and approved products receive a claim-signing certificate. — [Content Authenticity Initiative](https://contentauthenticity.org/blog/raising-the-bar-for-trust-introducing-the-c2pa-conformance-program)
  - The Interim Trust List was frozen on 1 Jan 2026; during the transition validators may consult both lists but must distinguish them. — [CAI open-source docs: trust lists](https://opensource.contentauthenticity.org/docs/conformance/trust-lists)
  - A July 2026 deployment guide notes a queue for conformance. — [C2PA Deployment Guidance (July 2026)](https://c2pa.org/wp-content/uploads/sites/33/2026/07/Content-Credentials-Deployment-Guidance.pdf)
  - DigiCert (Aug 2026) says production deployments are expected to rely on the official Trust List. — [DigiCert](https://www.digicert.com/blog/why-c2pa-signing-requires-more-than-an-sdk)

**Sigstore and attestations**
- **Sigstore keyless signing:** `cosign sign-blob` without a key does an OIDC login. Fulcio issues a short-lived certificate. The signing event goes to Rekor, an append-only transparency log that stores the digest, signature and certificate. The output is a bundle, and verification checks the certificate identity (`--certificate-identity`). — [Sigstore cosign quickstart](https://docs.sigstore.dev/quickstart/quickstart-cosign/)
- **Use beyond software:** OpenSSF model-signing v1.0 (April 2025) signs ML models, including directory trees, using Sigstore by default, with PKI or self-signed certificates as alternatives. Signatures and certificates go into the Sigstore transparency log. — [Sigstore blog](https://blog.sigstore.dev/model-transparency-v1.0); [Google Security blog](https://blog.google/security/taming-wild-west-of-ml-practical-mode/)
- **DSSE:**
  - Signatures cover `PAE(payloadType, payload)`, so the payload type is inside the signature. Checking the type beside the signature instead caused cosign CVE-2022-35929.
  - Verifiers should return the exact signed bytes; re-parsing after verification can deliver unsigned bytes.
  - DSSE is the envelope used by in-toto and Sigstore.
  - — [dsse crate docs (secondary)](https://docs.rs/dsse)

**JWS, OpenPGP and SSH signatures**
- **JWS detached and unencoded payloads:** RFC 7797 (Feb 2016) adds `"b64": false`, marked `crit`, so the payload is signed as raw bytes rather than base64url. Detached content is described in JWS Appendix F. The option is always safe for detached payloads, and JWTs MUST NOT use it. — [RFC 7797](https://www.rfc-editor.org/rfc/rfc7797.html)
- **OpenPGP text canonicalisation:**
  - Text signatures convert data to canonical text: CRLF line endings with trailing whitespace removed. — [draft-gallagher-openpgp-signatures-02 (updates RFC 9580)](https://www.ietf.org/archive/id/draft-gallagher-openpgp-signatures-02.html)
  - Cleartext signatures remove trailing whitespace on each line for both signing and verification, and require dash-escaping of lines starting with "-". — [IETF openpgp list](https://mailarchive.ietf.org/arch/msg/openpgp/Seq4h1m2ZFuCpVa6v9qzGiexrXI/)
- **Git SSH signatures** (Git 2.34 and later):
  - An `allowed_signers` file maps principals (emails) to keys, with `namespaces="git"` to "prevent cross-protocol attacks". — [GitLab docs](https://docs.gitlab.com/user/project/repository/signed_commits/ssh)
  - Verification calls `ssh-keygen -Y verify -n git -f <allowed_signers> -I <principal>`. — [git mailing list patch](https://lore.kernel.org/git/xmqqlf68wyfa.fsf@gitster.g/T/)

**PDF signature attacks**
- Ruhr University Bochum (2019) defined three classes:
  - Universal Signature Forgery (manipulating signature metadata);
  - the Incremental Saving Attack (appending changes after signing);
  - Signature Wrapping.
  - — [pdf-insecurity.org](https://pdf-insecurity.org/signature/isa.html)
- **Shadow attacks** (NDSS 2021) use only legitimate incremental updates (Hide, Replace, Hide-and-Replace). 16 of 29 viewers tested were vulnerable, including Adobe Acrobat and Foxit. — [NDSS paper](https://www.ndss-symposium.org/wp-content/uploads/ndss2021_1B-4_24117_paper.pdf)
  - CERT-EU cites CVE-2020-9592 and CVE-2020-9596. — [CERT-EU memo](https://www.cert.europa.eu/publications/threat-intelligence/threat-memo-pdf-signing-attack/pdf)

### Inferences
- **C2PA A.9 fits Tavola's shape almost exactly.** It defines a front-matter or comment block for Markdown-like text with a byte-range exclusion. Tavola could adopt it as is, gaining Content Credentials interoperability, or mirror its structure with a lighter signature scheme. Its rules (one block per file, binary-mode hashing, line endings outside the block preserved) are directly reusable.
- **Canonicalisation choices are trade-offs:**
  - **Hash exact bytes** (C2PA A.9). This is simplest and strongest, but fragile under editors that change line endings or normalise Unicode.
  - **Normalise first** (A.8 uses NFC; OpenPGP converts to CRLF and strips trailing whitespace). This is more robust to editors.
  - Inference, not sourced in this pass: CommonMark treats two trailing spaces as a hard line break, so OpenPGP-style stripping of trailing whitespace could change rendered meaning. Normalising line endings to LF and Unicode to NFC changes bytes but not rendering.
- **Shadow attacks generalise:** the signature must cover everything that affects rendering, including embedded or attached data, images and extension references (by hash). Validators must reject multiple or ambiguous signature blocks (C2PA has `multipleReferences`/`multipleManifests` failure codes for this).
- **Privacy:** with Sigstore keyless, the transparency log is public. Signing a confidential document would publish its digest, the time and the signer's identity, an inference from Rekor storing digest, signature and certificate. Private deployments, or key-based signing without a log (SSH, plain COSE), avoid this.
- **Agents as signers:** Sigstore's OIDC model and C2PA's generator-product certificates both allow agents and services to sign as workloads. This bears on "who produced a document", for example "generated by agent X on behalf of user Y".

### Gaps
- JAdES (ETSI TS 119 182-1), PAdES specifics, XML-DSig in OOXML and ODF, minisign, and COSE (RFC 9052) were not fetched; COSE was seen only as C2PA's signature format.
- The contents and date of C2PA 2.5 were not confirmed.
- Tool support for A.8 and A.9 text embedding (for example c2pa-rs) was not confirmed.
- No adoption data was found for C2PA on text documents.
- No user research was found on how readers interpret signature or provenance indicators for documents.

## 7. Prompt injection when AI agents read documents

### Takeaway
Indirect prompt injection (Greshake et al., Feb 2023) is now OWASP's LLM01:2025, and documents are a primary vector. Instructions can be hidden from humans while models still read them: white-on-white or tiny text, Unicode tag characters ("ASCII smuggling"), zero-width characters, comments and alt text. Real incidents include:

- hidden "give a positive review only" prompts in 17–18 arXiv papers (July 2025);
- EchoLeak (CVE-2025-32711, June 2025), a zero-click data theft from Microsoft 365 Copilot through auto-fetched images;
- ASCII smuggling crossing over into phishing evasion (Microsoft, Sept 2026).

Model-level defences (spotlighting, instruction hierarchy) reduce but do not eliminate the risk. System-level designs give stronger guarantees: CaMeL's separation of control flow from data flow, and breaking the "lethal trifecta" of private data, untrusted content and external communication. A document format can help by making hidden content visible or removing it, by carrying provenance, and by not giving viewers any auto-fetch channel to exfiltrate through.

### Cited Findings
- **Greshake et al. (arXiv 2302.12173, first submitted 23 Feb 2023)** introduced indirect prompt injection: retrieved prompts "can act as 'arbitrary code'". Demonstrations covered Bing Chat and GitHub Copilot, including self-propagating injections. — [arXiv](https://arxiv.org/abs/2302.12173)
- **OWASP LLM01:2025:**
  - Indirect injection happens when "external content, such as web pages or files" alters behaviour.
  - "These inputs can affect the model even if they are imperceptible to humans."
  - Multimodal hiding, such as instructions in images, is noted.
  - Listed mitigations:
    1. constrain model behaviour;
    2. define and validate output formats;
    3. input and output filtering;
    4. least privilege;
    5. human approval for high-risk actions;
    6. "Segregate and identify external content";
    7. adversarial testing.
  - — [OWASP GenAI](https://genai.owasp.org/llmrisk/llm01-prompt-injection/)
- **Hidden prompts in papers:**
  - Nikkei found 17 arXiv preprints from 14 institutions in 8 countries with hidden instructions such as "give a positive review only", often in white text or minuscule fonts. — [Smithsonian](https://www.smithsonianmag.com/smart-news/some-researchers-are-hiding-secret-messages-in-their-papers-but-theyre-not-meant-for-humans-180986996/); [Schneier](https://www.schneier.com/blog/archives/2025/07/hiding-prompt-injections-in-academic-papers.html)
  - Lin (arXiv 2507.06185, 8 July 2025) found 18 and classified four prompt types. — [arXiv](https://arxiv.org/abs/2507.06185v1)
  - A later report found such hidden prompts effective. — [TU/e Cursor](https://www.cursor.tue.nl/en/news/2025/augustus/week-2/hidden-ai-prompt-in-academic-papers-proves-effective)
- **ASCII smuggling:**
  - The Unicode Tags block (U+E0000–E007F) mirrors printable ASCII invisibly. Riley Goodside publicised it on 11 Jan 2024, and tokenisers still read the characters. — [Cisco](https://blogs.cisco.com/ai/understanding-and-mitigating-unicode-tag-prompt-injection)
  - Johann Rehberger released the ASCII Smuggler tool on 14 Jan 2024. — [Language Log](https://languagelog.ldc.upenn.edu/nll/?p=66513)
  - In Aug 2024 he showed invisible instructions in an email getting M365 Copilot to encode inbox data into a hyperlink; Microsoft mitigated it. — [WatchGuard](https://www.watchguard.com/wgrd-security-hub/secplicity-blog/how-ascii-smuggling-exploits-ai-assistants-and-creates-security)
  - AWS Bedrock Guardrails can block tag characters. — [AWS Security Blog](https://aws.amazon.com/blogs/security/defending-llm-applications-against-unicode-character-smuggling)
  - Microsoft (3 Sept 2026) reported the technique being used in phishing to evade filters. — [Microsoft Security Blog](https://www.microsoft.com/en-us/security/blog/2026/09/03/ascii-smuggling-crosses-over-from-ai-prompt-injection-to-phishing-evasion/)
- **EchoLeak (CVE-2025-32711, CVSS 9.3, disclosed June 2025 by Aim Security):**
  - A zero-click injection via email made M365 Copilot leak internal data. Microsoft fixed it server-side. — [The Hacker News](https://thehackernews.com/2025/06/zero-click-ai-vulnerability-exposes.html)
  - The paper analyses "image-based auto-fetch for zero-click egress", bypassing the image CSP allowlist via SharePoint and Teams URLs. — [arXiv 2509.10540](https://arxiv.org/abs/2509.10540v1)
- **Spotlighting (Hines et al., Microsoft, arXiv 2403.14720, March 2024):** three techniques: delimiting, datamarking (interleaving a marker token through untrusted text) and encoding. On GPT-family models they cut attack success from over 50% to under 2%, with minimal task impact. — [arXiv](https://arxiv.org/abs/2403.14720v1)
  - The LLMail-Inject challenge reportedly found it does not hold up against determined adaptive attackers. — [secondary: GitHub implementation notes](https://github.com/realArcherL/spotlighting-datamarking)
- **Instruction hierarchy (Wallace et al., OpenAI, arXiv 2404.13208, April 2024):** system messages outrank user messages, which outrank third-party content. On GPT-3.5 this "drastically increased robustness", but the authors say models are "likely still vulnerable to powerful adversarial attacks". — [arXiv](https://arxiv.org/abs/2404.13208v1)
- **CaMeL (Debenedetti et al., arXiv 2503.18813, March 2025):**
  - A privileged LLM plans from the trusted query. A quarantined LLM processes untrusted data and has no tools.
  - Capabilities (data tags) are enforced by an interpreter at tool-call time.
  - It solves 77% of AgentDojo tasks with provable security, against 84% for an undefended system (v2; v1 reported 67%).
  - — [arXiv](https://arxiv.org/abs/2503.18813); [Simon Willison](https://simonwillison.net/2025/Apr/11/camel/)
- **"Lethal trifecta" (Willison, 16 June 2025):** an agent with access to private data, exposure to untrusted content and a way to communicate externally can be made to exfiltrate data. The defence is to break the combination. — [Simon Willison](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/)

### Inferences
- **Self-contained by default removes an exfiltration leg.** A Tavola viewer that never auto-fetches removes the EchoLeak-class egress channel from the rendering surface. This matters when agents write Tavola documents from untrusted inputs and when people view them. It does not stop an agent exfiltrating through its own tools; that is outside the format.
- **Theme-only styling defeats hiding by styling.** Requirements say authors don't style blocks and documents "take on a theme". Enforced strictly, with no author-set colours, font sizes, visibility or positioning, this eliminates white-on-white, tiny-font and off-screen hiding by construction.
- **Validators can flag or remove invisible characters:** tag characters, bidi controls, and zero-width characters outside legitimate contexts (Section 8).
- **A defined "agent view"** could help: a canonical text projection that shows exactly what a model will read, including alt text, comments, metadata and data-block contents, with hidden-character markers. Humans and agents would then see the same content, which is a format-level version of OWASP's "segregate and identify external content".
- **Provenance helps retrieval agents.** Document metadata (author, date, signer from Section 6) and block-level citation IDs let agents label and quote external content, which suits spotlighting/datamarking. Provenance does not make content safe to obey.
- **Conflict with C2PA A.8:** it hides the manifest in invisible variation selectors. A "no invisible characters" rule would conflict with it, while A.9's visible block would not.

### Gaps
- No standard for an "agent view" or "LLM-safe projection" of documents was found.
- No empirical data was found on how much format-level removal of hidden content reduces injection success.
- How spotlighting is currently productised (for example in Azure "Prompt Shields") was not retrieved.
- No study was found of injection via Markdown/HTML comments or alt text specifically, beyond OWASP's general statement.

## 8. Unicode security

### Takeaway
Unicode allows visual deception in text formats:

- bidirectional overrides reorder what is displayed (Trojan Source, CVE-2021-42574);
- homoglyphs and confusables spoof identifiers and links (CVE-2021-42694, IDN homographs);
- default-ignorable and invisible characters (tags, zero-width characters, variation selectors) hide content.

UTS #55 (approved; version dated 2024-01-29) and UTS #39 give the guidance:

- display text according to its lexical structure;
- offer a mode that makes default-ignorables visible;
- detect confusables by skeleton;
- handle line breaks consistently.

Blanket bans break legitimate multilingual text, so policies need to be context-aware.

### Cited Findings
- **Trojan Source (Boucher and Anderson, Cambridge, 2021):**
  - CVE-2021-42574 (bidi) and CVE-2021-42694 (homoglyph). Bidi characters can be inserted wherever string literals or comments are allowed.
  - Affected languages included C, C++, C#, JavaScript, Java, Rust, Go and Python.
  - There was no evidence of in-the-wild Trojan Source attacks.
  - — [CERT/CC VU#999008](https://kb.cert.org/vuls/id/999008); [Red Hat RHSB-2021-007](https://access.redhat.com/node/6457891)
  - Rust 1.56.1 added lints for bidi-override code points. — [LWN](https://lwn.net/SubscriberLink/874951/1157b57039f67e90/)
- **UTS #55 (Unicode Source Code Handling)**, dated 2024-01-29, is approved and stable. Its recommendations:
  - "source code editors should display source code according to its lexical structure";
  - "editors also provide an option to make visible any default ignorable code points";
  - confusability is determined by UTS #39's skeleton operation, without flagging identifiers that are equivalent under the language's normalisation;
  - consistent line terminators prevent line-break spoofs.
  - — [UTS #55](https://www.unicode.org/reports/tr55/)
  - The Unicode blog groups spoofs into three categories: line-break, confusable and bidirectional ordering. — [Unicode blog, Sept 2023](https://blog.unicode.org/2023/09/source-code-handling-preventing.html)
- **IDN spoof checks:** Chrome uses per-label skeleton checks against top domains for URLs (Section 1). — [Chromium IDN](https://chromium.googlesource.com/chromium/src/+/main/docs/idn.md)
  - Mozilla's U+30FC case shows that a character cannot simply be banned because it is "perfectly valid in Japanese words". — [Mozilla bug 1645958](https://bugzilla.mozilla.org/show_bug.cgi?id=1645958)
- **Invisible carriers:**
  - The Tags block (U+E0000–E007F) carries invisible ASCII that models read. — [Cisco](https://blogs.cisco.com/ai/understanding-and-mitigating-unicode-tag-prompt-injection)
  - C2PA itself uses invisible variation selectors (U+FE00–FE0F, U+E0100–E01EF) plus U+FEFF to embed manifests in unstructured text. — [C2PA 2.4 spec](https://spec.c2pa.org/specifications/specifications/2.4/specs/C2PA_Specification.html)

### Inferences
- A Tavola validator could follow UTS #55 and UTS #39:
  - flag bidi controls (or require them to be balanced and scoped);
  - flag Tags-block characters, which are effectively deprecated for language tagging;
  - flag zero-width characters except where linguistically required (for example ZWJ in emoji sequences, ZWNJ in Persian and Indic text);
  - flag variation selectors that do not follow a valid base;
  - flag mixed-script confusables in link text and targets.

  Viewers could offer a "show hidden characters" mode, and agents could get the same view (Section 7).
- Link display should show the real destination, with punycode for confusable labels, and warn when link text looks like a URL different from the target. This would be a Tavola analogue of Chrome's URL display rules.
- Hard-blocking risks false positives in legitimate RTL and CJK text. The UTS #55 and Mozilla experience argues for warnings plus visible rendering rather than silent stripping, with stripping reserved for categories that are never legitimate in prose, such as tag characters.

### Gaps
- UTS #39 itself (restriction levels, mixed-script detection) was not fetched directly; it was seen only through UTS #55 and Chromium.
- No research was found on bidi or confusable attacks specific to Markdown renderers or link text in documents.

## 9. Implications for Tavola (evidence-based options; final decisions deferred to the architecture phase)

### Takeaway
The evidence supports Tavola's three safety promises, provided each is implemented as a structural property rather than a filter:

- **Nothing can run.** No script, event handlers, launch actions or raw-HTML execution, plus hardened parsers.
- **Nothing is fetched unless declared and approved.** This removes tracking pixels, template injection, CSS and image exfiltration, and EchoLeak-style egress.
- **Extensions are pure functions in a capability-free Wasm sandbox,** returning inert output that the host renders.

Signing is technically ready. C2PA 2.4's structured-text block fits a Markdown-compatible file almost exactly, and Sigstore and SSH signatures are lighter alternatives. The open choices are canonicalisation, identity/PKI model and privacy. Prompt-injection risk can be reduced at the format level (no author styling, visible hidden characters, provenance metadata, no auto-fetch) but not eliminated.

### Cited Findings
- **Capabilities that went wrong as designed:**
  - PDF `/Launch` ([Stevens](https://blog.didierstevens.com/2010/03/29/escape-from-pdf));
  - Office remote templates ([MITRE T1221](https://attack.mitre.org/techniques/T1221/));
  - SVG script and `foreignObject` ([Hoxhunt](https://hoxhunt.com/blog/svg-phishing-email-attachments-mini-report));
  - CSS-only exfiltration ([PortSwigger](https://portswigger.net/research/blind-css-exfiltration)).
- **Even trusted renderers produce exploitable HTML/JavaScript:** Mermaid CVEs ([OSV](https://osv.dev/vulnerability/GHSA-ghcm-xqfw-q4vr)) and PDF.js CVE-2024-4367 ([NVD](https://nvd.nist.gov/vuln/detail/CVE-2024-4367)).
- **The strongest sandbox precedents:**
  - Wasm with no ambient authority ([Wasmtime](https://docs.wasmtime.dev/security.html));
  - deterministic budgets ([Shopify](https://shopify.dev/docs/apps/build/functions/optimize-instruction-counts));
  - QuickJS-in-Wasm after JavaScript-sandbox escapes ([Figma](https://madebyevan.com/figma/an-update-on-plugin-security/));
  - WASI 0.3 and the Component Model are maturing ([Bytecode Alliance](https://bytecodealliance.org/articles/WASI-0.3)).
- **CSP alone does not block all browser egress:** WebRTC ([Mozilla](https://bugzilla.mozilla.org/show_bug.cgi?id=1783489)), navigation ([Report URI](https://blog.report-uri.com/connection-allowlist-an-egress-firewall-for-the-browser/)) and inheritance bugs ([CVE-2025-6427](https://bugzilla.mozilla.org/show_bug.cgi?id=1966927)).
- **C2PA already defines Markdown/YAML-style embedding** ([C2PA 2.4 A.9](https://spec.c2pa.org/specifications/specifications/2.4/specs/C2PA_Specification.html)).
- **Consent prompts habituate** ([Vance et al.](https://www.cl.cam.ac.uk/events/shb/2017/vance1.pdf)) and **install-time lists are ignored** ([Felt et al.](https://research.google/pubs/android-permissions-user-attention-comprehension-and-behavior/)).

### Inferences
**A. "Safe to open from anyone"**
- **Closed vocabulary.** Executable or fetching constructs are not representable: no `<script>`, `on*` attributes, `javascript:`/`data:text/html`/`file:` links, or `<iframe>`/`<object>`/`<embed>`.
- **Link schemes.** Allow-list only `https:`, `http:` and `mailto:` (the markdown-it `validateLink` precedent). Display destinations safely with respect to homographs.
- **Raw HTML from legacy Markdown.** There are three options to evaluate:
  - (a) render as text;
  - (b) sanitise to a minimal allow-list (Sanitizer API/DOMPurify/ammonia), with no SVG/MathML because of the mXSS history and Sanitize's SVG/MathML caveat;
  - (c) render in an opaque-origin sandboxed iframe with no scripts.
- **Browser viewer hardening.** Build the DOM from the document tree; apply Trusted Types `require-trusted-types-for 'script'`; use a strict CSP (`default-src 'none'` plus explicit, nonce-based style and data/blob images); send `frame-ancestors` as the deployment requires.
- **Native and Electron viewers.** Use no script engine in the rendering process, following resvg and Adaptive Cards. If Electron is used: `contextIsolation`, `sandbox`, no `nodeIntegration`, and a minimal preload.
- **Parser safety.** Use linear-time Markdown parsing, or time-limited parsing in a worker. Cap diagram text and edge counts (Mermaid's 50,000 characters and 500 edges are a precedent). Restrict image formats and consider disallowing embedded fonts in v1, since themes supply fonts (FreeType and libwebp KEV entries). If a zip container is used, reject overlapping entries and cap expansion ratios.

**B. "Self-contained by default"**
- **No dereferencing at render.** The renderer dereferences no URL that is not declared. Images and data are embedded or packaged.
- **Declaration manifest.** External sources are declared in front matter with exact origins (no wildcards), method, purpose and the blocks that use them.
- **Approval UX.** The viewer shows a static fallback until the reader clicks "load live data" on that block. Approvals are remembered per document identity (or signer) plus origin, and organisations can pre-approve or deny by policy.
- **Optional privacy proxy.** An MPP-style proxy for approved fetches could hide the reader's IP.
- **Exfiltration channels.** Approved data-source responses must also be treated as untrusted data (sanitised, never executed), and their URLs must not become exfiltration channels (EchoLeak). Allowing only exact paths, rather than domains that host open redirects or proxies, matters.

**C. "New components, same safety"**
- **Extension contract.** An extension is a Wasm component exporting a pure function such as `render(block-data, theme, constraints) -> scene`, importing nothing network- or storage-capable.
  - WIT is versioned per Tavola release (Zed precedent).
  - Runs natively on Wasmtime with fuel or epoch limits and a `ResourceLimiter`, and in browsers inside a Worker or cross-origin sandboxed iframe with CSP `default-src 'none'`, no clocks and no `SharedArrayBuffer`.
- **Output.** A declarative scene or restricted SVG subset that the host validates, strips of URLs, size-caps and renders. Host-implemented interactivity (sorting, hover) follows the Adaptive Cards model.
- **JS-authored components.** These could run in QuickJS compiled to Wasm (the Figma precedent) rather than SES or ShadowRealm.
- **Distribution provenance.** Signed extension packages, perhaps with Grafana-like levels, establish who published a component but do not substitute for the sandbox. The installer and unpacker must be hardened (Zed precedent).
- **Determinism** (the Shopify precedent) makes rendering reproducible and testable, and supports "check before sharing".

**D. Signing (open question)**
- **Option 1:** adopt C2PA A.9 as is (front-matter or comment block, byte-exact hash with exclusion). This brings Content Credentials ecosystem compatibility, X.509 conformance overhead and the requirement to sign after final serialisation.
- **Option 2:** use a Tavola-native block or sidecar holding a Sigstore bundle (OIDC identity plus transparency log, with privacy implications), an SSH signature (`ssh-keygen -Y`, with a namespace like `tavola`) or a detached JWS/COSE signature (with `b64:false`).
- **Must decide:**
  - canonical form: exact bytes vs. LF plus NFC (never strip trailing whitespace in Markdown);
  - coverage of all embedded and attached assets and extension references by hash (the shadow-attack lesson);
  - single-signature-block rules;
  - signer-identity display that resists habituation.

**E. Agent-era safety**
- **No author styling and no hidden text** (theme-only styling) prevents white-text and tiny-font injection.
- **Validators** flag tag characters, bidi controls and zero-width characters outside legitimate contexts.
- **A canonical "agent view"** exposes alt text, comments and metadata.
- **Provenance and signer metadata plus block-level citation IDs** let agents spotlight or datamark external content and cite precisely. This does not make content safe to obey.

### Gaps
- Whether Tavola's "Markdown at heart" promise (any Markdown file is valid) can include raw HTML without weakening "safe to open from anyone" is a product decision needing evaluation.
- Whether diagrams use Mermaid, with its XSS history, sandboxed, or a Tavola-native static renderer needs evaluation.
- A browser test matrix of residual egress channels for each candidate extension host (Worker plus Wasm vs. sandboxed iframe) is needed before claiming "no network" in browsers.
- Key management and identity for agent signers, and the privacy of public transparency logs, are unresolved.
- No user research was found on consent and provenance UX for documents (as opposed to apps or email). Tavola may need its own usability testing.
