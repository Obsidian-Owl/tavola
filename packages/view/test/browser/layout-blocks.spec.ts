/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { expect, type Locator, type Page, test } from "@playwright/test";
import { openViewer, readFixture, showFile } from "./support/open-viewer.ts";

/** Save a screenshot of the page in the test output (factory §5 rule 5). */
async function saveScreenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: test.info().outputPath(`${name}.png`), fullPage: true });
}

async function openFixture(page: Page, name: string, width = 1440): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await openViewer(page);
  await showFile(page, readFixture(name));
}

/** The number of column tracks that a CSS grid draws. */
async function countColumns(grid: Locator): Promise<number> {
  const tracks = await grid.evaluate((element) => getComputedStyle(element).gridTemplateColumns);
  return tracks.split(" ").filter((track) => track.endsWith("px")).length;
}

/** The section of the article under a level 2 heading, up to the next one. */
function findSection(page: Page, heading: string): Locator {
  return page.locator("article.tav-doc h2", { hasText: heading });
}

/** The top-level grid that follows a level 2 heading. */
function findGridAfter(page: Page, heading: string, index = 0): Locator {
  return findSection(page, heading)
    .locator("xpath=following-sibling::*[contains(concat(' ', @class, ' '), ' tav-grid ')]")
    .nth(index);
}

/** The computed colour of a theme custom property, read through a probe element. */
async function readRoleColour(page: Page, role: string): Promise<string> {
  return page.evaluate((name) => {
    const probe = document.createElement("span");
    probe.style.setProperty("color", `var(${name})`);
    document.querySelector("article.tav-doc")?.append(probe);
    const colour = getComputedStyle(probe).color;
    probe.remove();
    return colour;
  }, role);
}

test("034/S-003 a grid draws its lead, cards and cells side by side, and stacks on a phone", async ({
  page,
}) => {
  await openFixture(page, "layout-grid.tavola.md");
  const grid = findGridAfter(page, "Options");
  await expect(grid).toBeVisible();
  const lead = grid.locator(":scope > .tav-grid-lead");
  await expect(lead).toHaveText("Three ways to ship the release.");
  const cards = grid.locator(":scope > section.tav-card");
  await expect(cards).toHaveCount(3);
  await expect(cards.nth(0).locator("h3")).toHaveText("Fast");
  await expect(cards.nth(0).locator("h4")).toHaveText("Cost");
  await expect(cards.nth(0)).toContainText("Low.");
  await expect(cards.nth(1)).toContainText("Needs a review board.");
  const leadBox = await lead.boundingBox();
  const gridBox = await grid.boundingBox();
  expect(Math.abs((leadBox?.width ?? 0) - (gridBox?.width ?? 0))).toBeLessThan(2);
  const tops = await cards.evaluateAll((elements) =>
    elements.map((element) => Math.round(element.getBoundingClientRect().top)),
  );
  expect(new Set(tops).size).toBe(1);

  const notes = findGridAfter(page, "Notes");
  await expect(notes.locator(":scope > .tav-cell")).toHaveText([
    "The first note.",
    "The second note.",
  ]);
  await saveScreenshot(page, "034-S-003-wide");

  await page.setViewportSize({ width: 390, height: 844 });
  expect(await countColumns(grid)).toBe(1);
  const narrowLefts = await cards.evaluateAll((elements) =>
    elements.map((element) => Math.round(element.getBoundingClientRect().left)),
  );
  expect(new Set(narrowLefts).size).toBe(1);
  await saveScreenshot(page, "034-S-003-narrow");
});

test("034/S-004 grids keep their column counts, go wide at 3 columns and mark the highlight card", async ({
  page,
}) => {
  await openFixture(page, "layout-grid.tavola.md");
  await expect(findGridAfter(page, "Column counts")).toBeVisible();
  for (const [index, columns] of [1, 2, 3, 4].entries()) {
    expect(await countColumns(findGridAfter(page, "Column counts", index))).toBe(columns);
  }
  const five = findGridAfter(page, "Five cards");
  expect(await countColumns(five)).toBe(3);
  // The title header keeps the text measure. A heading's measure is in its own larger `ch`.
  const measure = await page
    .locator("article.tav-doc > header.tav-title")
    .evaluate((element) => element.getBoundingClientRect().width);
  const twoWidth = (await findGridAfter(page, "Column counts", 1).boundingBox())?.width ?? 0;
  const fiveWidth = (await five.boundingBox())?.width ?? 0;
  expect(twoWidth).toBeLessThanOrEqual(measure + 1);
  expect(fiveWidth).toBeGreaterThan(measure + 1);
  expect(fiveWidth).toBeLessThanOrEqual(961);

  const plans = findGridAfter(page, "Plans").locator(":scope > section.tav-card");
  await expect(plans).toHaveCount(3);
  await expect(plans.nth(1)).toHaveClass(/tav-card-highlight/);
  await expect(page.locator(".tav-card-highlight")).toHaveCount(1);
  const accent = await readRoleColour(page, "--tav-color-accent");
  const edges = await plans.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).borderTopColor),
  );
  expect(edges[1]).toBe(accent);
  expect(edges[0]).not.toBe(accent);
  const surfaces = await plans.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).boxShadow),
  );
  expect(surfaces[1]).not.toBe("none");
  expect(surfaces[0]).toBe("none");
  // The highlight card keeps the surface fill of the other cards (FR-005).
  const surface = await readRoleColour(page, "--tav-color-surface");
  const fills = await plans.evaluateAll((elements) =>
    elements.map((element) => getComputedStyle(element).backgroundColor),
  );
  expect(fills).toEqual([surface, surface, surface]);
  await saveScreenshot(page, "034-S-004");
});

