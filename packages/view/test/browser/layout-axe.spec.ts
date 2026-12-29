/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { openViewer, readFixture, showFile } from "./support/open-viewer.ts";

const FIXTURES = [
  "layout-grid.tavola.md",
  "layout-details.tavola.md",
  "layout-toc.tavola.md",
  "layout-kpi.tavola.md",
  "layout-invalid.tavola.md",
];

for (const name of FIXTURES) {
  test(`034/S-011 axe-core finds no serious or critical issue in ${name}, light and dark`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openViewer(page);
    await showFile(page, readFixture(name));
    // The page must hold drawn layout blocks, so the check covers them and not a fallback.
    await expect(
      page.locator("article.tav-doc").locator(".tav-grid, .tav-details, .tav-toc, .tav-kpi"),
    ).not.toHaveCount(0);
    for (const scheme of ["Light", "Dark"]) {
      await page
        .getByRole("radiogroup", { name: "Colour scheme" })
        .getByRole("radio", { name: scheme })
        .check();
      const results = await new AxeBuilder({ page }).analyze();
      const severe = results.violations
        .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
        .map(
          (violation) =>
            `${violation.id}: ${violation.nodes.map((node) => node.target).join(", ")}`,
        );
      expect(severe).toEqual([]);
      await page.screenshot({
        path: test.info().outputPath(`034-S-011-${name}-${scheme.toLowerCase()}.png`),
        fullPage: true,
      });
    }
  });
}
