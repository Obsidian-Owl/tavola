import { expect, type Page, test } from "@playwright/test";
import { buildFrontMatter, openViewer, pickFile } from "./support/open-viewer.ts";

// A timing test, so it runs alone in the view-speed project.

// Each browser test saves a screenshot (factory README §5 rule 5).
test.afterEach(async ({ page }, testInfo) => {
  await page.screenshot({ path: testInfo.outputPath(`028-review-${testInfo.testId}.png`) });
});

function toFile(name: string, text: string): { name: string; bytes: Buffer } {
  return { name, bytes: Buffer.from(text, "utf8") };
}

/**
 * The longest main thread task while the viewer shows a file with `count` footnotes. The parse
 * runs in the Worker, so this task is the doc view build.
 */
async function timeFootnotes(page: Page, count: number): Promise<number> {
  const references = Array.from(
    { length: count },
    (_entry, index) => `Claim ${index}.[^n${index}]`,
  ).join("\n\n");
  const notes = Array.from(
    { length: count },
    (_entry, index) => `[^n${index}]: Note ${index}.`,
  ).join("\n");
  const text = `${buildFrontMatter("Notes")}\n# Notes\n\n${references}\n\n${notes}\n`;
  await openViewer(page);
  await page.evaluate(() => {
    Reflect.set(window, "longestTask", 0);
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        Reflect.set(
          window,
          "longestTask",
          Math.max(Number(Reflect.get(window, "longestTask")), entry.duration),
        );
      }
    }).observe({ type: "longtask" });
  });
  await pickFile(page, toFile(`notes-${count}.tavola.md`, text));
  await expect(page.locator("section.tav-footnotes li")).toHaveCount(count, { timeout: 20_000 });
  await page.waitForTimeout(100);
  return page.evaluate(() => Number(Reflect.get(window, "longestTask")));
}

test("footnotes build in linear time: eight times the notes takes under 16 times as long", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const small = await timeFootnotes(page, 1000);
  const large = await timeFootnotes(page, 8000);
  // Linear work measured 7 to 11 times; the old lookup measured 23 to 25 times.
  expect(large / Math.max(small, 50)).toBeLessThan(16);
});