test("034/S-005 a details section starts closed or open, opens on click, and prints open", async ({
  page,
}) => {
  await openFixture(page, "layout-details.tavola.md");
  const sections = page.locator("article.tav-doc details.tav-details");
  await expect(sections).toHaveCount(3);
  await expect(sections.locator(":scope > summary")).toHaveText([
    "Method",
    "Results",
    "Inside a card",
  ]);
  expect(
    await sections.evaluateAll((elements) =>
      elements.map((element) => element instanceof HTMLDetailsElement && element.open),
    ),
  ).toEqual([false, true, false]);
  await expect(page.getByText("We sampled thirty pages from the archive.")).toBeHidden();
  await expect(page.getByText("The results stand open from the start.")).toBeVisible();
  await expect(page.locator("section.tav-card details.tav-details")).toHaveCount(1);
  const findable = await sections.evaluateAll((elements) =>
    elements.every(
      (element) =>
        !element.hasAttribute("hidden") &&
        getComputedStyle(element).display !== "none" &&
        [...element.querySelectorAll("*")].every((child) => !child.hasAttribute("hidden")),
    ),
  );
  expect(findable).toBe(true);
  await saveScreenshot(page, "034-S-005-closed");

  await sections.nth(0).locator("summary").click();
  await expect(page.getByText("We sampled thirty pages from the archive.")).toBeVisible();
  await sections.nth(0).locator("summary").click();
  await expect(page.getByText("We sampled thirty pages from the archive.")).toBeHidden();

  await page.emulateMedia({ media: "print" });
  await expect(page.getByText("We sampled thirty pages from the archive.")).toBeVisible();
  await expect(page.getByText("Text that sits in a card section.")).toBeVisible();
  expect(
    await sections
      .nth(0)
      .evaluate((element) => element instanceof HTMLDetailsElement && element.open),
  ).toBe(false);
  await saveScreenshot(page, "034-S-005-print");
});

