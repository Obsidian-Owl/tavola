import { expect, type Page, test } from "@playwright/test";
import { readChartFixture } from "./support/chart-fixtures.ts";
import { buildFrontMatter, openViewer, showFile } from "./support/open-viewer.ts";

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

test("an invalid block cannot take a viewer id from a chart or a footnote", async ({ page }) => {
  await openViewer(page);
  const text = [
    buildFrontMatter("Taken ids"),
    "# Taken ids",
    "",
    "```dataset",
    "id: tav:chart-description-1",
    "title: Not valid",
    "```",
    "",
    "```dataset",
    "id: tav:fn-1",
    "title: Not valid either",
    "```",
    "",
    "A note.[^first]",
    "",
    "[^first]: The note text.",
    "",
    "```chart",
    "id: sales",
    "type: bar",
    "title: Units by region",
    "description: The chart description.",
    "data:",
    "  fields:",
    "    region: string",
    "    units: integer",
    "  csv: |",
    "    region,units",
    "    APAC,3",
    "x: region",
    "y: units",
    "```",
    "",
  ].join("\n");
  await showFile(page, { name: "taken.tavola.md", bytes: Buffer.from(text) });
  const svg = page.locator("figure.tav-chart#sales svg[role='graphics-document']");
  await expect(svg).toBeVisible({ timeout: 10_000 });
  await expect(svg).toHaveAccessibleDescription("The chart description.");
  await expect(page.locator('[id="tav:chart-description-1"]')).toHaveCount(1);
  await expect(page.locator('[id="tav:fn-1"]')).toHaveCount(1);
  await expect(page.locator('[id="tav:fn-1"]')).toHaveJSProperty("tagName", "LI");
  await page.screenshot({ path: test.info().outputPath("033-taken-ids.png") });
});

/** A small valid chart block with its own id and title. */
function buildChart(count: number): string {
  return [
    "```chart",
    `id: chart-${count}`,
    "type: bar",
    `title: Chart ${count}`,
    "data:",
    "  fields:",
    "    region: string",
    "    units: integer",
    "  csv: |",
    "    region,units",
    "    APAC,3",
    "x: region",
    "y: units",
    "```",
    "",
  ].join("\n");
}

test("a file with 101 charts draws 100 and shows the source of the last one", async ({ page }) => {
  await openViewer(page);
  const charts = Array.from({ length: 101 }, (_unused, index) => buildChart(index + 1));
  const text = [buildFrontMatter("Many charts"), "# Many charts", "", ...charts].join("\n");
  await showFile(page, { name: "many.tavola.md", bytes: Buffer.from(text) });
  await expect(page.locator("figure.tav-chart")).toHaveCount(100);
  const last = page.locator("figure.tav-rich-block#chart-101");
  await expect(last).toContainText("Chart 101");
  await expect(last).toContainText("more than 100 charts");
  await last.scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("033-chart-limit.png") });
});

test("a heading slug outside the id rule stays the target of its contents link", async ({
  page,
}) => {
  await openViewer(page);
  const text = [
    buildFrontMatter("Slugs"),
    "# Slugs",
    "",
    "## 2026 Results",
    "",
    "## Résumé",
    "",
    "## foo_bar",
    "",
  ].join("\n");
  await showFile(page, { name: "slugs.tavola.md", bytes: Buffer.from(text) });
  await expect(page.locator('h2[id="2026-results"]')).toHaveCount(1);
  await expect(page.locator('h2[id="résumé"]')).toHaveCount(1);
  await expect(page.locator('h2[id="foo_bar"]')).toHaveCount(1);
  await page.screenshot({ path: test.info().outputPath("033-heading-slugs.png") });
});

/** The fill of the first data mark, and the first category token, as the browser computes them. */
async function readColours(page: Page): Promise<{ mark: string; token: string }> {
  const mark = await page
    .locator("figure.tav-chart svg [role='graphics-symbol']")
    .first()
    .evaluate((element) => getComputedStyle(element).fill);
  const token = await page.locator("article.tav-doc").evaluate((article) => {
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    probe.style.fill = getComputedStyle(article).getPropertyValue("--tav-chart-category-1").trim();
    article.append(probe);
    const colour = getComputedStyle(probe).fill;
    probe.remove();
    return colour;
  });
  return { mark, token };
}

