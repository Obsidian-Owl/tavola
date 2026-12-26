// S-002: opens the header test file on github.com and reads the diagram that GitHub drew.
// Usage: node header.ts <commit> [--out header.json]
import { chromium } from "playwright";
import { writeFileSync } from "node:fs";

const commit = process.argv[2];
const out = process.argv[4] ?? "header.json";
const url = `https://github.com/Obsidian-Owl/tavola/blob/${commit}/bench/mermaid-subset/github/header.md`;
const expected = ["Request", "Review", "Approved", "Changes requested", "yes", "no"];

const proxy = process.env.HEADER_PROXY ? { server: process.env.HEADER_PROXY } : undefined;
const browser = await chromium.launch({ ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}), proxy });
const context = await browser.newContext({ ignoreHTTPSErrors: !!proxy, viewport: { width: 1280, height: 1000 } });
const page = await context.newPage();
await page.goto(url, { waitUntil: "domcontentloaded" });
let text = "", drawn = false, frameUrl = "";
for (let i = 0; i < 60 && !drawn; i++) {
  await page.waitForTimeout(1000);
  for (const frame of page.frames()) {
    if (!frame.url().includes("viewscreen")) continue;
    frameUrl = frame.url().split("?")[0];
    text = await frame.evaluate(() => Array.from(document.querySelectorAll("svg text, svg foreignObject")).map((e) => e.textContent ?? "").join(" | ")).catch(() => "");
    if (expected.every((w) => text.includes(w))) drawn = true;
  }
}
const pageText = await page.evaluate(() => document.body.innerText);
await page.screenshot({ path: "header.png", fullPage: false });
const result = { url, frameUrl, drawn, expected, found: expected.filter((w) => text.includes(w)), headerShown: /id: approval-flow/.test(pageText), date: new Date().toISOString() };
writeFileSync(out, JSON.stringify(result, null, 1));
console.log(JSON.stringify(result));
await browser.close();
