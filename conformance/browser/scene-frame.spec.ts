/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { expect, test } from "@playwright/test";
import { readChartFixture } from "../../packages/view/test/browser/support/chart-fixtures.ts";
import { openViewer, showFile } from "../../packages/view/test/browser/support/open-viewer.ts";

/** The chart time limit of pins §10, for each chart. */
const CHART_TIME_LIMIT = 2000; // milliseconds
const CHART_IDS = [
  "bar-sorted",
  "bar-stacked",
  "line-two",
  "area-stacked",
  "scatter",
  "pie",
  "donut",
];

test("033/S-004 each chart type draws in the Scene frame with no 'unsafe-eval' and no CSP violation", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" || /Content Security Policy|unsafe-eval/i.test(message.text()))
      problems.push(message.text());
  });
  page.on("pageerror", (error) => problems.push(error.message));
  await openViewer(page);
  const started = Date.now();
  await showFile(page, readChartFixture("chart-types.tavola.md"));
  for (const id of CHART_IDS) {
    const figure = page.locator(`figure.tav-chart#${id}`);
    await expect(figure).toBeAttached();
    await figure.scrollIntoViewIfNeeded();
    await expect(figure.locator("svg[role='graphics-document']")).toBeVisible({
      timeout: CHART_TIME_LIMIT * CHART_IDS.length,
    });
    await expect(figure.locator("svg [role='graphics-symbol']").first()).toBeAttached();
  }
  expect(Date.now() - started).toBeLessThan(CHART_TIME_LIMIT * CHART_IDS.length);

  const frames = page.locator("iframe[title='Tavola scene frame']");
  await expect(frames).toHaveCount(1);
  const frameSource = await frames
    .first()
    .evaluate((frame) => (frame instanceof HTMLIFrameElement ? frame.srcdoc : ""));
  expect(frameSource).toContain("default-src 'none'");
  expect(frameSource).not.toContain("'unsafe-eval'");
  const viewerPolicy = await page
    .locator("meta[http-equiv='Content-Security-Policy']")
    .getAttribute("content");
  expect(viewerPolicy).not.toContain("'unsafe-eval'");
  expect(problems).toEqual([]);
  await page.screenshot({ path: test.info().outputPath("033-S-004.png"), fullPage: true });
});
