const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const [, , file, out] = process.argv;
  const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(file)); await p.waitForTimeout(500);
  const t = await p.$('.theme'); if (t) { await t.click(); await t.click(); }
  await p.$eval('#fuel-chart', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(2600);
  const box = await (await p.$('#fuel-chart svg')).boundingBox();
  await p.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '-fuel.png' });
  await p.$eval('#costs', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(3200);
  await p.hover('.legend li[data-key=fuel], .lg-fuel'); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '-donut.png' });
  console.log('errors', errs);
  await b.close();
})();
