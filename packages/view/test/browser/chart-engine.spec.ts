import { expect, test } from "@playwright/test";
import { readChartFixture } from "./support/chart-fixtures.ts";
import { openViewer, showFile } from "./support/open-viewer.ts";

test("with no chart engine in the page, each chart shows the failure display and its data", async ({
  page,
}) => {
  // The page loses its frame bundle before the viewer script reads it.
  await page.addInitScript(() => {
    new MutationObserver(() => document.querySelector("#tavola-chart-js")?.remove()).observe(
      document,
      { childList: true, subtree: true },
    );
  });
  await openViewer(page);
  await showFile(page, readChartFixture("chart-types.tavola.md"));
  const figure = page.locator("figure.tav-chart").first();
  await expect(figure.locator(".tav-chart-status")).toContainText("no chart engine");
  await expect(figure.locator("table tbody tr").first()).toBeVisible();
  await expect(page.locator("iframe[title='Tavola scene frame']")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("033-no-engine.png") });
});
