import { type Browser, expect } from "@playwright/test";
import { openViewer, pickFile, type ViewerFile, waitForDocument } from "./open-viewer.ts";

/** One open of a file: its first screen time and the screenshot that proves the first screen. */
export interface FirstScreen {
  /** Milliseconds from the reader's pick to the first frame after the doc view shows. */
  milliseconds: number;
  screenshot: Buffer;
}

/**
 * Open `file` once in a new browser context, so no cache from an earlier open helps, at a
 * 390 px viewport and a CPU throttle. The clock runs in the page. It starts at the change event
 * of the file picker and stops at the first frame after the doc view joins the page. So the time
 * of the test tool, which sends the file bytes over the DevTools protocol, is not counted.
 */
export async function timeFirstScreen(
  browser: Browser,
  file: ViewerFile,
  throttle: number,
): Promise<FirstScreen> {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  try {
    const page = await context.newPage();
    await openViewer(page);
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: throttle });
    await page.evaluate(() => {
      Reflect.set(window, "pickedAt", Number.NaN);
      Reflect.set(window, "shownAt", Number.NaN);
      document.addEventListener(
        "change",
        () => {
          Reflect.set(window, "pickedAt", performance.now());
        },
        { capture: true, once: true },
      );
      const observer = new MutationObserver(() => {
        if (document.querySelector("article.tav-doc") === null) return;
        observer.disconnect();
        // A task queued from an animation frame callback runs after that frame paints.
        requestAnimationFrame(() =>
          setTimeout(() => {
            Reflect.set(window, "shownAt", performance.now());
          }),
        );
      });
      observer.observe(document.body, { childList: true, subtree: true });
    });
    await pickFile(page, file);
    await waitForDocument(page);
    await expect(page.locator("article.tav-doc h1")).toBeInViewport();
    await expect
      .poll(() => page.evaluate(() => Number(Reflect.get(window, "shownAt"))))
      .not.toBeNaN();
    const picked = await page.evaluate(() => Number(Reflect.get(window, "pickedAt")));
    const shown = await page.evaluate(() => Number(Reflect.get(window, "shownAt")));
    expect(picked).not.toBeNaN();
    return { milliseconds: shown - picked, screenshot: await page.screenshot() };
  } finally {
    await context.close();
  }
}

/** The middle value of an odd number of values. */
export function median(values: readonly number[]): number {
  const sorted = values.toSorted((first, second) => first - second);
  return sorted[(sorted.length - 1) / 2] ?? Number.NaN;
}
