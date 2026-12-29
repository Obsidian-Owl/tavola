// Screens for the T1 and T2 builds (FR-010): 1440 and 390 px, light and dark, full page, scale 1.
// Run from /opt/node-tools: NODE_PATH=/opt/node-tools/node_modules node shoot.cjs [B1 B2 ...]
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
const path = require("node:path");

const BENCH = path.join(__dirname, "..");
const briefs = process.argv.slice(2).length > 0 ? process.argv.slice(2) : ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"];
const tiers = (process.env.TIERS ?? "T1,T2").split(",");
const DECK_SLIDES = [1, 5, 7]; // EXP-23: fixed set with the diagram and chart slides (audit note)

async function ready(page) {
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 60000 });
  await page.waitForTimeout(300);
}

/** Stack PNG buffers vertically into one image, through a page (no image library needed). */
async function stack(browser, buffers, width, out, gap, background) {
  const page = await browser.newPage({ viewport: { width, height: 400 }, deviceScaleFactor: 1 });
  const imgs = buffers.map((b) => `<img src="data:image/png;base64,${b.toString("base64")}" style="display:block;width:${width}px;margin:0 0 ${gap}px">`).join("");
  await page.setContent(`<html><body style="margin:0;background:${background}">${imgs}</body></html>`);
  await page.waitForTimeout(200);
  await page.screenshot({ path: out, fullPage: true });
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  for (const brief of briefs) {
    for (const tier of tiers) {
      const file = path.join(BENCH, "builds", brief, tier, "index.html");
      const dir = path.join(BENCH, "builds", brief, tier, "screens");
      fs.mkdirSync(dir, { recursive: true });
      for (const width of [1440, 390]) for (const scheme of ["light", "dark"]) {
        const ctx = await browser.newContext({ viewport: { width, height: width === 1440 ? 900 : 844 }, colorScheme: scheme, deviceScaleFactor: 1 });
        const page = await ctx.newPage();
        const errors = [];
        page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") errors.push(m.text()); });
        page.on("pageerror", (e) => errors.push(String(e)));
        await page.goto(pathToFileURL(file).href);
        await ready(page);
        const out = path.join(dir, `${width}-${scheme}.png`);
        if (brief === "B4") {
          const shots = [];
          if (width === 1440) {
            // Keyboard paging (views-and-deck §8; browser §7 keys): slide 1, then 5, then 7.
            let at = 1;
            for (const k of DECK_SLIDES) {
              while (at < k) { await page.keyboard.press("ArrowRight"); at++; }
              await page.waitForTimeout(250);
              shots.push(await page.screenshot());
            }
          } else {
            for (const k of DECK_SLIDES) shots.push(await page.locator(".tav-slide").nth(k - 1).screenshot());
          }
          const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
          await stack(browser, shots, width, out, width === 1440 ? 0 : 16, bg);
        } else {
          await page.screenshot({ path: out, fullPage: true });
        }
        const info = await page.evaluate(() => window.tavMock);
        console.log(`${brief}/${tier} ${width}-${scheme}: theme ${info?.theme?.name} (${info?.theme?.source}) ${info?.theme?.errors?.length ? info.theme.errors.join("; ") : ""} ${errors.length ? "ERRORS: " + errors.join(" | ").slice(0, 600) : ""}`);
        await ctx.close();
      }
    }
  }
  await browser.close();
})();
