# B5 T0 render: SL-21 standalone viewer

**What:** screenshots of `../T/doc.tavola.md` in the SL-21 standalone viewer. T0 is the baseline viewer: it draws no charts, kpi tiles, diagrams, datasets, layout blocks, deck view or themes yet.

## Inputs

- Viewer: `/mnt/project-files/sl-21/tavola-viewer.html`, sha256 `e27733375aff2580f6cefaf28931a9fc08a2180caf283a1759fee84e196dd36b`. It was copied to `/tmp/exp23/viewer/` and used unchanged.
- Document: `../T/doc.tavola.md`.
- `viewer-page.html` is the DOM after the render (1440 px, light). It is a snapshot for reading, not a working viewer.

## Steps

1. Run Playwright from `/opt/node-tools` (the global `playwright`), with `chromium.launch()` and no options.
2. For each width (1440, 390) and colour scheme (light, dark), open a new context with `viewport {width, height: 900 or 844}`, `colorScheme` and `deviceScaleFactor: 1`.
3. Go to the viewer's `file:` URL. Call `page.getByLabel("Open a file").setInputFiles({name: "doc.tavola.md", mimeType: "text/markdown", buffer})`. This is how the viewer's own tests open a file (`packages/view/test/browser/support/open-viewer.ts` on branch `claude/project-thread-fmbuxg`).
4. Wait for `article.tav-doc` to be visible, then wait 800 ms.
5. Take `page.screenshot({fullPage: true})` to `screens/{width}-{scheme}.png`.

The script:

```js
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
const [viewer, doc, out] = process.argv.slice(2);
(async () => {
  const browser = await chromium.launch();
  const bytes = fs.readFileSync(doc);
  for (const width of [1440, 390]) for (const scheme of ["light", "dark"]) {
    const ctx = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 }, colorScheme: scheme, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(pathToFileURL(viewer).href);
    await page.getByLabel("Open a file").setInputFiles({ name: "doc.tavola.md", mimeType: "text/markdown", buffer: bytes });
    await page.locator("article.tav-doc").waitFor({ state: "visible", timeout: 10000 });
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/${width}-${scheme}.png`, fullPage: true });
    await ctx.close();
  }
  await browser.close();
})();
```

Run it with `node shoot.cjs <viewer.html> ../T/doc.tavola.md screens` from a folder where `require("playwright")` resolves.

## What the viewer did not show

There were no console errors and no status message. The math fence shows as a code block, and inline maths shows as code between dollar signs. 2 charts and the dataset show placeholders. The details label "Data for Figure 1" is dropped and the section shows open. The toc label is dropped. The footnote, bold best values and the right-aligned table show correctly. Theme x-tern is not applied.

**Correction (2026-12-29).** The parent session re-rendered T0 from `main` at 0210572 (same viewer bytes). The labels of `toc` and `details` blocks DO show: each is a bold paragraph, `p.tav-container-label`, at the top of its container. Earlier lines here that say a label is dropped are wrong. Details sections show open, because the viewer draws no layout blocks yet.
