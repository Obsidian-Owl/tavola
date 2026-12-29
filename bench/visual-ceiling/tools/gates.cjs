// EXP-23 build gates (FR-016): axe-core serious and critical issues, bytes, author script,
// first render time at 1440 px, and what shows with script off.
// Run from /opt/node-tools (needs playwright and axe-core). Usage: node gates.cjs <viewer.html> <out.json> <brief>...
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");
const path = require("node:path");
const BENCH = path.join(__dirname, "..");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js", { paths: [process.cwd()] }), "utf8");
const [viewer, out, ...briefs] = process.argv.slice(2);
const RUNGS = (process.env.RUNGS || "R1,R2,R3,R4,T0,T1,T2").split(",");
const dirBytes = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((s, e) => s + (e.isDirectory() ? dirBytes(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
function entry(b, r) {
  const dir = path.join(BENCH, "builds", b, r);
  for (const f of ["dist/index.html", "index.html"]) if (fs.existsSync(path.join(dir, f))) return path.join(dir, f);
  return null;
}
async function load(browser, b, r, js) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: js, bypassCSP: true });
  const page = await ctx.newPage();
  const t0 = Date.now();
  if (r === "T0") {
    await page.goto(pathToFileURL(viewer).href);
    if (js) {
      await page.getByLabel("Open a file").setInputFiles({ name: "doc.tavola.md", mimeType: "text/markdown", buffer: fs.readFileSync(path.join(BENCH, "builds", b, "T", "doc.tavola.md")) });
      await page.locator("article.tav-doc").waitFor({ state: "visible", timeout: 15000 });
    }
  } else {
    await page.goto(pathToFileURL(entry(b, r)).href);
    if (js && r.startsWith("T")) await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 60000 }).catch(() => {});
  }
  const ready = Date.now() - t0;
  return { ctx, page, ready };
}
(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const b of briefs) for (const r of RUNGS) {
    const row = { brief: b, rung: r };
    try {
      const dir = path.join(BENCH, "builds", b, r);
      row.bytes = r === "T0" ? fs.statSync(viewer).size + fs.statSync(path.join(BENCH, "builds", b, "T", "doc.tavola.md")).size
        : r.startsWith("R") && fs.existsSync(path.join(dir, "dist")) ? dirBytes(path.join(dir, "dist")) : fs.statSync(entry(b, r)).size;
      row.authorScript = r === "R3" || r === "R4";
      const { ctx, page, ready } = await load(browser, b, r, true);
      await page.waitForTimeout(1000);
      row.firstRenderMs = await page.evaluate(() => Math.round(performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? -1));
      row.readyMs = ready;
      await page.addScriptTag({ content: AXE });
      const res = await page.evaluate(async () => (await axe.run(document, { resultTypes: ["violations"] })).violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length })));
      row.axe = res.filter((v) => v.impact === "serious" || v.impact === "critical");
      await ctx.close();
      const off = await load(browser, b, r, false);
      row.scriptOffTextChars = await off.page.evaluate(() => document.body.innerText.trim().length);
      row.scriptOffImages = await off.page.evaluate(() => [...document.querySelectorAll("img,svg")].filter((e) => e.getBoundingClientRect().width > 40).length);
      await off.ctx.close();
    } catch (e) { row.error = String(e.message).split("\n")[0]; }
    rows.push(row); console.log(b, r, row.error || `axe ${row.axe.reduce((s, v) => s + v.n, 0)} fcp ${row.firstRenderMs} off ${row.scriptOffTextChars}`);
  }
  fs.writeFileSync(out, JSON.stringify(rows, null, 1));
  await browser.close();
})();
