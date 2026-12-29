/* oxlint-disable no-await-in-loop -- each open runs alone, one after another */
import { expect, type Browser, test } from "@playwright/test";
import { readFixture } from "./support/open-viewer.ts";
import { pathToFileURL } from "node:url";
import { VIEWER_PATH } from "./support/open-viewer.ts";

/** A file of about 200 KiB made of layout blocks, with ids made unique for each copy. */
function buildLayoutFile(): Buffer {
  const parts = ['---\ntavola: "1.0"\ntitle: Layout load\n---\n\n# Layout load\n'];
  const bodies = ["layout-kpi.tavola.md", "layout-grid.tavola.md", "layout-details.tavola.md"].map(
    (name) => {
      const text = readFixture(name).bytes.toString("utf8");
      return text.slice(text.indexOf("\n# ") + 1).replace(/^# .*$/m, "");
    },
  );
  for (let copy = 0; parts.join("").length < 200 * 1024; copy++) {
    for (const body of bodies)
      parts.push(body.replaceAll(/^id: ([a-z0-9-]+)$/gm, `id: $1-${copy}`));
  }
  // One contents list at the end lists every heading of the file.
  parts.push(":::toc\n:::\n");
  return Buffer.from(parts.join("\n"));
}

/** Open the file in a new context at 390 px and a 4 times throttle, and time its first screen in the page. */
async function timeFirstScreen(browser: Browser, bytes: Buffer): Promise<number> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(pathToFileURL(VIEWER_PATH).href);
  const session = await context.newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.evaluate(() => {
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    input?.addEventListener(
      "change",
      () => {
        const started = performance.now();
        new MutationObserver((_changes, observer) => {
          if (document.querySelector("article.tav-doc") === null) return;
          observer.disconnect();
          // A task queued in the frame callback runs after that frame's layout and paint.
          requestAnimationFrame(() => {
            setTimeout(() => {
              document.body.dataset.firstScreen = String(performance.now() - started);
            }, 0);
          });
        }).observe(document.body, { childList: true, subtree: true });
      },
      { once: true },
    );
  });
  await page.getByLabel("Open a file").setInputFiles({
    name: "layout-load.tavola.md",
    mimeType: "text/markdown",
    buffer: bytes,
  });
  await expect(page.locator("body[data-first-screen]")).toHaveCount(1, { timeout: 20_000 });
  const elapsed = Number(await page.locator("body").getAttribute("data-first-screen"));
  // The first screen must hold drawn layout blocks, not their fallback.
  await expect(page.locator("article.tav-doc figure.tav-kpi").first()).toBeInViewport();
  await page.screenshot({ path: test.info().outputPath("034-S-010.png") });
  await context.close();
  return elapsed;
}

test("034/S-010 the first screen of a long file of layout blocks shows within 2 s at a 4 times CPU throttle", async ({
  browser,
}, testInfo) => {
  const bytes = buildLayoutFile();
  expect(bytes.length).toBeGreaterThan(190 * 1024);
  const times: number[] = [];
  for (let run = 0; run < 3; run++) times.push(await timeFirstScreen(browser, bytes));
  const median = times.toSorted((left, right) => left - right)[1] ?? Number.POSITIVE_INFINITY;
  testInfo.annotations.push({
    type: "034 first screen, 4x throttle, median ms",
    description: median.toFixed(0),
  });
  expect(median).toBeLessThan(2_000);
});
