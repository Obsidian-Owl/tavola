import { expect, test } from "@playwright/test";
import { buildScatterFile, readChartFixture } from "./support/chart-fixtures.ts";
import { openViewer, showFile } from "./support/open-viewer.ts";

/** The chart limit of pins §10: 10,000 marks. */
const CHART_MARK_LIMIT = 10_000;

test("033/S-011 charts draw near the viewport only, in a slot that keeps its size", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openViewer(page);
  await showFile(page, readChartFixture("text-only.tavola.md"));
  // A text-only file starts no Scene frame, even after the 1 s idle start.
  await page.waitForTimeout(2_500);
  await expect(page.locator("iframe[title='Tavola scene frame']")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("033-S-011-text.png") });

  await showFile(page, readChartFixture("chart-below.tavola.md"));
  const figure = page.locator("figure.tav-chart#late-bar");
  await expect(figure).toBeAttached();
  await expect(figure.locator("figcaption")).toContainText("Units by region");
  // Longer than the 1 s idle start: a viewer that drew every chart at once would have a frame now.
  await page.waitForTimeout(2_500);
  await expect(page.locator("iframe[title='Tavola scene frame']")).toHaveCount(0);
  await expect(figure.locator("svg")).toHaveCount(0);
  const before = await figure.boundingBox();
  expect(before?.height ?? 0).toBeGreaterThan(100);
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);

  await expect(figure).toBeAttached();

  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator("svg[role='graphics-document']")).toBeVisible({ timeout: 5000 });
  const after = await figure.boundingBox();
  expect(Math.abs((after?.height ?? 0) - (before?.height ?? 0))).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBe(pageHeight);
  await page.screenshot({ path: test.info().outputPath("033-S-011-chart.png") });
});

test("033/S-012 a chart over the mark limit, and a chart with absent data, show the failure display", async ({
  page,
}) => {
  await openViewer(page);
  await showFile(page, buildScatterFile(CHART_MARK_LIMIT + 1));
  const many = page.locator("figure.tav-chart#many-points");
  await expect(many).toBeAttached();
  await many.scrollIntoViewIfNeeded();
  const status = many.locator(".tav-chart-status");
  await expect(status).toBeVisible({ timeout: 5000 });
  await expect(status).toContainText("more marks than the viewer can draw");
  await expect(many.locator("figcaption")).toContainText("Many points");
  await expect(many.locator("figcaption")).toContainText("more points than the viewer draws");
  await expect(many.locator("svg")).toHaveCount(0);
  // The failure display shows the first rows of the data, as the placeholder does (pins §10).
  await expect(many.locator("table tbody tr")).toHaveCount(10);
  await expect(many.getByRole("button", { name: /^Show all/ })).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("033-S-012-limit.png") });

  await showFile(page, readChartFixture("chart-unknown-data.tavola.md"));
  const lost = page.locator("figure.tav-chart#lost");
  await expect(lost.locator(".tav-chart-status")).toBeVisible({ timeout: 5000 });
  await expect(lost.locator(".tav-chart-status")).toContainText("no-such-dataset");
  await expect(lost.locator("figcaption")).toContainText("Units by region");
  await expect(lost.locator("figcaption")).toContainText(
    "names a dataset id that the file does not hold",
  );
  await expect(lost.locator("svg")).toHaveCount(0);
  // The page stays usable: the contents list still works.
  await expect(page.locator("article.tav-doc h1")).toHaveText("Unknown data");
  await page.screenshot({ path: test.info().outputPath("033-S-012-data.png") });
});