test("a chart takes the colours of the file theme and follows the colour scheme switch", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openViewer(page);
  const plain = [
    buildFrontMatter("Plain"),
    "# Plain",
    "",
    buildChart(1).replace("title: Chart 1", "title: Chart 1\ndescription: Units."),
  ].join("\n");
  await showFile(page, { name: "plain.tavola.md", bytes: Buffer.from(plain) });
  await expect(page.locator("figure.tav-chart svg [role='graphics-symbol']")).toHaveCount(1);
  await expect.poll(async () => (await readColours(page)).token).not.toBe("");
  const builtIn = await readColours(page);
  expect(builtIn.mark).toBe(builtIn.token);

  const themed = plain
    .replace("title: Plain", "title: Themed\ntheme: tavola-contrast")
    .replace("# Plain", "# Themed");
  await showFile(page, { name: "themed.tavola.md", bytes: Buffer.from(themed) });
  await expect(page.locator("article.tav-doc h1")).toHaveText("Themed");
  await expect(page.locator("figure.tav-chart svg [role='graphics-symbol']")).toHaveCount(1);
  // The chart draws after the text, so the check waits for its mark to take the theme colour.
  await expect.poll(async () => (await readColours(page)).mark).not.toBe(builtIn.mark);
  const light = await readColours(page);
  expect(light.mark).toBe(light.token);
  expect(light.mark).not.toBe(builtIn.mark);

  const scheme = page.getByRole("radiogroup", { name: "Colour scheme" });
  await scheme.getByRole("radio", { name: "Dark" }).check();
  await expect.poll(async () => (await readColours(page)).mark).not.toBe(light.mark);
  const dark = await readColours(page);
  expect(dark.mark).toBe(dark.token);
  await page.screenshot({ path: test.info().outputPath("033-theme-dark.png") });

  await scheme.getByRole("radio", { name: "Light" }).check();
  await expect.poll(async () => (await readColours(page)).mark).toBe(light.mark);
  await page.screenshot({ path: test.info().outputPath("033-theme-light.png") });
});

/** In each scene frame, the Worker that runs Vega never answers. */
async function silenceSceneWorkers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (window === window.top) return;
    class SilentWorker extends EventTarget {
      postMessage(): void {}
      terminate(): void {}
    }
    Reflect.set(window, "Worker", SilentWorker);
  });
}

test("a frame that never replies stops at the chart time limit, and the next chart gets a fresh frame", async ({
  page,
}) => {
  await silenceSceneWorkers(page);
  await page.addInitScript(() => {
    if (window !== window.top) return;
    const frames = new Set<Element>();
    Reflect.set(window, "sceneFrames", frames);
    new MutationObserver(() => {
      for (const frame of document.querySelectorAll("iframe[title='Tavola scene frame']"))
        frames.add(frame);
    }).observe(document, { childList: true, subtree: true });
  });
  await openViewer(page);
  await showFile(page, readChartFixture("chart-types.tavola.md"));
  const figures = page.locator("figure.tav-chart");
  await expect(figures.first().locator(".tav-chart-status")).toHaveText(
    "The viewer cannot show this chart. The chart took too long to draw.",
    { timeout: 10_000 },
  );
  await expect(figures.first().locator("table tbody tr").first()).toBeVisible();
  await expect(figures.nth(1).locator(".tav-chart-status")).toHaveText(
    "The viewer cannot show this chart. The chart took too long to draw.",
    { timeout: 10_000 },
  );
  // Each timed-out frame went, so at most one frame stays, and the second chart had a new one.
  await expect(page.locator("iframe[title='Tavola scene frame']")).toHaveCount(1);
  const made = await page.evaluate(() => {
    const frames: unknown = Reflect.get(window, "sceneFrames");
    return frames instanceof Set ? frames.size : 0;
  });
  expect(made).toBeGreaterThanOrEqual(2);
});

test("a chart that names a dataset with a schema fault gives that fault as its reason", async ({
  page,
}) => {
  await openViewer(page);
  const text = [
    buildFrontMatter("Bad dataset"),
    "# Bad dataset",
    "",
    "```dataset",
    "id: sales",
    "title: No fields",
    "```",
    "",
    "```chart",
    "id: units",
    "type: bar",
    "title: Units by region",
    "description: The chart description.",
    "data: sales",
    "x: region",
    "y: units",
    "```",
    "",
  ].join("\n");
  await showFile(page, { name: "bad-dataset.tavola.md", bytes: Buffer.from(text) });
  await expect(page.locator("figure.tav-chart .tav-chart-status")).toHaveText(
    "The viewer cannot show this chart. The dataset does not match the dataset schema.",
  );
});

test("the charts of a file stop at the total time limit for all blocks", async ({ page }) => {
  test.setTimeout(60_000);
  await silenceSceneWorkers(page);
  // A tall page puts every chart near the viewport, so each one asks the frame in turn.
  await page.setViewportSize({ width: 1_280, height: 12_000 });
  await openViewer(page);
  await showFile(page, readChartFixture("chart-types.tavola.md"));
  const total = page.locator(".tav-chart-status", {
    hasText: "The charts of this file took too long to draw in total.",
  });
  await expect(total.first()).toBeVisible({ timeout: 20_000 });
  // Five charts of 2 s each spend the 10 s total, so the rest fail at once.
  const statuses = await page.locator(".tav-chart-status").allTextContents();
  expect(statuses.filter((text) => text.includes("in total")).length).toBeGreaterThanOrEqual(2);
});
