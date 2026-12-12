# Packaging, identification, versioning, extension and governance of open document formats

**Status:** archive. This file is evidence, not the current design. Do not cite it as a rule. The current design is in [the architecture](../../../architecture/README.md). See [the archive index](../../README.md).


*Research date: 10 December 2026. Sources were read on that date. Where a page carries its own date it is given inline. The work drew mainly on primary specifications (RFCs, IANA registries, W3C/WHATWG/OASIS/Ecma/Khronos specs) and official repositories, read directly, plus a few search-engine summaries, which are flagged where used.*

---

## 1. Packaging: single text file vs. bundle/ZIP container

### Takeaway
Mature document formats use one of three packaging shapes:
- **ZIP container:** EPUB OCF, ODF and OOXML/OPC, with a stored-first `mimetype` file for sniffing (EPUB, ODF) and a manifest.
- **Folder bundle:** TextBundle, Typst/Quarto projects, with a zipped variant for transport.
- **Single text file with base64-embedded assets:** Jupyter `.ipynb` (JSON), MHTML (MIME) and, newest, Zipdown (Markdown, registered November 2026).

No single shape wins on every axis. ZIP gives compactness and binary assets but breaks plain-text and git readability, and it brings zip-slip and zip-bomb risks. Single-file text keeps readability and self-containment, but it costs about 33% base64 overhead and makes diffs noisy. Web Bundles, the web's attempt at a single-file site package, were largely abandoned for general use.

### Cited Findings

