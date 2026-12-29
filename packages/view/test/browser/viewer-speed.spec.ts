import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { type FirstScreen, median, timeFirstScreen } from "./support/first-screen.ts";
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
  browser,
}, testInfo) => {
  const report = buildLongReport();
  expect(report.length).toBeGreaterThan(190 * 1024);
  const file = { name: "long-report.tavola.md", bytes: report };
  // Three cold opens, and the median of them, so one slow moment of a shared CI machine does
  // not decide the result. A slower viewer makes every open slower, so the median still fails.
  const opens: FirstScreen[] = [];
  for (let open = 0; open < 3; open++)
    // oxlint-disable-next-line no-await-in-loop -- opens at the same time would share the CPU.
    opens.push(await timeFirstScreen(browser, file, 4));
  const times = opens.map((open) => Math.round(open.milliseconds));
  const middle = median(times);
  testInfo.annotations.push({
    type: "EXP-07 first screen, 4x throttle, ms",
    description: `median ${middle} of ${times.join(", ")}`,
  });
  const shown = opens.find((open) => Math.round(open.milliseconds) === middle);
  if (shown !== undefined) writeFileSync(testInfo.outputPath("028-S-012.png"), shown.screenshot);
  // CI uploads the test output, so each run keeps its times for later study.
  writeFileSync(testInfo.outputPath("028-S-012-times.txt"), `${times.join("\n")}\n`);
  expect(middle, `first screen times in ms: ${times.join(", ")}`).toBeLessThan(2_000);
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
