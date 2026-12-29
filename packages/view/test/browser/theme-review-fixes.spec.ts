import { expect, type Page, test } from "@playwright/test";
import { openViewer, readFixture, showFile } from "./support/open-viewer.ts";

// Each browser test saves a screenshot (factory README §5 rule 5).
test.afterEach(async ({ page }, testInfo) => {
  await page.screenshot({ path: testInfo.outputPath(`031-review-${testInfo.testId}.png`) });
});

async function readStyle(page: Page, selector: string, property: string): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
}

test("a link, code and the date in the title band take the band text colour, not the link colour", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openViewer(page);
  const fixture = readFixture("theme-brand.tavola.md");
  const text = fixture.bytes
    .toString("utf8")
    .replace("\n# Note\n", "\n# [Note](https://example.com) `v2`\n");
  await showFile(page, { name: fixture.name, bytes: Buffer.from(text, "utf8") });
  const band = "header.tav-title-band";
  const white = "rgb(255, 255, 255)";
  await expect(page.locator(`${band} h1 a`)).toHaveText("Note");
  expect(await readStyle(page, `${band} h1 a`, "color")).toBe(white);
  expect(await readStyle(page, `${band} h1 code`, "color")).toBe(white);
  expect(await readStyle(page, `${band} h1 code`, "background-color")).toBe("rgba(0, 0, 0, 0)");
  expect(await readStyle(page, `${band} time`, "color")).toBe(white);
  // A link outside the band keeps the theme's link colour.
  expect(await readStyle(page, "article.tav-doc > p a", "color")).not.toBe(white);
});
