import { expect, type Page, test } from "@playwright/test";
import { openViewer, readFixture, showFile } from "./support/open-viewer.ts";

// The doc view widths of pins §15, and one width inside each.
const WIDTHS = [
  { width: 390, name: "narrow" },
  { width: 900, name: "medium" },
  { width: 1440, name: "wide" },
] as const;

async function readPixels(page: Page, selector: string, property: string): Promise<number> {
  const value = await page
    .locator(selector)
    .first()
    .evaluate((element, name) => getComputedStyle(element).getPropertyValue(name), property);
  return Number.parseFloat(value);
}

for (const scheme of ["light", "dark"] as const) {
  for (const { width, name } of WIDTHS) {
    test(`028/S-003 the doc view follows the ${name} width rules in ${scheme}`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.setViewportSize({ width, height: 900 });
      await openViewer(page);
      await showFile(page, readFixture("layout.tavola.md"));
      const body = await readPixels(page, "article.tav-doc p:not(.tav-description)", "font-size");
      if (width < 600) expect(body).toBe(16);
      else expect(body).toBeGreaterThanOrEqual(14);
      // One column, within the 70 ch measure of `layout.doc-measure` in the built-in theme.
      const measure = await page
        .locator("article.tav-doc p:not(.tav-description)")
        .first()
        .evaluate((element) => {
          const context = document.createElement("canvas").getContext("2d");
          if (context === null) return Number.POSITIVE_INFINITY;
          context.font = getComputedStyle(element).font;
          return element.getBoundingClientRect().width / context.measureText("0").width;
        });
      expect(measure).toBeLessThanOrEqual(70.5);
      const contents = page.getByRole("navigation", { name: "Contents" });
      const disclosure = page.locator("details.tav-contents-toggle");
      if (width >= 1200) {
        await expect(contents).toBeVisible();
        await expect(disclosure).toBeHidden();
        expect(await contents.evaluate((element) => getComputedStyle(element).position)).toBe(
          "sticky",
        );
        const box = await contents.boundingBox();
        expect(box?.width).toBe(280);
      } else {
        await expect(disclosure).toBeVisible();
        const top = await disclosure.boundingBox();
        const heading = await page.locator("article.tav-doc h1").boundingBox();
        expect(top?.y ?? 1e9).toBeLessThan(heading?.y ?? 0);
      }
      // A wide table scrolls in a container that takes focus, and stays within 960 px.
      const scroller = page.getByRole("region", { name: /table/i }).first();
      await expect(scroller).toHaveAttribute("tabindex", "0");
      const scrollerBox = await scroller.boundingBox();
      expect(scrollerBox?.width ?? 0).toBeLessThanOrEqual(Math.min(960, width));
      expect(await scroller.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(
        true,
      );
      expect(await scroller.evaluate((element) => getComputedStyle(element).overflowX)).toBe(
        "auto",
      );
      // The page itself never scrolls sideways.
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      // The colours follow the scheme.
      const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
      const channels = (background.match(/\d+/g) ?? []).slice(0, 3).map(Number);
      const light = channels.reduce((sum, channel) => sum + channel, 0) / 3;
      if (scheme === "light") expect(light).toBeGreaterThan(200);
      else expect(light).toBeLessThan(60);
      await page.screenshot({ path: test.info().outputPath(`028-S-003-${name}-${scheme}.png`) });
    });
  }
}

test("028/S-004 the contents list holds levels 1 to 3, marks the current section and moves to a heading", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openViewer(page);
  await showFile(page, readFixture("layout.tavola.md"));
  const contents = page.getByRole("navigation", { name: "Contents" });
  const names = await contents.getByRole("link").allTextContents();
  expect(names).toContain("Layout");
  expect(names).toContain("Section 2");
  expect(names).toContain("Part 3.1");
  expect(names.some((text) => text.startsWith("Detail") || text.startsWith("Fine print"))).toBe(
    false,
  );
  await page.locator("h2#section-3").scrollIntoViewIfNeeded();
  await page.evaluate(() =>
    document.querySelector("h2#section-3")?.scrollIntoView({ block: "start" }),
  );
  await expect(contents.getByRole("link", { name: "Section 3" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await expect(contents.locator("[aria-current]")).toHaveCount(1);
  await contents.getByRole("link", { name: "Section 1" }).click();
  await expect(page).toHaveURL(/#section-1$/);
  const top = await page
    .locator("h2#section-1")
    .evaluate((element) => element.getBoundingClientRect().top);
  expect(Math.abs(top)).toBeLessThan(120);
  await expect(contents.getByRole("link", { name: "Section 1" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await page.screenshot({ path: test.info().outputPath("028-S-004.png") });
});

test("028/S-007 print uses light colours, hides the contents and controls, and prints web addresses", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: "dark" });
  await openViewer(page);
  await showFile(page, readFixture("links.tavola.md"));
  await page.emulateMedia({ media: "print", colorScheme: "dark" });
  await expect(page.getByRole("navigation", { name: "Contents" })).toBeHidden();
  await expect(page.locator("details.tav-contents-toggle")).toBeHidden();
  await expect(page.getByLabel("Open a file")).toBeHidden();
  await expect(page.locator(".tav-toolbar")).toBeHidden();
  const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(background).toBe("rgb(255, 255, 255)");
  // Alert colours print in their light values: a warning edge takes the light `caution` role.
  const alertColour = await page.evaluate(() => {
    const alert = document.createElement("div");
    alert.className = "tav-alert tav-alert-warning";
    document.querySelector("article.tav-doc")?.append(alert);
    const colour = getComputedStyle(alert).borderLeftColor;
    alert.remove();
    return colour;
  });
  expect(alertColour).toBe("rgb(154, 98, 0)");
  const text = await page
    .locator("article.tav-doc h1")
    .evaluate((element) => getComputedStyle(element).color);
  const channels = (text.match(/\d+/g) ?? []).slice(0, 3).map(Number);
  expect(Math.max(...channels)).toBeLessThan(100);
  const after = await page
    // The printed address joins the accessible name, so the test finds the link by its target.
    .locator('article.tav-doc a[href="https://example.com/page"]')
    .evaluate((element) => getComputedStyle(element, "::after").content);
  expect(after).toContain("https://example.com/page");
  const anchorAfter = await page
    .locator('article.tav-doc a[href="#target"]')
    .evaluate((element) => getComputedStyle(element, "::after").content);
  expect(anchorAfter).not.toContain("#target");
  const headingBreak = await page
    .locator("article.tav-doc h2")
    .first()
    .evaluate((element) => getComputedStyle(element).breakAfter);
  expect(headingBreak).toBe("avoid");
  await page.pdf({ path: test.info().outputPath("028-S-007.pdf") });
  await page.screenshot({ path: test.info().outputPath("028-S-007.png") });
});