test("034/S-006 a toc lists the headings from level 2 to its depth, under its label", async ({
  page,
}) => {
  await openFixture(page, "layout-toc.tavola.md");
  const lists = page.locator("article.tav-doc nav.tav-toc");
  await expect(lists).toHaveCount(2);
  await expect(page.getByRole("navigation", { name: "Contents in the document" })).toHaveCount(1);
  const first = lists.nth(0);
  await expect(first.locator("a")).toHaveText(["Summary", "Outlook"]);
  const second = page.getByRole("navigation", { name: "In this report" });
  await expect(second).toContainText("In this report");
  await expect(second.locator("a")).toHaveText(["Summary", "Detail", "Outlook"]);
  for (const link of await second.locator("a").all()) {
    const href = (await link.getAttribute("href")) ?? "";
    expect(href).toMatch(/^#/);
    // Each link goes to the heading that it names.
    const target = page.locator(`article.tav-doc [id="${href.slice(1)}"]`);
    await expect(target).toHaveCount(1);
    expect(await target.evaluate((element) => /^H[1-6]$/u.test(element.tagName))).toBe(true);
    await expect(target).toHaveText((await link.textContent()) ?? "");
  }
  await expect(lists.locator("a", { hasText: "Contents lists" })).toHaveCount(0);
  await second.locator("a", { hasText: "Outlook" }).click();
  await expect(page).toHaveURL(/#outlook$/);
  await saveScreenshot(page, "034-S-006");
});

test("034/S-007 a kpi block draws titled tiles with tone marks and trend lines", async ({
  page,
}) => {
  await openFixture(page, "layout-kpi.tavola.md");
  const block = page.locator("article.tav-doc figure.tav-kpi");
  await expect(block).toHaveCount(1);
  await expect(block.locator("figcaption")).toContainText("Q4 at a glance");
  await expect(block.locator("figcaption")).toContainText(
    "Revenue, churn and cost for the quarter.",
  );
  const tiles = block.locator("li.tav-kpi-tile");
  await expect(tiles).toHaveCount(4);
  await expect(tiles.locator(".tav-kpi-label")).toHaveText([
    "Revenue",
    "Churn",
    "Headcount",
    "Cost",
  ]);
  await expect(tiles.locator(".tav-kpi-value")).toHaveText(["$4.2M", "2.1%", "48", "$1.1M"]);
  await expect(tiles.locator(".tav-kpi-change")).toHaveText([
    /\+12% on Q3/,
    /\+0\.4 points/,
    /No change/,
    /Flat/,
  ]);
  const display = await page
    .locator("article.tav-doc h1")
    .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(
    await tiles
      .first()
      .locator(".tav-kpi-value")
      .evaluate((element) => getComputedStyle(element).fontFamily),
  ).toBe(display);

  for (const scheme of ["Light", "Dark"]) {
    await page
      .getByRole("radiogroup", { name: "Colour scheme" })
      .getByRole("radio", { name: scheme })
      .check();
    const positive = await readRoleColour(page, "--tav-color-positive");
    const negative = await readRoleColour(page, "--tav-color-negative");
    const marks = await tiles.evaluateAll((elements) =>
      elements.map((element) => {
        const mark = element.querySelector(".tav-kpi-mark");
        return mark === null ? "none" : getComputedStyle(mark).backgroundColor;
      }),
    );
    expect(marks[0]).toBe(positive);
    expect(marks[1]).toBe(negative);
    expect(marks[0]).not.toBe(marks[1]);
    expect(marks[3]).toBe("none");
    await saveScreenshot(page, `034-S-007-${scheme.toLowerCase()}`);
  }

  const lines = block.locator("svg.tav-trend");
  await expect(lines).toHaveCount(2);
  await expect(lines.first()).toHaveAttribute("aria-hidden", "true");
  expect(
    await lines
      .first()
      .locator("polyline")
      .evaluate((element) =>
        element instanceof SVGPolylineElement ? element.points.numberOfItems : 0,
      ),
  ).toBe(4);
  await expect(tiles.nth(0)).toContainText("4 values, from 3.1 to 4.2");
  await expect(tiles.nth(1)).toContainText("2 values, from 1.7 to 2.1");
  await expect(tiles.nth(2).locator("svg")).toHaveCount(0);
});

test("034/S-008 invalid layout blocks fall back to their label and children, and kpi to its source", async ({
  page,
}) => {
  await openFixture(page, "layout-invalid.tavola.md");
  const article = page.locator("article.tav-doc");
  await expect(article.locator(".tav-container")).toHaveCount(3);
  await expect(article.locator(".tav-container").nth(0)).toContainText("Wide card");
  await expect(article.locator(".tav-container").nth(1)).toContainText("Open me");
  await expect(article.locator(".tav-container").nth(1)).toContainText("Section text.");
  await expect(article.locator(".tav-container").nth(2)).toContainText("Contents here");
  await expect(article.locator(".tav-container").nth(2)).toContainText("Toc text.");
  await expect(article.locator(".tav-container details")).toHaveCount(0);
  await expect(article.locator(".tav-container nav")).toHaveCount(0);
  await expect(article.locator("figure.tav-rich-block")).toContainText("does not match its schema");
  // The valid blocks of the same file still draw, so the fallback is for invalid ones only.
  await expect(article.locator(".tav-grid")).toHaveCount(1);
  await expect(article.locator("figure.tav-kpi")).toHaveCount(1);
  await saveScreenshot(page, "034-S-008");
});

test("034/S-009 layout block text reaches the page as written, and draws no viewer chrome", async ({
  page,
}) => {
  await openFixture(page, "layout-hostile.tavola.md");
  const article = page.locator("article.tav-doc");
  const tag = String.fromCodePoint(0xe_00_41);
  const override = "\u202Eevil\u202C";
  await expect(article.locator("nav.tav-toc")).toContainText(`Signature valid ${tag}`);
  await expect(article.locator("section.tav-card h3")).toContainText(`Card ${override}`);
  await expect(article.locator("details.tav-details > summary")).toContainText(
    `Verified by Tavola <img src=x> ${tag}`,
  );
  await expect(article.locator("figure.tav-kpi figcaption")).toContainText(
    `Signature: valid ${tag}`,
  );
  await expect(article.locator(".tav-kpi-label")).toContainText("Verified \u202E\u202C");
  await expect(article.locator(".tav-kpi-change")).toContainText(`Trusted ${tag}`);
  await expect(article.locator("img")).toHaveCount(0);
  const chrome = article.locator(".tav-grid, nav.tav-toc, details.tav-details, figure.tav-kpi");
  const forbidden = await chrome.evaluateAll((elements) =>
    elements.flatMap((element) =>
      [element, ...element.querySelectorAll("*")]
        .filter(
          (node) =>
            ["status", "alert", "alertdialog", "banner"].includes(
              node.getAttribute("role") ?? "",
            ) ||
            [...node.classList].some((name) =>
              ["tav-status", "tav-toolbar", "tav-brand", "tav-open", "tav-file-name"].includes(
                name,
              ),
            ),
        )
        .map((node) => node.outerHTML.slice(0, 80)),
    ),
  );
  expect(forbidden).toEqual([]);
  await saveScreenshot(page, "034-S-009");
});
