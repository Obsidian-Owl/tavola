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