**EPUB 3.3 OCF (ZIP)**
- EPUB 3.3's current published version is a W3C Recommendation dated 13 January 2026. — [EPUB 3.3](https://www.w3.org/TR/epub-33/)
- Rules for OCF ZIP containers:
  - Entries must be stored (uncompressed) or Deflate-compressed only.
  - ZIP64 "MAY" be used.
  - ZIP encryption "MUST NOT" be used; encryption goes through `encryption.xml` instead.
  - File-system names "MUST" be encoded in UTF-8.
  — [EPUB 3.3 §4.3](https://www.w3.org/TR/epub-33/)
- The `mimetype` file "MUST" be the first file in the ZIP, and its rules are strict:
  - It contains exactly `application/epub+zip` in US-ASCII.
  - It has no leading or trailing whitespace and no BOM.
  - It is neither compressed nor encrypted.
  - Its ZIP header has no extra field.
  — [EPUB 3.3 §4.3.3](https://www.w3.org/TR/epub-33/)
- The EPUB media type registration gives a magic number: `0: PK 0x03 0x04, 30: mimetype, 38: application/epub+zip`. — [EPUB 3.3 Appendix (application/epub+zip)](https://www.w3.org/TR/epub-33/)
- OCF file-name rules (§4.2.3):
  - File names "MUST NOT exceed 255 bytes".
  - Certain Unicode characters are forbidden.
  - Names in one directory must be unique after Unicode normalization and full case folding; the changelog entry is dated 31 May 2021.
  — [EPUB 3.3 §4.2.3 and change log](https://www.w3.org/TR/epub-33/)

**ODF packages and flat XML**
- ODF 1.3 packages follow the same rules:
  - The `mimetype` file "shall be the first file of the zip file. It shall not be compressed, and it shall not use an 'extra field' in its header".
  - The stated purpose is "magic number" detection with Unix `file`: 'PK' at position 0, 'mimetype' at position 30, and the media type at position 38.
  - `META-INF/manifest.xml` must list every file except `mimetype` and files under `META-INF/`.
  — [ODF 1.3 Part 2: Packages](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part2-packages/OpenDocument-v1.3-os-part2-packages.html)
- ODF also defines a single-XML-file representation, the "flat" form. Its root is `<office:document>`, with an `office:mimetype` attribute. Consumers "may be able to parse and interpret OpenDocument documents stored as a single XML document". — [ODF 1.3 Part 3: Schema §2.4, §3.1.2](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part3-schema/OpenDocument-v1.3-os-part3-schema.html)
- ODF 1.4 became an OASIS Standard effective 6 October 2025 and was announced by press release on 3 December 2025. The Document Foundation publicly criticised how the announcement credited sponsors. This item comes from a search summary of the OASIS TC announcement and heise reporting. — [OASIS ODF TC announcement](https://groups.oasis-open.org/discussion/opendocument-v14-approved-as-an-oasis-standard-1); [ODF 1.4 Part 1](https://docs.oasis-open.org/office/OpenDocument/v1.4/OpenDocument-v1.4-part1-introduction.html); [heise](https://heise.de/-11102424)

**OOXML/OPC (ECMA-376)**
- ECMA-376 has four parts:
  - Part 1, Fundamentals and Markup Language Reference: 5th edition, December 2016.
  - Part 2, Open Packaging Conventions (OPC): 5th edition, December 2021.
  - Part 3, Markup Compatibility and Extensibility (MCE): 5th edition, December 2015.
  - Part 4, Transitional Migration Features: 5th edition, December 2016.
  — [Ecma ECMA-376 page](https://ecma-international.org/publications-and-standards/standards/ecma-376/)
- Images in `.docx`: the Open XML SDK adds an `ImagePart` to the main document part, feeds it the image bytes, and references it by relationship ID (`mainPart.GetIdOfPart(imagePart)`) from a DrawingML `A.Blip` inside the drawing markup. Images are therefore separate binary parts linked by relationships, not inline data. — [Microsoft Learn: Insert a picture into a word processing document](https://learn.microsoft.com/en-us/office/open-xml/word/how-to-insert-a-picture-into-a-word-processing-document)

**TextBundle / TextPack**
- TextBundle has two forms:
  - The package form is a folder using the `.textbundle` extension, with UTI `org.textbundle.package` (which inherits `com.apple.package`).
  - The compressed form is a ZIP using `.textpack`, with UTI `org.textbundle.compressed` (which inherits `com.pkware.zip-archive`).
  — [TextBundle spec](https://textbundle.org/spec/)
- A bundle holds `info.json`, a `text.*` file (for example `text.markdown`) and an `assets/` folder. Assets "must be referenced by a relative path prefixed by `assets/`", so "even apps that are unable to open TextBundles can correctly process the contents… they only need to access the text.markdown file directly". — [TextBundle spec](https://textbundle.org/spec/)
- `info.json` contents:
  - `version` (latest is 2).
  - `type`: a UTI that defaults to `net.daringfireball.markdown`.
  - Optional `transient`, `creatorURL`, `creatorIdentifier` and `sourceURL` keys.
  - App-specific metadata, which must sit in a nested dictionary keyed by the app's bundle identifier (reverse-DNS) and "should contain at least a version number".
  Apps overwriting a bundle must keep other apps' metadata. — [TextBundle spec](https://textbundle.org/spec/)
- Derived formats are explicitly allowed: a derived format uses a different extension and inherits its UTI from `org.textbundle.package` or `org.textbundle.compressed`. — [TextBundle spec](https://textbundle.org/spec/)

**Jupyter `.ipynb`**
- A notebook is JSON with top-level `metadata`, `nbformat`, `nbformat_minor` and `cells`. — [nbformat format description](https://nbformat.readthedocs.io/en/latest/format_description.html)
- Rich outputs are "mime-bundles" keyed by media type, with `image/png` stored as base64-encoded data in the JSON.
- Markdown and raw cells can carry `attachments`, for example `{"test.png": {"image/png": "base64-encoded-png-data"}}`, referenced from Markdown as `![inline image](attachment:test.png)`.
  — [nbformat format description](https://nbformat.readthedocs.io/en/latest/format_description.html)

**MHTML**
- RFC 2557 (MHTML) aggregates "a text/html root resource and all of the subsidiary resources it references" into a single MIME e-mail message. — [RFC 2557](https://www.rfc-editor.org/rfc/rfc2557)

**Web Bundles (status)**
- Chrome's documentation states: "The experimental implementation of navigation to Web Bundles was removed from Chrome in February 2023". It also says the API "is currently only supported in Chromium-based browsers behind an experimental flag". — [Chrome for Developers: Web Bundles](https://developer.chrome.com/docs/web-platform/web-bundles)
- Chrome Platform Status lists "Subresource loading with Web Bundles" as "Enabled by default" from Chrome 104 (desktop and Android). Firefox and Safari show "No signal", and the entry was last updated 26 May 2023. — [chromestatus feature 5710618575241216](https://chromestatus.com/feature/5710618575241216)
- A 16 July 2026 comment by a Chromium engineer on a W3C ServiceWorker issue says "Web Bundles has been deprecated in Chrome 2023". — [public-webapps-github archive](https://lists.w3.org/Archives/Public/public-webapps-github/2026Jul/0387.html)
- The WICG webpackage repository still hosts specifications in layers (Signed HTTP Exchanges, Web Bundles) and tooling for "Isolated Web Apps (signing with integrity block)". — [WICG/webpackage](https://github.com/WICG/webpackage)
- Chromium's own documentation reportedly says Isolated Web Apps use Signed Web Bundles as their container and are currently the only use case for them. This comes from a search summary; the page was not fetched in full. — [Chromium IWA doc](https://chromium.googlesource.com/chromium/src/+/a3dafb8/docs/webapps/isolated_web_apps.md)

**Quarto and Typst projects**
- Quarto can produce "an entirely self-contained HTML document (with images, CSS style sheets, JavaScript, etc. embedded into the HTML file)" via `embed-resources: true`. — [Quarto HTML basics](https://quarto.org/docs/output-formats/html-basics.html)
- Typst packages are folders with a required `typst.toml` manifest, imported as `#import "@preview/{name}:{version}"`. Authors "must always specify the full package version". — [typst/packages](https://github.com/typst/packages)
- The Typst compiler downloads `preview` packages on demand and caches them. "Importing a cached package does not result in network access". Local packages live in `{data-dir}/typst/packages/{namespace}/{name}/{version}`. — [typst/packages](https://github.com/typst/packages)

**JSON Canvas (Obsidian)**
- JSON Canvas 1.0 is dated 2024-03-11. It is a JSON file with optional top-level `nodes` and `edges` arrays.
  - Node types are `text`, `file`, `link` and `group`.
  - Text nodes hold "plain text with Markdown syntax".
  - Node order in the array is z-order.
  — [JSON Canvas spec 1.0](https://jsoncanvas.org/spec/1.0/)
- Obsidian accepts these file types:
  - `.md` (Markdown), `.base` (Bases) and `.canvas` (JSON Canvas).
  - Images: `.avif`, `.bmp`, `.gif`, `.jpeg`, `.jpg`, `.png`, `.svg` and `.webp`.
  - Audio, video and PDF files.
  Other formats need community plugins. — [Obsidian Help: Accepted file formats](https://help.obsidian.md/file-formats)

**ZIP structure and archive security**
- ZIP structure: "A ZIP file MUST contain an 'end of central directory record'". The overall layout puts local file headers and data first, then the central directory, then the end-of-central-directory record at the end of the file. — [PKWARE APPNOTE.TXT §4.3](https://pkware.cachefly.net/webdocs/casestudies/APPNOTE.TXT)
- Zip Slip is an arbitrary file-overwrite vulnerability using traversal names such as `../../evil.sh`.
  - It was disclosed on 5 June 2018.
  - It affects archive formats including tar, jar, war, cpio, apk, rar and 7z.
  - It happens when extraction code concatenates entry names to a target directory without validating them.
  — [Snyk: Zip Slip](https://security.snyk.io/research/zip-slip-vulnerability)
- A non-recursive zip bomb using overlapping files reaches "a compression ratio of over 28 million (10 MB → 281 TB)" in a single round of decompression. — [Fifield, A better zip bomb](https://www.bamsoftware.com/hacks/zipbomb/)

**Zipdown (closest prior art)**
- Zipdown is "a single-file text format that carries a Markdown document together with the assets it needs":
  - The header is valid front matter.
  - The body is ordinary Markdown.
  - Assets follow as base64 blocks inside an HTML comment, with a visible index.
  - "Every plain Markdown file is a valid Zipdown file with zero assets".
  Specification version 0.5 is dated 11 November 2026 and is "not yet stable"; it is intended as an Independent Submission, Experimental RFC. — [Zipdown spec](https://zd.treeflow.ai/spec/)
- Zipdown's integrity and layout details:
  - The index lists each asset's path, size, 1-based line range, a SHA-256 of the base64 block as stored, and a SHA-256 of the decoded bytes.
  - The body is hashed into `zd-markdown-sha256`.
  - Base64 is wrapped at 64 characters per line.
  - Line ranges let tools extract an asset with `sed -n 'L1,L2p' file.zd | base64 -d`.
  — [Zipdown spec](https://zd.treeflow.ai/spec/)
- Zipdown registered the Markdown variant `zipdown` in IANA on 2026-11-13. It uses media type `text/markdown; charset=UTF-8; variant=zipdown` and extension `.zd`. Its reference implementations are in C, PHP and Java. — [Zipdown spec §21–22](https://zd.treeflow.ai/spec/); [IANA Markdown Variants](https://www.iana.org/assignments/markdown-variants/markdown-variants.xhtml)

### Inferences
- **Packaging trade-off summary** (synthesised from the findings above):

| Shape | Git diff | E-mail / single attachment | Size | Streaming | Security surface | Agent editing |
|---|---|---|---|---|---|---|
| Plain text, assets by relative path (folder; TextBundle, Typst) | Excellent for text; binary assets are opaque blobs | Needs zipping (`.textpack`) | Compact | Text streams line by line | Path traversal on export only | Best: small text, no blobs |
| Single text file with embedded base64 (ipynb, MHTML, Zipdown) | Text diffs fine; any asset change produces a large base64 hunk | One file | About +33% for embedded binaries | Possible if assets sit after the body | Parser differentials, malicious SVG, header-parsing exploits (Zipdown §20) | Good if assets are segregated from the body (Zipdown puts them after the body) |
| ZIP container (EPUB, ODF, OOXML, TextPack) | Opaque to git without custom diff drivers | One file | Compact (Deflate) | Central directory is at the end of the file, so random access needs a seekable source | Zip slip, zip bombs, case and Unicode collisions; EPUB-style name rules mitigate these | Poor: must unzip, edit, rezip |
| Flat XML or JSON (`.fodt`, glTF `.gltf` with data URLs) | Diffable but noisy | One file | Base64 overhead | Parser-dependent | XML/JSON parser hardening | Moderate |

- The "mimetype first, stored, no extra field" convention (EPUB, ODF) is a proven, cheap way to give a ZIP-based variant a magic signature at fixed offsets, if a bundle form is ever needed.
- Zipdown shows the "Markdown plus embedded assets in one text file, still readable in a plain CommonMark viewer" design is viable and has reached the IANA registry. Tavola should study it as both a reference and a potential overlap; it has not yet been evaluated for adoption.

### Gaps
- No primary source fetched for the `.fodt` extension convention (LibreOffice) or for the OOXML part path (`/word/media/`) and `[Content_Types].xml` details. These are widely described, but the ECMA-376 Part 2 text was not read in this pass.
- No measurements found of git repository growth or diff noise for base64-embedded documents. Tools such as nbdime and jupytext were not researched.
- E-mail attachment size limits for common providers were not researched.
- The 2023 deprecation and current removal status of *subresource* loading with Web Bundles is inconsistent across sources: Chrome Status still says "Enabled by default from 104", while a 2026 comment says "deprecated in 2023". This should be treated as unresolved.

---

## 2. Asset embedding: data URLs, SVG, image formats, references and hashes

### Takeaway
- **Data URLs** work everywhere at practical sizes (browser limits are 512 MB or more). They cost about 33% for base64 and run into CSP rules that require `data:` to be allowed explicitly.
- **SVG** is safe only when rendered as an image (SVG 2's "secure" modes: no script, no external references) or when restricted to a profile such as SVG Native.
- **Raster formats:** PNG, JPEG, WebP and AVIF are all supported by current major browsers. JPEG XL is still not universal.
- **Integrity:** content hashes per asset, as in SRI and Zipdown's dual SHA-256, are the established pattern.

### Cited Findings

**Data URLs**
- Syntax is `data:[<media-type>][;base64],<data>` (RFC 2397). Browsers "are not required to support any particular maximum length". — [MDN: data URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data) (page last modified 30 Aug 2026); [RFC 2397](https://www.rfc-editor.org/rfc/rfc2397)
- Browser limits:
  - Chromium and Firefox limit data URLs to 512 MB; Safari (WebKit) limits them to 2048 MB.
  - Firefox 97 raised its limit from 256 KB to 32 MB, and Firefox 136 raised it to 512 MB.
  — [MDN: data URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data)
- Data URLs are "treated as unique opaque origins by modern browsers", and "top-level navigation to data: URLs is blocked in all modern browsers" because of phishing. — [MDN: data URLs](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Schemes/data)
- glTF 2.0 on data URLs:
  - "Base64 encoding increases the byte length by 33%… data URLs SHOULD NOT be used for binary resources larger than is reasonable to embed in JSON".
  - glTF offers the GLB binary container as the alternative.
  — [glTF 2.0 spec §3.3.4 / GLB](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) (source: [Specification.adoc](https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc))
- CSP Level 3 (W3C Working Draft, 8 December 2026) changed source matching to "require explicit presence of any non-HTTP(S) scheme". A viewer page with a CSP must therefore list `data:` (or `blob:`) explicitly to show such images. — [CSP3 §1.3](https://www.w3.org/TR/CSP3/)

**SVG**
- SVG 2 defines processing modes:
  - "Dynamic interactive" mode has no restrictions.
  - "Secure animated" mode is meant for SVG "used as an animated image that is not allowed to resolve external references". It has script execution off, external references off and interactivity off, with declarative animation still on.
  - A "secure static" mode also exists.
  — [SVG 2 §2.2 Processing modes](https://www.w3.org/TR/SVG2/conform.html)
- SVG Native (Editor's Draft, 14 September 2025) is "a profile of SVG 1.1 designed for interoperability with native apps". — [SVG Native](https://svgwg.org/specs/svg-native/)
  - It removes "animation, interactivity, linking, remote resource loading, scripting, and CSS".
  - It is "a subset of [SVG2]'s Secure Static mode".
  - It allows only base64 `data:` JPEG/PNG images.
  - It forbids all external resource loading and `foreignObject`.
- Zipdown's renderer rules for SVG and assets:
  - Renderers "MUST display SVG only through an image element, never as inline markup".
  - They must not open an asset "as a document in its own origin".
  - Assets are "served from an isolated origin with a content policy that allows no scripts".
  - "A renderer MUST NOT load anything from outside the file". — [Zipdown §20](https://zd.treeflow.ai/spec/)

**Raster image formats** — all from [MDN: Image file type and format guide](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types)
- AVIF is supported in Chrome, Edge, Firefox, Opera and Safari, and MDN advises including fallbacks.
- WebP "offers much better compression than PNG or JPEG"; AVIF offers "slightly better compression" but "does not support progressive rendering".
- PNG is preferred "for more precise reproduction… or when transparency is needed".
- For JPEG XL, "browser support is not yet universal".

**Integrity hashes and references**
- Subresource Integrity (SRI Level 2, W3C Working Draft of 20 March 2026) uses `integrity="sha384-…"` metadata with the algorithms sha256, sha384 and sha512, encoded in base64. — [SRI](https://www.w3.org/TR/sri-2/)
- Zipdown requires that "A renderer that shows a file to a person MUST check the body's hash before showing the body, and an asset's hashes before showing that asset". It argues that "a reader that verifies hashes and a sanitizer that rewrites content do not mix", so the order is read, verify, sanitize, render. — [Zipdown §20](https://zd.treeflow.ai/spec/)
- Zipdown forbids alternate renditions ("One figure, one asset") so that "a file cannot show different pictures to different readers by design". It also forbids unsafe asset paths: absolute paths, `..` segments and `.git` segments. — [Zipdown §11, §20](https://zd.treeflow.ai/spec/)
- TextBundle uses plain relative references (`![](../../../../research_notes/Tavola%20file%20format%20design%20research/assets/example.png)`). Jupyter uses an `attachment:` scheme resolved against the cell's embedded mime-bundles. — [TextBundle spec](https://textbundle.org/spec/); [nbformat](https://nbformat.readthedocs.io/en/latest/format_description.html)
- RFC 7763's security considerations: Markdown "interpreted as a precursor to other formats, such as HTML, carries all of the security considerations as the target formats". It recommends "a better approach is to analyze (and sanitize or block) the output markup, rather than attempting to analyze the Markdown". — [RFC 7763 §2](https://www.rfc-editor.org/rfc/rfc7763)

### Inferences
- A Tavola viewer embedding assets inline will either need `img-src data:` (or `blob:`) in its CSP or should decode embedded assets into `blob:` URLs from a sandboxed origin. Either way, it should verify hashes before display.
- Requiring SVG to be shown only as an image (secure static or animated mode), or validating against an SVG Native-like profile at write time, fits the "nothing in the file can run" principle.
- Relative-path references (TextBundle) and embedded blocks (Zipdown, Jupyter attachments) can coexist if the reference syntax is identical. For example, `assets/x.png` would resolve first to an embedded block and then to a sibling file.

### Gaps
- SVG Tiny 1.2 and SVG Tiny PS (used by BIMI) were not fetched, so no citation is given for those profiles.
- No authoritative per-browser data was gathered for AVIF or WebP "Baseline" dates.
- The MDN CSP pages did not yield an extractable statement on `data:` risk; only the CSP3 change note was captured.

---

## 3. Media types, file extensions, OS type systems and content sniffing

### Takeaway
- **Cheapest standards path:** `text/markdown` (RFC 7763) with a registered `variant` (first-come-first-served, any documentation). In 2026 two new variants were registered this way, `mdc` and `zipdown`.
- **Own media type:** this requires the vendor tree (`vnd.`, expert review) or the standards tree (an SDO or IETF RFC).
- **Suffixes:** structured-syntax suffixes exist for +json, +xml, +zip, +yaml and others, but not for Markdown.
- **Compound extensions:** extensions like `.tav.md` keep Markdown handling in GitHub (Linguist), VS Code (longest-extension match) and Obsidian (only `.md` recognised).
- **Collisions:** `.tav` and `.tavola` have no fileinfo.com entry; `.tvl` is used by TurboTax.
- **Apple:** Apple added a system Markdown UTI (`net.daringfireball.markdown`) in its version 27 operating systems (2026).

### Cited Findings

**IANA registration process (RFC 6838)**
- RFC 6838 trees:
  - **Standards tree:** registrations must be approved by the IESG for IETF specifications, or come from "a recognized standards-related organization using the 'Specification Required'" policy.
  - **Vendor tree (`vnd.`):** "may be placed… by anyone who needs to interchange files associated with some product", but the registration "properly belongs to the vendor or organization producing the software", who can assert ownership. It is reviewed by IANA expert review.
  - **Personal tree:** `prs.`
  - **Unregistered:** `x.`
  — [RFC 6838 §3](https://www.rfc-editor.org/rfc/rfc6838)
- RFC 6838 on suffixes: media types using a structured syntax "SHOULD use the appropriate registered '+suffix'". "'+suffix' constructs for as-yet unregistered structured syntaxes SHOULD NOT be used". — [RFC 6838 §4.2.8](https://www.rfc-editor.org/rfc/rfc6838)
- RFC 6838 on `text/*`:
  - A `charset` parameter "SHOULD be a required parameter".
  - UTF-8 "SHOULD be selected as the default".
  - New text registrations "MUST clearly specify how the charset is determined".
  The registration template includes magic numbers. — [RFC 6838 §4.2.1, §5.6](https://www.rfc-editor.org/rfc/rfc6838)
- Registered structured-syntax suffixes include +xml, +json, +ber, +der, +fastinfoset, +wbxml, +zip, +gzip, +cbor, +json-seq, +cbor-seq, +sqlite3, +jwt, +zstd, +cose, +cwt, +sd-jwt, +csv, +jer, +jws, +sd-cwt and +yaml (RFC 9512). No +markdown or +md suffix is registered. — [IANA Structured Syntax Suffix registry](https://www.iana.org/assignments/media-type-structured-suffix/media-type-structured-suffix.xhtml); [RFC 6839](https://www.rfc-editor.org/rfc/rfc6839)
- Registered `+zip` application types include `application/epub+zip` (W3C), `application/lpf+zip` (W3C), `application/vnd.comicbook+zip` and `application/vnd.eln+zip`. — [IANA media types, application](https://www.iana.org/assignments/media-types/media-types.xhtml)
- A check of the IANA `application/` and `text/` registries (CSV, 10 Dec 2026) found no registration containing "tav", "tvl" or "tavola". — [IANA media types](https://www.iana.org/assignments/media-types/media-types.xhtml)

**`text/markdown` and its variant registry (RFC 7763, RFC 7764)**
- `charset` is REQUIRED, with no default. — [RFC 7763 §2](https://www.rfc-editor.org/rfc/rfc7763)
- The optional `variant` parameter "serves as a 'hint' to the recipient… the recipient MAY interpret the Markdown as that variant, but is under no obligation to do so".
  - Unknown variants MAY be shown to the user.
  - A variant may define other parameters.
  - "The variant MAY be registered under another media type". — [RFC 7763 §2](https://www.rfc-editor.org/rfc/rfc7763)
- Registration template: file extensions `.md` and `.markdown`; "Magic number(s): None". It recommends a UTI of "net.daringfireball.markdown", which conforms to "public.plain-text". — [RFC 7763 §2](https://www.rfc-editor.org/rfc/rfc7763)
- The Markdown Variants registry:
  - Its policy is **First Come First Served**: "While documentation is required, any level of documentation is sufficient". Registrations can be updated with IETF Review.
  - The names "Standard", "Common" and "Markdown" are reserved.
  - It was last updated 2026-11-13.
  - It has 14 entries: Original, MultiMarkdown, GFM, pandoc, Fountain, CommonMark, kramdown-rfc2629, rfc7328, Extra, SSW, quarto, myst, mdc (contact dated 2026-09-24) and zipdown (2026-11-13).
  — [IANA Markdown Variants](https://www.iana.org/assignments/markdown-variants/markdown-variants.xhtml); [RFC 7764](https://www.rfc-editor.org/rfc/rfc7764)

**Extension collision checks**
- fileinfo.com lists `.tvl` as "a data file created by Intuit TurboTax". It returns "File Extension Not Found" for `.tav` and `.tavola`. — [fileinfo .tvl](https://fileinfo.com/extension/tvl); [fileinfo .tav](https://fileinfo.com/extension/tav); [fileinfo .tavola](https://fileinfo.com/extension/tavola)
- GitHub Linguist has no `.tav`, `.tvl` or `.tavola` entry. — [linguist languages.yml](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml)

**Compound extensions in GitHub, VS Code, GitLab and Obsidian**
- GitHub Linguist:
  - The Markdown language entry lists `.md`, `.livemd`, `.markdown`, `.mdown`, `.mdwn`, `.mkd`, `.mkdn`, `.mkdown`, `.ronn`, `.scd` and `.workbook`.
  - The file also contains multi-segment extensions for other languages, such as `.blade.php`, `.cs.pp` and `.h.in`.
  - `Language.find_by_extension` picks "the first extension with language definitions" among a file's candidate extensions.
  — [languages.yml](https://github.com/github-linguist/linguist/blob/main/lib/linguist/languages.yml); [language.rb](https://github.com/github-linguist/linguist/blob/main/lib/linguist/language.rb)
- github/markup decides how to render a file by asking Linguist for its language (`Linguist::Blob.new(filename, content)`) and matching a renderer. Markdown is rendered with CommonMarker 0.x or 2.x; the development bundle requires `~> 2.8.2`. — [github/markup markup.rb](https://github.com/github/markup/blob/master/lib/github/markup.rb); [github/markup README](https://github.com/github/markup)
- VS Code language detection — [languagesAssociations.ts](https://github.com/microsoft/vscode/blob/main/src/vs/editor/common/services/languagesAssociations.ts):
  - **Priority order:** user-configured associations first, then registered (extension-contributed) associations, then first-line matches (lowest priority).
  - **Within a set:** exact filename beats the "longest pattern match", which beats the "longest extension match", tested with `endsWithIgnoreCase`.
- GitLab renders GitLab Flavored Markdown (GLFM). Comrak's README says "GitLab uses Comrak to render Markdown documents, work items, merge requests, notes, and more". — [GitLab GLFM docs](https://docs.gitlab.com/user/markdown/); [comrak README](https://github.com/kivikakk/comrak)
- Obsidian recognises Markdown as `.md`. — [Obsidian file formats](https://help.obsidian.md/file-formats)

**Apple and Windows type systems**
- Apple added `UTTypeMarkdown` with identifier `net.daringfireball.markdown`, conforming to UTF-8 plain text (`public.utf8-plain-text`). It appeared in the third developer betas of Apple's version 27 operating systems, reported 6 July 2026. — [Daring Fireball, 2026-07-06](https://daringfireball.net/linked/2026/07/06/markdown-uti-os-27); [Apple: UTTypeMarkdown](https://developer.apple.com/documentation/uniformtypeidentifiers/uttypemarkdown)
- Windows file associations:
  - Extension subkeys under `HKEY_CLASSES_ROOT` map an extension to a ProgID.
  - A `Content Type` value holds the MIME type.
  - `OpenWithProgIds` lists alternative handlers.
  - Perceived types (for example "text" or "image") group formats into broad categories.
  — [Microsoft Learn: File types](https://learn.microsoft.com/en-us/windows/win32/shell/fa-file-types); [Perceived types](https://learn.microsoft.com/en-us/windows/win32/shell/fa-perceivedtypes)

**Magic numbers and sniffing**
- The WHATWG MIME Sniffing standard defines "rules for distinguishing if a resource is text or binary" and a "no-sniff flag". There is no text-format-specific signature for Markdown. — [MIME Sniffing Standard](https://mimesniff.spec.whatwg.org/)
- Zipdown uses a header line `zd-version: 1` in front matter. Its spec version and format version are numbered separately ("files carry only the format's number"). — [Zipdown](https://zd.treeflow.ai/spec/)

### Inferences
- **Media type options**, from fastest to most formal. All of them can coexist.
  - **(a)** `text/markdown; charset=UTF-8; variant=tavola`: first-come-first-served, almost immediate, and signals "readable as Markdown" (graceful degradation is built in).
  - **(b)** `text/vnd.tavola` (vendor tree, expert review).
  - **(c)** For a ZIP bundle, `application/vnd.tavola+zip`, which follows the RFC 6838 suffix rule.
  - A `+markdown` suffix would first need a new suffix registration, so `text/vnd.tavola+markdown` is not available off the shelf.
- **Compound extension `.tav.md`:** Linguist's candidate-extension logic, VS Code's longest-extension rule and Obsidian's `.md`-only recognition all imply that `.tav.md` is treated as Markdown by default. Tavola tooling can still claim `.tav.md` specifically:
  - in VS Code, by contributing a longer extension association;
  - in Linguist, by adding a `.tav.md` entry, which would win over `.md`. That would then change GitHub's rendering choice, a risk to evaluate.
- **Single extension `.tav`:** a bare `.tav` avoids known collisions but loses default Markdown rendering on GitHub, GitLab and Obsidian. `.tvl` collides with TurboTax.
- **Detection signature:** since text has no magic number, a mandatory first-line or front-matter key (for example a `tavola:` version key) is the practical detection signature for both editors (VS Code first-line association) and Tavola tooling.
- **Apple UTI:** on Apple platforms a Tavola UTI could be declared conforming to `net.daringfireball.markdown`, now a system type in OS 27. This mirrors TextBundle's derived-UTI pattern and keeps Markdown apps able to open the file.

### Gaps
- No primary source was found that states explicitly how macOS (`UTType(filenameExtension:)`) and Windows (`PathFindExtension`) treat multi-dot names. It is assumed, not verified, that both use only the last extension.
- Linguist's inclusion criteria for new extensions or languages (usage thresholds) were not checked.
- No evidence was gathered on GitHub.com's production renderer beyond the github/markup library.
- GitLab's exact extension list for rendering Markdown files was not extracted.
- The IANA expert-review timeline for vendor-tree registrations was not researched.

---

## 4. Versioning, compatibility and graceful fallback

### Takeaway
Durable formats share five habits:
1. They separate a stable **major** compatibility promise from additive **minor** changes (glTF, nbformat, OpenAPI, SemVer), or they use a versionless living standard with frozen snapshots (WHATWG HTML).
2. They declare what a reader **must** understand versus what it **may** ignore (glTF `extensionsRequired`, JSON Schema `$vocabulary: true/false`, ECMA-376 MCE `MustUnderstand` and `Ignorable`).
3. They **preserve** unknown content (Protobuf, nbformat, MCE application-defined extensions).
4. They render a **fallback**: HTML unknown elements show their children; MCE `AlternateContent` picks a `Fallback`; ODF keeps foreign elements' text; CommonMark viewers show unknown fenced blocks as code.
5. They avoid breaking changes even when nominally allowed: OpenAPI concedes occasional minor-version breaks, and EPUB keeps `version="3.0"` across 3.x.

### Cited Findings

**HTML and the WHATWG Living Standard**
- Living Standards are "continuously updated". "As parts of a standard mature, and implementations ship, the standard can generally not be changed in backwards-incompatible ways without extreme care, and with implementer commitments leading the way". Every commit triggers "a frozen snapshot", kept permanently. — [WHATWG FAQ](https://whatwg.org/faq)
- HTML maps unrecognised element names to `HTMLUnknownElement`, supported in all engines; valid custom element names map to `HTMLElement` instead. Unknown elements still render their content. — [HTML Standard: DOM §3.2.2](https://html.spec.whatwg.org/multipage/dom.html)

**CommonMark**
- CommonMark spec version 0.31.2 is dated 2024-01-28 and licensed CC-BY-SA 4.0. The changelog shows no later spec release as of December 2026; the 0.31.1 and 0.31.2 entries are packaging fixes. — [spec.txt](https://github.com/commonmark/commonmark-spec/blob/master/spec.txt); [changelog](https://github.com/commonmark/commonmark-spec/blob/master/changelog.txt)
- For fenced code blocks, "The first word of the info string is typically used to specify the language… However, this spec does not mandate any particular treatment of the info string". Unknown info strings therefore fall back to a plain code block. — [CommonMark spec §4.5](https://spec.commonmark.org/0.31.2/)
- GitHub renders fenced blocks with the `mermaid`, `geojson`, `topojson` and `stl` info strings as diagrams, maps and 3D models in issues, discussions, PRs, wikis and Markdown files. — [GitHub Docs: Creating diagrams](https://docs.github.com/en/get-started/writing-on-github/working-with-advanced-formatting/creating-diagrams)

**EPUB**
- The `version` attribute "MUST have the value '3.0'". "Updates to this specification do not represent new versions of EPUB 3 (i.e., each new 3.X specification is a continuation of the EPUB 3 format)". The Working Group is "committed to minimizing any changes that would invalidate existing content". — [EPUB 3.3 §5.4](https://www.w3.org/TR/epub-33/)

**ECMA-376 Part 3: Markup Compatibility and Extensibility (MCE)** — all from [Ecma ECMA-376 Part 3, 5th edition (Dec 2015), §7 and §9](https://ecma-international.org/wp-content/uploads/ECMA-376-3_5th_edition_december_2015.zip)
- `mc:Ignorable` lists namespace prefixes a consumer may ignore if it does not understand them.
- `mc:ProcessContent` lists ignorable `prefix:name` or `prefix:*` pairs whose element is removed but whose *content is processed* ("unwrapped").
- `mc:MustUnderstand` lists namespaces that, if not understood, cause the processor to "signal a mismatch".
- `mc:AlternateContent` contains one or more `mc:Choice` elements (each with a `Requires` attribute listing namespaces) and optionally a final `mc:Fallback`.
  - The first `Choice` whose required namespaces are all understood is selected; otherwise the `Fallback` is selected.
  - If nothing is selected, the `AlternateContent` is removed.
- The processing model has three steps:
  1. Mark ignored and unwrapped content.
  2. Select a `Choice` or `Fallback`.
  3. Build the output and check `MustUnderstand`.
- "Application-defined extension elements" are exempt from MCE processing, so that producers can preserve them.
- Processors are conformant if outputs and mismatches are consistent with this abstract model; the steps need not be literally followed.

**ODF**
- "OpenDocument extended documents may contain elements and attributes not defined by the OpenDocument schema" ("foreign elements"). — [ODF 1.3 Part 3 §3.17](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part3-schema/OpenDocument-v1.3-os-part3-schema.html)
  - Inside paragraphs and headings, a foreign element's content "may be interpreted", and the document must be valid "as if the foreign element's start- and end-tags… are removed".
  - Elsewhere, consumers "should not interpret but may preserve" it.
  - An unknown value of a defined attribute falls back to the default or is ignored.
- ODF defines two conformance classes, "conforming" and "extended conforming". — [ODF 1.3 Part 3 §2](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part3-schema/OpenDocument-v1.3-os-part3-schema.html)
  - A producer "shall have a mode of operation where it creates conforming OpenDocument documents".
  - Extended producers "should be accompanied by a document that defines all foreign elements and attributes".
- ODF 1.4, an OASIS Standard since October 2025, is reported to be backward compatible with ODF 1.3. This comes from a search summary of OASIS and press coverage. — [ODF 1.4 Part 1](https://docs.oasis-open.org/office/OpenDocument/v1.4/OpenDocument-v1.4-part1-introduction.html)

**glTF 2.0** — all from [glTF 2.0 spec §3.2, §3.12](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html) and [Specification.adoc](https://github.com/KhronosGroup/glTF/blob/main/specification/2.0/Specification.adoc), except the last bullet
- Updates in "subsequent minor versions… MUST be backward and forward compatible".
  - Forward compatibility means older clients "load such assets while gracefully ignoring any new features they do not understand".
  - "A minor version update MAY introduce new features but MUST NOT change any previously existing behavior. Existing functionality MAY be deprecated in a minor version update, but it MUST NOT be removed".
- `asset.version` is required, as "major.minor". The optional `asset.minVersion` lets assets opt out of default forward compatibility: clients should check `minVersion` first and otherwise the major version of `version`.
- Extensions:
  - All extensions used "MUST be listed in the top-level `extensionsUsed`".
  - Extensions "required to load and/or render an asset MUST be listed in… `extensionsRequired`", which "MUST be a subset of" `extensionsUsed`.
- The registry guidance (this bullet's source is the [glTF Extension Registry README](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)):
  - All KHR extensions are designed "to allow safe fallback consumption in tools that do not recognize an extension".
  - A mesh-compression or new-texture-format extension must be *required* unless a fallback (an uncompressed mesh, or a PNG/JPG) is supplied.
  - Material extensions typically should *not* be required, "because the core glTF material can be considered a valid fallback".
  - Extensions "can't remove existing glTF properties or redefine existing glTF properties to mean something else".

**OpenAPI 3.2.0** — all from [OpenAPI 3.2.0 §4.1 / §5](https://spec.openapis.org/oas/v3.2.0.html)
- OAS is "versioned using a major.minor.patch versioning scheme. The major.minor portion… SHALL designate the OAS feature set. .patch versions address errors… not the feature set". "The patch version SHOULD NOT be considered by tooling".
- Deprecated fields "remain part of the specification" until the next major version. "Occasionally, non-backwards compatible changes may be made in minor versions of the OAS where impact is believed to be low relative to the benefit provided".
- Specification Extensions:
  - Their field names "MUST begin with `x-`"; `x-oai-` and `x-oas-` are reserved.
  - The OAI "maintains several extension registries".
  - "Support for any one extension is OPTIONAL".

**JSON Schema**
- In the 2020-12 core draft, `$schema` is "both used as a JSON Schema dialect identifier" and a meta-schema reference. — [JSON Schema Core 2020-12 §8.1](https://json-schema.org/draft/2020-12/json-schema-core)
  - `$vocabulary` maps vocabulary URIs to booleans. With `true`, "implementations that do not recognize the vocabulary MUST refuse to process any schemas that declare this meta-schema"; with `false`, they "SHOULD proceed".
  - "Unrecognized keywords SHOULD be treated as annotations".
- JSON Schema's move toward a stable spec (blog post, 13 January 2025): "upgrade compatibility is our #1 concern", but without an absolute no-breaking-change guarantee. — [JSON Schema blog: Moving toward a stable spec](https://json-schema.org/blog/posts/stable-json-schema)
  - Properties starting with `x-` are reserved for extra data, and no future keyword will use that prefix.
  - The output format is versioned separately.
- The IETF relationship (blog post, 6 July 2026): all JSON Schema versions so far were published as Internet-Drafts that never became RFCs. A JSON Schema IETF working-group charter has been drafted, and the current draft is "little more than an edit of 2020-12". — [JSON Schema blog: JSON Schema and IETF](https://json-schema.org/blog/posts/ietf-cooperation)

**Protocol Buffers**
- "Proto3 messages preserve unknown fields and include them during parsing and in the serialized output". Removing a field is safe, but its number "must not [be] used again"; use `reserved` or an `OBSOLETE_` prefix. — [protobuf.dev proto3 guide](https://protobuf.dev/programming-guides/proto3/)

**Vega-Lite, nbformat and SemVer**
- Vega-Lite pins its major version through the `$schema` URL ("use https://vega.github.io/schema/vega-lite/v6.json"). Setting it "allows automatic validation and autocomplete". — [Vega-Lite docs: spec](https://vega.github.io/vega-lite/docs/spec.html)
- nbformat versioning: "When backward-compatible changes are made, the notebook format minor version is incremented. When backward-incompatible changes are made, the major version is incremented". — [nbformat](https://nbformat.readthedocs.io/en/latest/format_description.html)
  - Backward-compatible changes include new fields, new cell types and new output types.
  - "New cell or output types will not be rendered in versions that do not recognize them, but they will be preserved".
- SemVer: MAJOR for incompatible API changes, MINOR for backward-compatible functionality, PATCH for backward-compatible fixes. — [semver.org](https://semver.org/)

**Implementation-level stability policy (comrak)**
- Comrak publishes an output-stability policy:
  - **Patch releases** change output only for bugs.
  - **Minor releases** may add output from new options or a new CommonMark version.
  - **Major releases** cover anything else, including changed spec examples.
  - Its CommonMark output "is promised to re-parse to the same AST". — [comrak README: Stability guarantees](https://github.com/kivikakk/comrak)

### Inferences
- **Version field:** a Tavola format version could follow glTF: a required `major.minor` with optional `minVersion`, and minor versions both backward and forward compatible. That pairs naturally with Zipdown's separation of format version from spec-document version.
- **Required vs optional extensions:** a document-level declaration of used and required extensions directly supports "graceful fallback". This is equivalent to glTF's `extensionsUsed`/`extensionsRequired`, JSON Schema's `$vocabulary` booleans and MCE's `Ignorable` vs `MustUnderstand`. A viewer lacking an optional extension shows a placeholder; lacking a required one, it shows an explicit "cannot render" notice.
- **Default posture:** glTF's guidance that most extensions should be optional, because core provides a valid fallback, argues for making nearly all Tavola components optional. Each would carry author-supplied fallback content (alt text, a data table, a caption), in the spirit of MCE `AlternateContent`/`Fallback` and HTML unknown-element content rendering.
- **Fenced blocks:** using fenced code blocks with an info string for components gives free degradation in every CommonMark viewer (shown as code) and matches the GitHub `mermaid` precedent. However, "shown as raw code" is a weaker fallback than a readable placeholder, so Tavola viewers need their own placeholder rule.
- **Round-tripping:** editors and agents should preserve unknown blocks and keys (Protobuf, nbformat, MCE application-defined extensions, TextBundle app metadata) so that a round-trip through an older tool does not destroy newer content.

### Gaps
- No primary source was found for a CommonMark 1.0 timeline or for CommonMark's formal process for adding features.
- Kubernetes-style formal deprecation windows were not researched.
- Not verified: whether the JSON Schema next release (post-2020-12) has a published date or version label as of December 2026.

---

## 5. Extension identity, distribution and integrity

### Takeaway
Three naming models dominate:
- **Reverse-DNS:** Apple UTIs, TextBundle app keys.
- **URL/namespace:** XML namespaces in MCE and ODF, JSON Schema vocabulary URIs.
- **Short registered prefixes:** glTF `KHR_`/`EXT_`/vendor, with 81 vendor prefixes registered by GitHub issue; OpenAPI `x-`; Typst `@namespace/name:version`.

Trust is increasingly provided by:
- registry signing (VS Code Marketplace, Grafana);
- provenance attestations on Sigstore transparency logs (npm, PyPI);
- checksum databases (Go).

Browser extension stores have banned remotely hosted code outright. For WebAssembly components, Bytecode Alliance work moved from the bespoke warg registry to OCI registries (`wkg`).

### Cited Findings

**Naming and namespacing**
- **glTF extension naming:**
  - Names "MUST begin with an UPPERCASE prefix, followed by an underscore" and use lowercase snake case, ideally `<PREFIX>_<scope>_<feature>`.
  - `KHR` is reserved for ratified or intended-to-be-ratified Khronos extensions; `EXT` is for multi-vendor extensions.
  - "Any vendor, not just Khronos members, can request an extension prefix by submitting an issue on GitHub".
  — [glTF Extension Registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md); [Prefixes.md](https://github.com/KhronosGroup/glTF/blob/main/extensions/Prefixes.md)
- The glTF prefix registry lists 81 registered vendor prefixes (for example `ADOBE`, `AMZN`, `BENTLEY`) as of 10 December 2026. — [Prefixes.md](https://github.com/KhronosGroup/glTF/blob/main/extensions/Prefixes.md)
- glTF ratification and IP:
  - The ratified list has 25 `KHR_` extensions plus 3 `EXT_` extensions that were later ratified.
  - Ratified KHR extensions "are covered by the Khronos IP framework"; multi-vendor EXT extensions "typically not"; vendor extensions "not covered".
  - Archived extensions are "no longer recommended for creating new files".
  — [glTF Extension Registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)
- **glTF extension lifecycle:**
  1. Proposal
  2. Initial Draft
  3. Review Draft, which needs at least one third-party implementation
  4. Release Candidate, incorporated into the Khronos Sample Viewer and Asset Validator, with a public review period
  5. Ratified by the Khronos Board
  — [glTF Extension Registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)
- glTF also offers `extras` for free-form application data, separate from extensions. — [glTF spec §3.13](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html)
- **Reverse-DNS:** TextBundle keys app-specific metadata by application bundle identifier (for example `com.example.myapp`). Its own UTIs are reverse-DNS (`org.textbundle.package`). — [TextBundle spec](https://textbundle.org/spec/)
- **URL-based:** `$vocabulary` property names "MUST be URIs". "The URI MAY be a URL, but the nature of the retrievable resource is currently undefined". — [JSON Schema Core 2020-12 §8.1.2](https://json-schema.org/draft/2020-12/json-schema-core)
- **URL-based:** MCE namespaces are URIs such as `http://schemas.openxmlformats.org/markup-compatibility/2006`. — [ECMA-376 Part 3](https://ecma-international.org/publications-and-standards/standards/ecma-376/)
- **Registry plus pinning in the document:** Typst imports `@preview/{name}:{version}`, and the full version is mandatory. For now the only namespace is `preview`, and local namespaces are supported. — [typst/packages](https://github.com/typst/packages); [packages docs](https://github.com/typst/packages/blob/main/docs/README.md)

**Distribution, signing and provenance**
- **npm provenance:**
  - A package published with provenance "is signed by Sigstore public good servers and logged in a public transparency ledger".
  - It requires building on a supported cloud CI/CD provider (GitHub Actions or GitLab CI/CD).
  - npm also documents "Trusted publishing with OIDC".
  — [npm Docs: Generating provenance statements](https://docs.npmjs.com/generating-provenance-statements)
- **PyPI attestations:** PyPI implements digital attestations (PEP 740). They "bind each release distribution… to a strong cryptographic digest of its contents", including publish attestations for Trusted Publishers and SLSA provenance, using the in-toto attestation framework. — [PyPI Docs: Attestations](https://docs.pypi.org/attestations/)
- **Go modules:** after downloading a module, "the go command computes a cryptographic hash and checks that it matches a hash in the main module's go.sum file. If the hash is not present in go.sum… the go command retrieves it from the checksum database". A version "identifies an immutable snapshot of a module". — [Go Modules Reference](https://go.dev/ref/mod)
- **VS Code Marketplace:**
  - "The Visual Studio Marketplace signs all extensions when they are published. VS Code verifies this signature when you install an extension".
  - Since VS Code 1.97, installing from a new third-party publisher prompts the user to trust the publisher.
  - "Extensions have the same permissions as VS Code itself" — they are not sandboxed.
  — [VS Code: Extension Marketplace](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace)
- **Grafana plugins:**
  - Grafana checks plugin signatures at load. Unsigned plugins are not loaded by default (an administrator can override) and are not supported in Grafana Cloud.
  - Public plugins get Community, Commercial or Marketplace signature levels after Grafana review. Private signatures are self-signed for specific instance URLs.
  - Grafana also offers a "Plugins Frontend Sandbox".
  This item comes partly from a search summary. — [Grafana plugin signatures](https://grafana.com/docs/grafana/latest/administration/plugin-management/plugin-sign/); [Signature levels](https://grafana.com/docs/learning-hub/plugin-development/03-publish-to-the-catalog/04-signature-levels/); [Plugin management](https://grafana.com/docs/grafana/latest/administration/plugin-management/)
- **Chrome Web Store:** under Manifest V3, "Remotely hosted code" ("anything that is executed by the browser that is loaded from someplace other than the extension's own files. Things like JavaScript and WASM. It does not include data or things like JSON or CSS") is no longer allowed. Extensions "need to bundle all code they are using inside the extension itself". — [Chrome for Developers: Remotely hosted code](https://developer.chrome.com/docs/extensions/develop/migrate/remote-hosted-code)
- **SRI** provides hash pinning for fetched resources (sha256, sha384, sha512). — [SRI](https://www.w3.org/TR/sri-2/)
- **Zipdown signatures:** a Zipdown file "MAY carry one signature, in its header", an Ed25519 signature over the header, the index and the epilogue. — [Zipdown §16](https://zd.treeflow.ai/spec/)

**WebAssembly component registries**
- The warg (WebAssembly Registry) repository "is no longer being actively developed by Bytecode Alliance members. Work on an OCI-based registry system continues in the bytecodealliance/wasm-pkg-tools repository". — [bytecodealliance/registry](https://github.com/bytecodealliance/registry)
- `wkg` (wasm-pkg-tools) fetches and publishes Wasm components and WIT packages to OCI registries. It can pin "an exact immutable artifact" by digest, for example `wkg oci pull ghcr.io/webassembly/wasi/http@sha256:…`. — [bytecodealliance/wasm-pkg-tools](https://github.com/bytecodealliance/wasm-pkg-tools)

**Offline availability**
- Typst: "Importing a cached package does not result in network access". — [typst/packages](https://github.com/typst/packages)
- Zipdown: viewers "bundle a versioned copy of each list. They never fetch a list while showing a file, because that would be a remote load". — [Zipdown §21](https://zd.treeflow.ai/spec/)

### Inferences
- **Naming:** a short, uppercase vendor prefix registry (glTF style) is the most agent-friendly naming scheme, being short, greppable and unambiguous. It can be combined with:
  - reverse-DNS for unregistered or private extensions (as TextBundle does);
  - in-document version pinning (Typst's `@ns/name:version`).
- **Integrity:** an integrity hash for each pinned extension version (go.sum and SRI style) would let viewers verify that a locally cached extension matches what the author tested. Distribution could reuse OCI registries (as `wkg` does for Wasm) rather than a bespoke registry, given warg's abandonment.
- **No runtime fetch:** Chrome's ban on remotely hosted code and Typst/Zipdown's no-fetch-at-render rules support a Tavola rule that viewers never download extension code while rendering a document. Extensions would be installed ahead of time (signed and verified) or bundled with the viewer.
- **Sandboxing:** VS Code shows signing alone does not equal safety ("same permissions as VS Code"). Tavola's sandboxed-extension promise is a different, stronger guarantee than marketplace signing, and needs both.

### Gaps
- The current status of the public wa.dev registry (formerly warg-based) was not verified.
- No primary source was fetched for JSON-LD `@context` namespacing or Java package naming.
- Typst Universe's republish/immutability policy (whether a published version can change) was not found.
- The VS Code verified-publisher (domain verification) mechanics were not extracted.
- npm trusted-publishing GA dates were not extracted.

---

## 6. Conformance suites and conformance levels

### Takeaway
The strongest open formats ship an executable conformance asset alongside the spec:
- **Examples embedded in the spec:** CommonMark's `spec.txt` with 652 examples, dumpable to JSON.
- **Language-agnostic JSON test suites:** the JSON Schema Test Suite, plus the Bowtie meta-harness.
- **Browser-wide shared suites:** Web Platform Tests (html5lib tree-construction tests now live there).
- **A canonical validator plus a sample corpus:** glTF Validator and glTF Sample Assets.

Conformance classes (core vs extended, writer vs reader) and BCP 14 keywords structure the requirements.

### Cited Findings

**Test suites**
- CommonMark: "the spec" plus a runner (`python3 test/spec_tests.py --program $PROG`). `--dump-tests` exports "all the tests in JSON format". — [commonmark-spec README](https://github.com/commonmark/commonmark-spec)
- Comrak advertises "CommonMark: 652/652" against spec 0.31.2 and "GFM: 670/670". — [comrak README](https://github.com/kivikakk/comrak)
- JSON Schema Test Suite: "a set of JSON objects that implementers… can use to test their implementations. It is meant to be language agnostic and should require only a JSON parser". — [JSON-Schema-Test-Suite](https://github.com/json-schema-org/JSON-Schema-Test-Suite)
  - The recommended workflow is to vendor it as a git submodule or subtree; "The `main` branch is always stable".
  - It has Validation and Annotations suites, governed by the JSON Schema steering committee.
- Bowtie is "a meta-validator… it coordinates executing other validator implementations, collecting and reporting on their results". — [Bowtie](https://github.com/bowtie-json-schema/bowtie)
- A 2026 Google Summer of Code project "put every format keyword value against the RFC it's supposed to follow". It produced "130 merged pull requests" and reported what was wrong in "real validators" (blog post, 24 August 2026). — [JSON Schema blog](https://json-schema.org/blog)
- html5lib-tests: "The HTML parser tree construction tests are now solely maintained on web-platform-tests". — [html5lib-tests](https://github.com/html5lib/html5lib-tests)
- WPT "is a cross-browser test suite", with results archived at wpt.fyi and a live deployment at wpt.live. — [web-platform-tests](https://github.com/web-platform-tests/wpt)
- glTF Validator validates assets against glTF 2.0 and "writes a validation report (in JSON-format)". — [glTF-Validator](https://github.com/KhronosGroup/glTF-Validator)
  - It ships as an npm package and a drag-and-drop web tool, with a third-party NuGet package.
  - It is built with the Dart SDK.
- glTF Sample Assets is a CI-validated corpus with a browsing site. — [glTF-Sample-Assets](https://github.com/KhronosGroup/glTF-Sample-Assets)
- glTF extensions reaching Release Candidate must be supported by the Sample Viewer and the Asset Validator. — [glTF Extension Registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)

**Conformance language and classes**
- RFC 8174 (BCP 14 update): the key words "have the meanings specified herein only when they are in all capitals", and "normative text does not require the use of these key words". — [RFC 8174](https://www.rfc-editor.org/rfc/rfc8174)
- ODF conformance:
  - Classes are "conforming" vs "extended conforming", plus per-document-type conformance (text, spreadsheet, and so on).
  - Producer, extended producer and consumer each have their own requirements; consumers "need not interpret the semantics of all elements".
  — [ODF 1.3 Part 3 §2](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part3-schema/OpenDocument-v1.3-os-part3-schema.html)
- EPUB splits requirements between "EPUB creators" (for example, mimetype rules) and reading systems. — [EPUB 3.3](https://www.w3.org/TR/epub-33/)
- MCE defines conformance by *observable equivalence* with an abstract processing model: "MCE processors are conformant as long as output documents created and mismatches signaled… are consistent". — [ECMA-376 Part 3 §9.1](https://ecma-international.org/publications-and-standards/standards/ecma-376/)
- Zipdown imposes renderer conformance rules ("Showing means verifying"). Tools that never show content, such as indexers, "MAY skip verification". — [Zipdown §20](https://zd.treeflow.ai/spec/)

### Inferences
- **A three-part conformance kit** for Tavola would map directly onto the requirement "Check before sharing… plain-language feedback":
  - a spec with embedded, machine-extractable examples (CommonMark style);
  - a separate JSON test repository consumed as a submodule by the Go, TypeScript and Python implementations (JSON Schema Test Suite style);
  - a reference validator emitting a JSON report (glTF Validator style).
- **Cross-implementation dashboard:** a Bowtie- or wpt.fyi-style dashboard across implementations is cheap to add once tests are JSON. It makes consistency drift visible.
- **Conformance classes:** for example "Tavola Core" (Markdown plus v1 blocks) vs "Tavola Extended" (with extensions), following ODF's rule that producers must be able to emit strictly core documents. Separate reader (viewer) and writer (agent/editor) requirements, as EPUB does, would make "predictable for agents" testable.

### Gaps
- No data was gathered on how many CommonMark implementations pass 100% of the spec examples, beyond comrak's badge.
- Bowtie compliance percentages per JSON Schema implementation were not extracted.
- The Interop project (cross-browser focus areas) was not researched.

---

## 7. Reference implementation strategy across languages (Go, TypeScript, Python)

### Takeaway
Two strategies have strong precedent:
1. **One core, many bindings.** The core is usually Rust or C, reaching TypeScript through Wasm and Python through PyO3. Examples: comrak (Ruby, Elixir, Python, Wasm bindings; used by GitLab), tree-sitter (C core, Wasm, Go via cgo), vl-convert (Rust embedding the official JS libraries, exposed to Python), and swc and typst.ts (Wasm in the browser).
2. **Independent implementations per language, held together by a shared test suite.** Examples: CommonMark (C and JS reference implementations plus many third-party ones) and JSON Schema (many validators measured by Bowtie). This has documented consistency drift.

For Go there are two routes to a Wasm or C core: wazero (pure Go, no cgo) or cgo. Tooling for JS-only renderers (Mermaid) from non-JS languages needs a headless browser.

### Cited Findings

**CommonMark**
- CommonMark has "a spec and BSD-licensed reference implementations in C and JavaScript" (cmark and commonmark.js), plus "a list of third-party libraries in a dozen different languages". — [commonmark-spec README](https://github.com/commonmark/commonmark-spec)

**Comrak (Rust core with bindings)**
- Bindings:
  - Ruby: Commonmarker, built with Magnus/rb-sys.
  - Elixir: MDEx, built with Rustler.
  - Python: `comrak` on PyPI, built with PyO3, "benchmarked at 15-60x faster than pure Python alternatives".
  - TypeScript/JavaScript: `comrak` and `comrak-wasm` on npm, built with WebAssembly.
  — [comrak README: Bindings](https://github.com/kivikakk/comrak)
- Users: crates.io, docs.rs, lib.rs, GitLab, Deno and Reddit (a fork). — [comrak README: Users](https://github.com/kivikakk/comrak)
- Comrak notes that "`cmark-gfm` no longer appears to be under active maintenance". It says it "increasingly opted to fix such bugs, rather than maintain upstream compatibility at all costs". — [comrak README](https://github.com/kivikakk/comrak)
- github/markup renders Markdown with CommonMarker 0.x or 2.x. Comrak describes Commonmarker as Ruby bindings for comrak. — [github/markup README](https://github.com/github/markup); [comrak README](https://github.com/kivikakk/comrak)

**Other single-core-with-bindings examples**
- tree-sitter: the web package `web-tree-sitter` provides "WebAssembly bindings to the Tree-sitter parsing library". The Go bindings use cgo: "Due to bugs with `runtime.SetFinalizer` and CGO, you must always call `Close`". — [web-tree-sitter README](https://github.com/tree-sitter/tree-sitter/blob/master/lib/binding_web/README.md); [go-tree-sitter](https://github.com/tree-sitter/go-tree-sitter)
- Typst: the Typst repository "contains the Typst compiler and its CLI" under Apache-2.0. The third-party typst.ts project wraps it for browsers and JS, with npm packages for core, React and Angular. — [typst/typst](https://github.com/typst/typst); [typst.ts](https://github.com/Myriad-Dreamin/typst.ts)
- swc: `@swc/wasm-web` "allows you to synchronously transform code inside the browser using WebAssembly". — [swc docs: Wasm](https://swc.rs/docs/usage/wasm)
- vl-convert: VlConvert is available "as the vl-convert-rs Rust library, the vl-convert command-line interface and HTTP server, the vl-convert-python Python package". It "embeds the official Vega and Vega-Lite JavaScript libraries, so conversions do not require a browser or Node.js". — [vl-convert README](https://github.com/vega/vl-convert)
- wazero: "a WebAssembly Core Specification 1.0 and 2.0 compliant runtime written in Go. It has zero dependencies, and doesn't rely on CGO". — [wazero README](https://github.com/tetratelabs/wazero)
- mermaid-cli: renders Mermaid using a Chromium browser; its documentation includes "How to setup up mermaid to use already installed chromium". — [mermaid-cli README](https://github.com/mermaid-js/mermaid-cli)

**Shared-suite and single-implementation examples**
- JSON Schema relies on many independent implementations validated against a shared suite. The Bowtie harness and the 2026 format-keyword audit ("130 merged pull requests"; problems "in how many real validators") show that drift persists despite the shared suite. — [Bowtie](https://github.com/bowtie-json-schema/bowtie); [JSON Schema blog](https://json-schema.org/blog)
- The glTF Validator is a single canonical implementation (Dart, shipped to npm) that every ecosystem uses. — [glTF-Validator](https://github.com/KhronosGroup/glTF-Validator)
- Zipdown's reference implementations are in C, PHP and Java, which are independent implementations. — [Zipdown §22](https://zd.treeflow.ai/spec/)

### Inferences
- **Single core.** For a team that writes Go, TypeScript and Python, there are two plausible single-core paths:
  - **(i)** A core written in Rust or C. This adds a language the team does not use, but gets mature bindings: Wasm for TypeScript, PyO3 for Python, and wazero or cgo for Go.
  - **(ii)** A core written in TypeScript, embedded elsewhere through a JS engine (vl-convert's approach) or Wasm. This keeps the team's languages but puts a JS runtime into Go and Python tooling.
- **Independent implementations.** Separate Go, TypeScript and Python implementations, held together by a JSON test suite, are viable for the *parser/validator* (a small, specified grammar). They are much costlier for *renderers*: charts and diagrams depend on JS libraries, as Mermaid's Chromium dependency illustrates.
- **Hybrid.** Implement the parser and validator per language against shared tests, and implement rendering once (TypeScript, in the viewer). This is consistent with where the evidence shows drift (semantic edge cases) and where it shows heavy dependencies (rendering).
- **Maintenance risk.** The cmark-gfm maintenance decline shows that a reference implementation can stagnate while forks diverge. Funding and owning one reference implementation per language is a governance commitment, not just an engineering choice.

### Gaps
- No quantitative maintenance-cost studies were found comparing "one core plus bindings" with "N independent implementations".
- Go's native Wasm target or TinyGo as a way to ship a Go core to the browser was not researched.
- Biome's Wasm distribution was not checked.
- Whether a Python binding for Typst exists (for example typst-py) was not verified.

---

## 8. Governance, licensing, patents and trademarks

### Takeaway
Governance options range from:
- an informal single-maintainer spec (CommonMark; Markdown itself has no governing body);
- vendor-led open formats under permissive licences (Markdoc, MDX, JSON Canvas, Typst, Zipdown);
- lightweight hosted consortia (W3C Community Groups; the Linux Foundation's JDF, which hosts C2PA, Lottie and, as of 2026, a "DocLang Specification");
- full standards bodies (W3C WGs, WHATWG, IETF, OASIS, Ecma, Khronos), some of which feed ISO.

Common licensing patterns:
- **Spec text:** CC BY 4.0 (WHATWG, C2PA) or CC BY-SA 4.0 (CommonMark), or the W3C Software and Document License.
- **Patents:** W3C-style royalty-free commitments or OWFa 1.0.
- **Code:** MIT or Apache-2.0.

Name control matters: Gruber's objection forced "Standard Markdown" to rename.

### Cited Findings

**W3C**
- W3C Community Groups:
  - "Anyone may participate", "No Membership is required", "No charter is required".
  - They have IPR policies (Contributor License Agreement and Final Specification Agreement) designed toward "Royalty-Free licensing commitments".
  - "Community Groups do not create W3C standards"; successful work may transition to a Working Group.
  — [W3C Community and Business Groups](https://www.w3.org/community/about/)
- The W3C Software and Document License (2023) grants "Permission to copy, modify, and distribute this work, with or without modification, for any purpose and without fee or royalty", provided notices are included. — [W3C Software and Document License](https://www.w3.org/copyright/software-license-2023/)

**WHATWG**
- WHATWG Living Standards are licensed under CC BY 4.0. "Roughly every six months, a Living Standard is 'snapshotted' to create a Review Draft suitable for patent review". — [WHATWG FAQ](https://whatwg.org/faq)

**Open Web Foundation**
- The Open Web Foundation Final Specification Agreement (OWFa 1.0) grants:
  - a "perpetual… worldwide, non-exclusive, no-charge, royalty-free, copyright license", including derivative works, with attribution of spec name and version;
  - an irrevocable patent non-assert for Permitted Uses, with defensive termination.
  — [OWFa 1.0](https://www.openwebfoundation.org/the-agreements/the-owf-1-0-agreements-granted-claims/owfa-1-0)

**Linux Foundation and JDF**
- Joint Development Foundation Projects offers "rapid-start, out-of-the box materials to create custom-branded non-profit technology consortia":
  - a 501(c)(6) structure and "check-the-box options for standard IP modes";
  - "multiple pathways for specification advancement to international Standards Development Organizations".
  — [JDF](https://jointdevelopment.org/)
- JDF's listed projects include:
  - C2PA ("Open, royalty‑free standard embedding verifiable provenance metadata in media");
  - the Lottie Animation Community;
  - FinOps FOCUS;
  - a "DocLang Specification" that "Defines a structured, machine-readable format for documents of any type".
  — [JDF](https://jointdevelopment.org/)
- C2PA: the specification "is licensed under a Creative Commons Attribution 4.0 International License". Its patent policy is "W3C's Patent Mode (2004)", with an exclusion-notice procedure before approval. — [C2PA Specification 2.2](https://spec.c2pa.org/specifications/specifications/2.2/specs/C2PA_Specification.html)
- OpenAPI governance:
  - The OpenAPI Specification is "a project of the OpenAPI Initiative (OAI), under the auspices of the Linux Foundation".
  - The Technical Steering Committee is "self-organizing"; its members are the maintainers who approve spec changes.
  - Nominees fail if opposed by more than 25% of voting members and serve a 6-month provisional period; removal needs a 66% vote.
  - A Liaison represents the TSC to the Business Governing Board.
  — [OAI GOVERNANCE.md](https://github.com/OAI/OpenAPI-Specification/blob/main/GOVERNANCE.md)
- OAI governance pages assign trademark matters (creating and maintaining OAI trademarks, usage terms, certification) to the Business Governance Board. This comes from a search summary of openapis.org. — [OAI governance](https://www.openapis.org/participatehow-to-contribute/governance)
- OpenAPI's origin: SmartBear donated the Swagger specification, and the OpenAPI Specification is "semantically identical to the specification formerly known as the Swagger 2.0 specification". This comes from a search summary of the Linux Foundation press release. — [LF press release (2015)](https://www.linuxfoundation.org/press/press-release/new-collaborative-project-to-extend-swagger-specification-for-building-connected-applications-and-services)

**Khronos, OASIS and Ecma**
- glTF 2.0 "was released as the ISO/IEC 12113:2022 International standard". — [Khronos glTF](https://www.khronos.org/gltf/)
- Khronos members "submit an extension for ratification, which is then voted on by the Khronos Board of Promoters". — [glTF Extension Registry](https://github.com/KhronosGroup/glTF/blob/main/extensions/README.md)
- ODF reached ISO/IEC approval in 2006, per the title of the ISO news item seen in search results; the page was not fetched. — [ISO news 2006](https://www.iso.org/news/2006/05/Ref1004.html)
- ODF 1.4 was approved by OASIS in 2025 (see section 1). ECMA-376 is published as an Ecma multi-part standard with dated editions. — [Ecma ECMA-376](https://ecma-international.org/publications-and-standards/standards/ecma-376/)

**IETF and IANA**
- Standards-tree media types require IETF consensus or a recognised SDO. Vendor-tree types belong to the vendor. — [RFC 6838](https://www.rfc-editor.org/rfc/rfc6838)
- RFC 7763's change controller is an individual (Sean Leonard). — [RFC 7763](https://www.rfc-editor.org/rfc/rfc7763)
- JSON Schema never obtained an RFC and is (as of July 2026) exploring an IETF working group. — [JSON Schema blog](https://json-schema.org/blog/posts/ietf-cooperation)

**Informal and vendor-led formats**
- CommonMark's spec is authored by John MacFarlane under CC-BY-SA 4.0, with BSD-licensed reference implementations. — [spec.txt](https://github.com/commonmark/commonmark-spec/blob/master/spec.txt); [README](https://github.com/commonmark/commonmark-spec)
- The 2014 naming dispute: John Gruber called the name "Standard Markdown" "infuriating" and asked the project to rename, shut down the standardmarkdown.com domain and apologise. The project became "Common Markdown" (later CommonMark). — [Coding Horror, 4 Sep 2014](https://blog.codinghorror.com/standard-markdown-is-now-common-markdown/)
- The IANA Markdown Variants registry reserves "Standard", "Common" and "Markdown" as variant names. — [IANA Markdown Variants](https://www.iana.org/assignments/markdown-variants/markdown-variants.xhtml)
- Vendor-led formats and their licences:
  - Markdoc: MIT (© 2021– Stripe, Inc.); "a Markdown-based document format and a framework for content publishing" with its own tag-syntax spec. — [markdoc LICENSE](https://github.com/markdoc/markdoc/blob/main/LICENSE); [Markdoc spec](https://markdoc.dev/spec)
  - MDX: MIT (© 2017 Compositor and Vercel, Inc.). — [mdx license](https://github.com/mdx-js/mdx/blob/main/license)
  - JSON Canvas: MIT (© 2024 Obsidian.md). — [jsoncanvas LICENSE](https://github.com/obsidianmd/jsoncanvas/blob/main/LICENSE)
  - Typst compiler: Apache-2.0. — [typst/typst](https://github.com/typst/typst)
  - Zipdown: "Anyone may implement this specification, in any software, free or paid, without asking and without paying". It is aiming for an Independent Submission RFC. — [Zipdown](https://zd.treeflow.ai/spec/)
- TextBundle presents textbundle.org as "a community site for the development of the TextBundle standard". — [textbundle.org](https://textbundle.org/spec/)

### Inferences
- **Path from vendor-led to standard:** the vendor-led-then-hosted path is well trodden.
  - Swagger moved to OAI/LF.
  - Lottie and C2PA moved to JDF.
  - glTF went from Khronos to ISO, and ODF from OASIS to ISO.
  - JDF and W3C CGs are the lowest-friction neutral homes: no fee (W3C CG) or a custom consortium (JDF). Both offer royalty-free IP frameworks and routes to formal standards.
- **Licence pattern:** an open-format licence pattern compatible with these homes would be:
  - the spec under CC BY 4.0 or the W3C SW&D licence;
  - patent commitments via OWFa 1.0 or W3C-style royalty-free terms;
  - reference code under MIT or Apache-2.0.
- **Name protection:** the CommonMark episode shows that the format's name is the main lever a steward has over forks and "flavours" when the spec licence is permissive. A published trademark and naming policy for "Tavola", including what "Tavola-compatible" may claim, is the analogue of the OAI board's trademark role.

### Gaps
- No primary source was fetched for the W3C Patent Policy text, the IETF IPR rules (BCP 78/79) or the OASIS IPR modes.
- Trademark ownership of "EPUB" and "glTF", and their trademark-use guidelines, were not verified.
- What the JDF "DocLang Specification" is (its sponsors, scope, relation to agent-era documents) was not researched beyond the one-line JDF description. It may be a relevant neighbour.
- The OAI charter's trademark clauses were seen only through search summaries.

---

## 9. Implications for Tavola

### Takeaway
The evidence favours keeping Tavola's canonical form a single UTF-8 Markdown-compatible text file, with optional, hash-verified embedded assets placed outside the readable body (precedent: Zipdown, Jupyter attachments). An optional folder or ZIP form would serve large assets (precedent: TextBundle, EPUB/ODF conventions).

Identification options are cheap and layered:
- a `text/markdown` `variant=tavola` registration (first-come-first-served);
- a compound `.tav.md` extension that inherits Markdown handling in GitHub, VS Code and Obsidian;
- a first-line or front-matter version key;
- a UTI conforming to the new system Markdown type.

Compatibility and graceful fallback map onto proven mechanisms:
- glTF-style version and minVersion rules;
- used vs required extension lists;
- preserve-unknown behaviour;
- fallback content.

Final choices are left to the architecture phase.

### Cited Findings
- Precedents for each implication: Zipdown is a single text file with base64 assets after the body, an index of SHA-256 hashes, `variant=zipdown`, and plain CommonMark readability — [Zipdown](https://zd.treeflow.ai/spec/). Jupyter attachments — [nbformat](https://nbformat.readthedocs.io/en/latest/format_description.html). TextBundle `assets/` — [TextBundle](https://textbundle.org/spec/). EPUB/ODF mimetype-first ZIP — [EPUB 3.3](https://www.w3.org/TR/epub-33/), [ODF 1.3 Part 2](https://docs.oasis-open.org/office/OpenDocument/v1.3/os/part2-packages/OpenDocument-v1.3-os-part2-packages.html).
- Variant registration is first-come-first-served with minimal documentation — [IANA Markdown Variants](https://www.iana.org/assignments/markdown-variants/markdown-variants.xhtml). No `+markdown` suffix exists — [IANA suffix registry](https://www.iana.org/assignments/media-type-structured-suffix/media-type-structured-suffix.xhtml).
- `.tav`/`.tavola` have no fileinfo entries, while `.tvl` = TurboTax — [fileinfo .tvl](https://fileinfo.com/extension/tvl). VS Code uses longest-extension match — [VS Code source](https://github.com/microsoft/vscode/blob/main/src/vs/editor/common/services/languagesAssociations.ts). Linguist supports multi-dot extensions and per-extension lookup — [Linguist](https://github.com/github-linguist/linguist/blob/main/lib/linguist/language.rb).
- Versioning and fallback precedents are glTF (version, minVersion, extensionsUsed and extensionsRequired), MCE (Ignorable, ProcessContent, MustUnderstand, AlternateContent and Fallback), JSON Schema `$vocabulary` booleans and nbformat preserve-unknown. — [glTF spec](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html); [ECMA-376 Part 3](https://ecma-international.org/publications-and-standards/standards/ecma-376/); [JSON Schema Core](https://json-schema.org/draft/2020-12/json-schema-core); [nbformat](https://nbformat.readthedocs.io/en/latest/format_description.html)

### Inferences

**1. Packaging options to evaluate.** These are not mutually exclusive.
- **A. Single file (canonical).**
  - Front matter carries the format version, the used and required extension lists, and asset index hashes.
  - Then comes the Markdown body.
  - Then, optionally, an "appendix" of base64 asset blocks. They would be placed so that plain CommonMark viewers render them harmlessly, for example inside an HTML comment as Zipdown does, or in a final fenced block. Each block would have path, size, line range and SHA-256 recorded.
  - This maximises self-containment, single-attachment e-mail and agent editability: agents edit the body and never touch the blobs.
  - The cost is base64 overhead (+33%, per glTF) and noisy diffs when assets change.
- **B. Folder bundle** (TextBundle-like: a `doc.tav.md` plus `assets/`), with identical reference syntax.
  - This gives the best git behaviour for large or binary assets.
- **C. ZIP transport** (for example `.tavz`), following EPUB/ODF conventions: `mimetype` stored first with no extra field; stored or Deflate only; UTF-8 names; EPUB-style name rules.
  - Readers must apply mandatory defences: reject `..` and absolute paths, case-folding collisions, ZIP encryption and overlapping entries, and cap expansion ratio and size (zip bomb, zip slip).

**2. Asset rules.**
- Raster formats: PNG, JPEG, WebP and AVIF, with fallbacks as MDN advises; JPEG XL is not yet universal.
- SVG is allowed only as an image (SVG 2 secure modes) or validated against an SVG Native-like profile, and never inlined.
- Assets are served from an opaque or isolated origin, with CSP listing `data:`/`blob:` explicitly (CSP3).
- Hashes are verified before display, and nothing is loaded remotely (Zipdown §20 is a ready checklist).

**3. Identification bundle.**
- Register `variant=tavola` in the Markdown Variants registry (FCFS). Optionally register `text/vnd.tavola`, or `application/vnd.tavola+zip` for option C.
- Prefer a compound `*.tav.md` extension if the goal is "any Markdown file is valid Tavola" and default rendering on GitHub, GitLab and Obsidian. Prefer `.tav` only if distinct OS-level association matters more than default Markdown tooling. Avoid `.tvl`.
- Make a first-line or front-matter key the detection signature, since RFC 7763 says "Magic number(s): None".
- Apple: declare a Tavola UTI conforming to `net.daringfireball.markdown`.
- Windows: register a ProgID with `Content Type` and `PerceivedType=text`.

**4. Compatibility contract.**
- Use a format `major.minor` (plus optional `minVersion`) separate from the spec-document version.
- Minor versions are additive, and backward and forward compatible; nothing is removed in a minor version (glTF).
- Deprecations last until the next major version (OpenAPI).
- Readers preserve unknown blocks and keys (Protobuf, nbformat).
- Extensions are declared as `used` vs `required`, and nearly all components should be optional with author-supplied fallback content (glTF guidance; MCE Fallback).
- Fenced-block syntax gives automatic code-block degradation in non-Tavola Markdown viewers (CommonMark info-string rule; GitHub mermaid precedent).

**5. Extension identity and integrity.**
- Names: a short registered-prefix scheme (glTF style `VENDOR_name`, or Typst style `@ns/name`) plus a version pin in the document, and optionally an integrity hash (go.sum or SRI style).
- Viewers install signed extensions ahead of time and never fetch code at render time (Chrome's ban on remotely hosted code; Typst cache).
- Distribution could reuse OCI registries for Wasm components (`wkg`) rather than warg, which is no longer actively developed.
- Provenance could follow Sigstore-based npm and PyPI attestations.
- Lifecycle states could mirror glTF: proposal → draft → release candidate (needs validator plus reference viewer support) → ratified, with an archived state.

**6. Conformance kit.**
- A spec with extractable examples (CommonMark).
- A language-agnostic JSON test repository consumed by Go, TypeScript and Python (JSON Schema Test Suite).
- A reference validator with a JSON report, which powers "Check before sharing" (glTF Validator).
- A sample corpus (glTF Sample Assets).
- A cross-implementation results page (Bowtie, wpt.fyi).
- Conformance classes such as Core vs Extended and Reader vs Writer, with BCP 14 (RFC 8174) keywords.

**7. Implementation strategy.**
- Parser and validator per language, driven by the shared tests; rendering once, in TypeScript, for viewers.
- Alternatively, a single core in TypeScript embedded via a JS runtime (vl-convert precedent), or in Rust/C via Wasm, PyO3 and wazero/cgo. This adds a language the team does not currently use.
- The cmark-gfm stagnation and JSON Schema validator drift are the risks to plan for.

**8. Governance path.**
- Start vendor-led with permissive terms: spec under CC BY 4.0 or W3C SW&D; patent non-assert via OWFa 1.0; code under MIT or Apache-2.0.
- Publish a trademark and naming policy early (the CommonMark lesson).
- Keep an explicit path to a neutral home (W3C Community Group or JDF), and to ISO via that home if needed.
- Use IANA only for identifiers: the variant and media types.

### Gaps
- Whether Tavola should *reuse or align with Zipdown* (same embedding approach, or even the same variant) rather than define its own is a strategic question not answered here. Zipdown is 0.5, single-company and unstable as of November 2026.
- Not measured: actual git diff and repository growth costs of embedded base64 versus sibling binary assets.
- OS-level multi-dot extension handling (macOS, Windows) is unverified.
- The JDF "DocLang Specification" should be investigated as a possible overlapping effort before choosing a governance home.
