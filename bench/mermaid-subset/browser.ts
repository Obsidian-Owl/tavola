// Opens the harness page in headless Chromium.
import { chromium, type Browser, type Page } from "playwright";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";

export async function openPage(dir = "dist"): Promise<{ browser: Browser; page: Page }> {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
  await page.goto(`file://${resolve(`${dir}/index.html`)}`);
  await page.waitForFunction(() => "exp08" in window);
  await page.evaluate((code) => { (window as unknown as { workerCode: string }).workerCode = code; }, readFileSync(`${dir}/worker.js`, "utf8"));
  return { browser, page };
}
