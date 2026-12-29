/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { expect, type Locator, type Page, test } from "@playwright/test";
import { readChartFixture } from "./support/chart-fixtures.ts";
import { openViewer, showFile } from "./support/open-viewer.ts";

/** Scene format §4: the only elements and attributes that the renderer writes. */
const ELEMENTS = new Set(["svg", "g", "rect", "circle", "line", "path", "text", "clippath"]);
const ATTRIBUTES = new Set([
  "x",
  "y",
  "width",
  "height",
  "rx",
  "cx",
  "cy",
  "r",
  "x1",
  "y1",
  "x2",
  "y2",
  "d",
  "transform",
  "fill",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "opacity",
  "font-family",
  "font-size",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "role",
  "aria-label",
  "aria-roledescription",
  // The root points at the description in the figure caption (FR-009).
  "aria-describedby",
  "tabindex",
  "clip-path",
  // The renderer makes the id of each clipPath, and the viewBox of the root from numbers.
  "id",
  "viewbox",
]);

async function findChart(page: Page, id: string): Promise<Locator> {
  const figure = page.locator(`figure.tav-chart#${id}`);
  await expect(figure).toBeAttached();
  await figure.scrollIntoViewIfNeeded();
  await expect(figure.locator("svg[role='graphics-document']")).toBeVisible({ timeout: 10_000 });
  return figure;
}

/** Each element and attribute of the chart SVG that scene format §4 does not allow. */
async function findForeignMarkup(figure: Locator): Promise<string[]> {
  const [elements, attributes] = [[...ELEMENTS], [...ATTRIBUTES]];
  return figure
    .locator("svg")
    .first()
    .evaluate(
      (root, [allowedElements, allowedAttributes]) => {
        const found: string[] = [];
        for (const element of [root, ...root.querySelectorAll("*")]) {
          const name = element.localName.toLowerCase();
          if (!allowedElements.includes(name)) found.push(`<${name}>`);
          for (const attribute of element.attributes) {
            const attributeName = attribute.name.toLowerCase();
            if (!allowedAttributes.includes(attributeName)) found.push(`${name}[${attributeName}]`);
            if (/url\(|javascript:|https?:/i.test(attribute.value) && attributeName !== "clip-path")
              found.push(`${name}[${attributeName}=${attribute.value}]`);
          }
        }
        return found;
      },
      [elements, attributes] as const,
    );
}

test("033/S-009 each chart has graphics roles, mark labels, legends, direct labels, one tab stop and its data", async ({
  page,
}) => {
  await openViewer(page);
  await showFile(page, readChartFixture("chart-types.tavola.md"));
  const cases: [string, string, string, string[]][] = [
    ["line-two", "line chart", "Revenue and cost by quarter", ["Revenue (AUD m)", "Cost (AUD m)"]],
    ["bar-stacked", "bar chart", "Revenue by quarter and region", ["APAC", "EMEA"]],
    ["pie", "pie chart", "Revenue share by region, Q4", ["APAC", "EMEA"]],
  ];
  for (const [id, kind, title, labels] of cases) {
    const figure = await findChart(page, id);
    // The title and the description are the visible caption and the accessible name.
    await expect(page.getByRole("figure", { name: title })).toHaveCount(1);
    await expect(figure.locator("figcaption")).toContainText(title);
    const svg = figure.locator("svg[role='graphics-document']");
    await expect(svg).toHaveAttribute("aria-roledescription", kind);
    await expect(svg).toHaveAttribute("aria-label", title);
    // The description in the caption is the accessible description of the chart.
    const description = (await figure.locator(".tav-chart-description").textContent()) ?? "";
    expect(description.length).toBeGreaterThan(0);
    await expect(svg).toHaveAccessibleDescription(description);
    // Each data mark is a graphics symbol, labelled from its scene detail.
    const marks = svg.locator("[role='graphics-symbol']");
    expect(await marks.count()).toBeGreaterThan(1);
    for (const label of await marks.evaluateAll((symbols) =>
      symbols.map((symbol) => symbol.getAttribute("aria-label")),
    )) {
      expect(label?.length ?? 0).toBeGreaterThan(0);
    }
    // A text legend for two or more groups, end labels on lines, direct labels on slices.
    const texts = await svg.locator("text").allTextContents();
    for (const label of labels) expect(texts.join("|")).toContain(label);
    // One tab stop for each chart.
    const stops = await figure
      .locator("[tabindex]")
      .evaluateAll((stopElements) => stopElements.map((stop) => stop.getAttribute("tabindex")));
    expect(stops).toEqual(["0"]);
    expect(await findForeignMarkup(figure)).toEqual([]);
  }
  const stacked = page.locator("figure.tav-chart#bar-stacked");
  const label = await stacked
    .locator("[role='graphics-symbol']")
    .evaluateAll((symbols) => symbols.map((symbol) => symbol.getAttribute("aria-label") ?? ""));
  expect(
    label.some((text) => text.includes("Q1") && text.includes("APAC") && text.includes("120")),
  ).toBe(true);
  // "Show data" opens the resolved table under the chart.
  await stacked.getByRole("button", { name: "Show data" }).click();
  const resolved = stacked.locator("table");
  await expect(resolved).toBeVisible();
  await expect(resolved.locator("thead")).toContainText("Revenue (AUD m)");
  await expect(resolved.locator("tbody tr")).toHaveCount(8);
  await page.screenshot({ path: test.info().outputPath("033-S-009.png"), fullPage: true });
});

/** The colour of the first data mark of a chart, as the browser computes it. */
async function readMarkColour(figure: Locator): Promise<string> {
  return figure
    .locator("svg [role='graphics-symbol']")
    .first()
    .evaluate((mark) => getComputedStyle(mark).fill);
}

/** The first category colour of the doc view tokens, as the browser computes it. */
async function readTokenColour(page: Page): Promise<string> {
  return page.locator("article.tav-doc").evaluate((article) => {
    const probe = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    probe.style.fill = getComputedStyle(article).getPropertyValue("--tav-chart-category-1").trim();
    article.append(probe);
    const colour = getComputedStyle(probe).fill;
    probe.remove();
    return colour;
  });
}

test("033/S-010 a chart draws again in the dark category colours after a colour scheme change", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await openViewer(page);
  await showFile(page, readChartFixture("chart-types.tavola.md"));
  const figure = await findChart(page, "bar-sorted");
  const lightToken = await readTokenColour(page);
  expect(lightToken).not.toBe("");
  expect(await readMarkColour(figure)).toBe(lightToken);
  await page.screenshot({ path: test.info().outputPath("033-S-010-light.png") });
  await page.emulateMedia({ colorScheme: "dark" });
  const darkToken = await readTokenColour(page);
  expect(darkToken).not.toBe(lightToken);
  await expect.poll(() => readMarkColour(figure)).toBe(darkToken);
  await page.screenshot({ path: test.info().outputPath("033-S-010-dark.png") });
});
