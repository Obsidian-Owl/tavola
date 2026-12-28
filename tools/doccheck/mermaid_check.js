// Validate every ```mermaid block in the given Markdown files with mermaid.parse()
// in headless Chromium. Usage: node mermaid_check.js file1.md [file2.md ...]
// Needs: npm ci in this folder (pins mermaid and playwright), then
// npx playwright install chromium. DOCCHECK_CHROMIUM names another Chromium binary.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

function extractBlocks(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const blocks = [];
  // A fence closes only with its own character, at least as many times, and nothing else, so a
  // mermaid fence inside a longer fence, such as a shown example file, is not a diagram.
  let fence = '', mermaid = false, start = 0, buf = [];
  lines.forEach((line, i) => {
    const m = line.match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if (fence === '') {
      if (m) { fence = m[1]; mermaid = m[2].trim() === 'mermaid'; start = i + 1; buf = []; }
    } else if (m && m[1][0] === fence[0] && m[1].length >= fence.length && m[2].trim() === '') {
      if (mermaid) blocks.push({ file, line: start, code: buf.join('\n') });
      fence = '';
    } else {
      buf.push(line);
    }
  });
  return blocks;
}

(async () => {
  const files = process.argv.slice(2);
  const blocks = files.flatMap(extractBlocks);
  if (blocks.length === 0) { console.log('No mermaid blocks found.'); return; }
  const executablePath = process.env.DOCCHECK_CHROMIUM || undefined;
  let browser;
  try {
    browser = await chromium.launch({ executablePath });
  } catch (e) {
    console.error(`Cannot start Chromium: ${e.message.split('\n')[0]}`);
    console.error('Run "npx playwright install chromium" in tools/doccheck, or set DOCCHECK_CHROMIUM.');
    process.exit(2);
  }
  const page = await browser.newPage();
  await page.setContent('<!doctype html><html><body></body></html>');
  await page.addScriptTag({ path: path.join(path.dirname(require.resolve('mermaid/package.json', { paths: [__dirname] })), 'dist/mermaid.min.js') });
  await page.evaluate(() => window.mermaid.initialize({ startOnLoad: false, securityLevel: 'strict' }));
  let failures = 0;
  // STANDARD §6 and the Mermaid subset: each diagram outside the archive has accTitle and accDescr.
  let accMissing = 0;
  for (const b of blocks) {
    if (b.file.split(path.sep).join('/').includes('docs/archive/')) continue;
    const t = /^\s*accTitle\s*:/m.test(b.code), d = /^\s*accDescr\s*[:{]/m.test(b.code);
    if (!t || !d) { accMissing++; console.log(`ACC ${b.file}:${b.line} no ${!t ? 'accTitle' : ''}${!t && !d ? ' or ' : ''}${!d ? 'accDescr' : ''}`); }
  }
  for (const b of blocks) {
    const result = await page.evaluate(async (code) => {
      try { await window.mermaid.parse(code); return null; }
      catch (e) { return String(e && e.message ? e.message : e).split('\n').slice(0, 6).join(' | '); }
    }, b.code);
    if (result) { failures++; console.log(`FAIL ${b.file}:${b.line}\n  ${result}`); }
  }
  console.log(`${blocks.length} mermaid blocks checked, ${failures} failed, ${accMissing} without accTitle or accDescr.`);
  await browser.close();
  process.exitCode = failures || accMissing ? 1 : 0;
})();
