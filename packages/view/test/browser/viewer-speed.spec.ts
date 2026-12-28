import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  EXAMPLE_PATH,
  openViewer,
  pickFile,
  readFixture,
  VIEWER_PATH,
  waitForDocument,
} from "./support/open-viewer.ts";

// The budgets of pins §8, in bytes of gzip.
const VIEW_BUDGET = 120 * 1024;
const VIEWER_BUDGET = 1_250 * 1024;

/** A long report of about 200 KiB: the quarterly review body, repeated with new heading ids. */
function buildLongReport(): Buffer {
  const example = readFileSync(EXAMPLE_PATH, "utf8");
  const end = example.lastIndexOf("<!-- tavola-assets");
  const text = end < 0 ? example : example.slice(0, end);
  const bodyStart = text.indexOf("\n## ");
  const head = text.slice(0, bodyStart);
  const body = text.slice(bodyStart);
  const parts = [head];
  for (let copy = 0; parts.join("").length < 200 * 1024; copy++) {
    parts.push(body.replaceAll(/<!-- id: ([a-z-]+) -->/g, `<!-- id: $1-${copy} -->`));
  }
  return Buffer.from(parts.join(""));
}

test("028/S-012 the first screen of a long report shows within 2 s at a 4 times CPU throttle", async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openViewer(page);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const report = buildLongReport();
  expect(report.length).toBeGreaterThan(190 * 1024);
  const started = await page.evaluate(() => performance.now());
  await pickFile(page, { name: "long-report.tavola.md", bytes: report });
  await waitForDocument(page);
  const shown = await page.evaluate(() => performance.now());
  const elapsed = shown - started;
  testInfo.annotations.push({
    type: "EXP-07 first screen, 4x throttle, ms",
    description: elapsed.toFixed(0),
  });
  expect(elapsed).toBeLessThan(2_000);
  await expect(page.locator("article.tav-doc h1")).toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath("028-S-012.png") });
});

test("028/S-012 a text-only file starts no frame and one Worker, and each chunk is within its budget", async ({
  page,
}) => {
  const workers: string[] = [];
  page.on("worker", (worker) => workers.push(worker.url()));
  await openViewer(page);
  await pickFile(page, readFixture("sort.tavola.md"));
  await waitForDocument(page);
  expect(page.frames()).toHaveLength(1);
  expect(await page.locator("iframe").count()).toBe(0);
  expect(workers).toHaveLength(1);
  const html = readFileSync(VIEWER_PATH, "utf8");
  // The build writes one inline script, so its text lies between the first script tag and its end tag.
  const start = html.indexOf(">", html.indexOf("<script")) + 1;
  const script = html.slice(start, html.indexOf("</script>", start));
  expect(script.length).toBeGreaterThan(0);
  expect(gzipSync(script).length).toBeLessThanOrEqual(VIEW_BUDGET);
  expect(gzipSync(html).length).toBeLessThanOrEqual(VIEWER_BUDGET);
  await page.screenshot({ path: test.info().outputPath("028-S-012-budget.png") });
});
