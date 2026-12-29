// EXP-23 screens and clips for every build (FR-010), one fixed path for all rungs of a brief.
// Run from /opt/node-tools. Set FONTCONFIG_FILE to tools/reader-fonts/fonts.conf for T rungs.
// Usage: node shoot-all.cjs <viewer.html> <brief> <rung> [<rung> ...]
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
const path = require("node:path");
const BENCH = path.join(__dirname, "..");
const [viewer, brief, ...rungs] = process.argv.slice(2);
const DECK = brief === "B4";
const SLIDES = [1, 5, 7];

function entry(rung) {
  const dir = path.join(BENCH, "builds", brief, rung);
  for (const f of ["dist/index.html", "index.html"]) if (fs.existsSync(path.join(dir, f))) return path.join(dir, f);
  return null;
}

async function open(browser, rung, opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  if (rung === "T0") {
    await page.goto(pathToFileURL(viewer).href);
    const bytes = fs.readFileSync(path.join(BENCH, "builds", brief, "T", "doc.tavola.md"));
    await page.getByLabel("Open a file").setInputFiles({ name: "doc.tavola.md", mimeType: "text/markdown", buffer: bytes });
    await page.locator("article.tav-doc").waitFor({ state: "visible", timeout: 15000 });
  } else {
    await page.goto(pathToFileURL(entry(rung)).href);
    // EXP-23 exploratory rungs X1 and X2 are mock pages too: they set data-ready.
    if (rung.startsWith("T") || rung.startsWith("X")) await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 60000 }).catch(() => {});
  }
  await page.waitForTimeout(1500);
  // Wake scroll-revealed content: step down the page, then back to the top (capture fix, 29 Dec).
  await page.evaluate(async () => {
    const step = Math.max(200, innerHeight * 0.6);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    scrollTo(0, document.documentElement.scrollHeight); await new Promise((r) => setTimeout(r, 400));
    scrollTo(0, 0); await new Promise((r) => setTimeout(r, 400));
  });
  await page.waitForTimeout(800);
  return { ctx, page };
}

async function tryClick(page, text) {
  const loc = page.getByText(text, { exact: false }).first();
  try { await loc.scrollIntoViewIfNeeded({ timeout: 1500 }); await loc.click({ timeout: 1500 }); return true; } catch { return false; }
}

async function appActions(page, log) {
  if (brief === "B7") for (const t of ["Central", "7 days", "Highlands"]) { log.push(`click ${t}: ${await tryClick(page, t)}`); await page.waitForTimeout(2500); }
  if (brief === "B8") {
    const r = page.locator('input[type="range"]').first();
    if (await r.count()) { await r.fill("60").catch(() => {}); log.push("seats 60: true"); } else log.push("seats 60: false");
    await page.waitForTimeout(1500);
    for (const t of ["Yearly", "Save"]) { log.push(`click ${t}: ${await tryClick(page, t)}`); await page.waitForTimeout(1500); }
  }
}

(async () => {
  const browser = await chromium.launch();
  for (const rung of rungs) {
    if (rung !== "T0" && !entry(rung)) { console.log(`${brief}/${rung}: no entry`); continue; }
    const out = path.join(BENCH, "judging", "media", brief, rung);
    fs.mkdirSync(out, { recursive: true });
    // Four screens.
    for (const width of [1440, 390]) for (const scheme of ["light", "dark"]) {
      const { ctx, page } = await open(browser, rung, { viewport: { width, height: width === 1440 ? 900 : 844 }, colorScheme: scheme, deviceScaleFactor: 1, reducedMotion: process.env.REDUCED === "0" ? "no-preference" : "reduce" });
      const file = path.join(out, `${width}-${scheme}.png`);
      if (DECK && !rung.startsWith("T0")) {
        const shots = [];
        for (let k = 1; k <= Math.max(...SLIDES); k++) { if (SLIDES.includes(k)) shots.push(await page.screenshot()); await page.keyboard.press("ArrowRight"); await page.waitForTimeout(700); }
        const p2 = await ctx.newPage();
        await p2.setViewportSize({ width, height: 400 });
        await p2.setContent(`<body style="margin:0">${shots.map((b) => `<img style="display:block;width:${width}px;margin-bottom:16px" src="data:image/png;base64,${b.toString("base64")}">`).join("")}</body>`);
        await p2.waitForTimeout(200);
        await p2.screenshot({ path: file, fullPage: true });
      } else {
        await page.screenshot({ path: file, fullPage: true });
      }
      await ctx.close();
    }
    // The clip: 20 s, one fixed path, with six frames.
    const vdir = path.join(out, "video");
    const { ctx, page } = await open(browser, rung, { viewport: { width: 1440, height: 900 }, colorScheme: "light", deviceScaleFactor: 1, recordVideo: { dir: vdir, size: { width: 1280, height: 800 } } });
    const log = [];
    const frames = [];
    const frame = async () => frames.push(await page.screenshot());
    await frame();
    if (DECK) {
      for (let k = 0; k < 9; k++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(1500); if (k % 2 === 1) await frame(); }
    } else {
      await appActions(page, log);
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let k = 1; k <= 8; k++) {
        await page.mouse.wheel(0, h / 8);
        await page.waitForTimeout(600);
        const box = await page.evaluate(() => {
          const els = [...document.querySelectorAll("svg, canvas, table")].map((e) => e.getBoundingClientRect()).filter((r) => r.top > 0 && r.bottom < innerHeight && r.width > 200);
          return els[0] ? { x: els[0].left + els[0].width * 0.6, y: els[0].top + els[0].height * 0.5 } : null;
        });
        if (box) { await page.mouse.move(box.x, box.y, { steps: 10 }); log.push(`hover ${k}`); }
        await page.waitForTimeout(1000);
        if (k % 2 === 0) await frame();
      }
    }
    await frame();
    const video = page.video();
    await ctx.close();
    if (video) fs.renameSync(await video.path(), path.join(out, "clip.webm"));
    fs.rmSync(vdir, { recursive: true, force: true });
    frames.slice(0, 6).forEach((b, i) => fs.writeFileSync(path.join(out, `clip-${i + 1}.png`), b));
    fs.writeFileSync(path.join(out, "clip-log.txt"), log.join("\n") + "\n");
    console.log(`${brief}/${rung}: done ${log.filter((l) => l.endsWith("false")).length} failed actions`);
  }
  await browser.close();
})();
