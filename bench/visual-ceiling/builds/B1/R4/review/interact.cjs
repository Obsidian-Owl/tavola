const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const [, , file, out] = process.argv;
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(800);
  await p.click('.theme'); await p.click('.theme'); // auto -> light -> dark
  await p.screenshot({ path: out + '-top.png' });
  // fuel chart in view, then hover revenue month via keyboard to test link
  await p.$eval('#fuel-chart', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(2800);
  await p.$eval('#revenue-chart svg', e => e.focus({ preventScroll: true })); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '-linked.png' });
  await p.$eval('#revenue', e => e.scrollIntoView()); await p.waitForTimeout(1500);
  await p.click('.seg-ctl button:nth-child(2)'); await p.waitForTimeout(900);
  await p.screenshot({ path: out + '-q2.png' });
  await p.$eval('#costs', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(2500);
  await p.hover('.legend li:nth-child(2)'); await p.waitForTimeout(600);
  await p.screenshot({ path: out + '-donut.png' });
  console.log('errors', errs);
  await b.close();
})();
