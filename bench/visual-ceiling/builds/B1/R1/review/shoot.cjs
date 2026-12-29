// Usage: node shoot.cjs <file-or-url> <outdir> [tag]
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
(async () => {
  let [, , target, out, tag = 'r'] = process.argv;
  const url = target.startsWith('http') ? target : 'file://' + path.resolve(target);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const requests = [];
  for (const scheme of ['light', 'dark']) for (const w of [1440, 390]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: w > 500 ? 900 : 844 }, deviceScaleFactor: 1, colorScheme: scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith(url.split('/').slice(0,3).join('/'))) requests.push(r.url()); });
    const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(url); await page.waitForTimeout(800);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 400) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(60); }
    await page.waitForTimeout(1200); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${tag}-${w}-${scheme}.png`, fullPage: true });
    const ow = await page.evaluate(() => document.documentElement.scrollWidth);
    console.log(scheme, w, 'height', h, 'scrollWidth', ow, errs.length ? 'ERR ' + errs.join(' | ') : '');
    await ctx.close();
  }
  // clip path
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  await page.goto(url); await page.waitForTimeout(2000);
  const steps = [['#revenue-chart', '#revenue-sep'], ['#regions-chart', '#region-nsw']];
  let i = 0;
  for (const [chart, mark] of steps) {
    const c = await page.$(chart), m = await page.$(mark);
    console.log('clip', chart, !!c, mark, !!m);
    if (c) { await c.scrollIntoViewIfNeeded(); await page.waitForTimeout(1200); }
    if (m) { await m.hover({ force: true }); await page.waitForTimeout(500); }
    await page.screenshot({ path: `${out}/${tag}-clip-${++i}.png` });
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}/${tag}-clip-3.png` });
  console.log('external requests', requests.length, requests.slice(0, 5));
  await browser.close();
})();
