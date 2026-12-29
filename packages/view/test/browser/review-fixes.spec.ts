import { expect, test } from "@playwright/test";
import {
  buildAssetFile,
  buildFrontMatter,
  openViewer,
  pickFile,
  waitForDocument,
} from "./support/open-viewer.ts";

// Each browser test saves a screenshot (factory README §5 rule 5).
test.afterEach(async ({ page }, testInfo) => {
  await page.screenshot({ path: testInfo.outputPath(`028-review-${testInfo.testId}.png`) });
});

function toFile(name: string, text: string): { name: string; bytes: Buffer } {
  return { name, bytes: Buffer.from(text, "utf8") };
}

test("a heading slug stays a link target when the heading has an explicit id", async ({ page }) => {
  await openViewer(page);
  const text = `${buildFrontMatter("Aliases")}\n# Aliases\n\n## Revenue<!-- id: stable -->\n\n## Costs\n\n[By slug](#revenue)\n`;
  await pickFile(page, toFile("aliases.tavola.md", text));
  await waitForDocument(page);
  const heading = page.locator("article.tav-doc h2").first();
  await expect(heading).toHaveId("stable");
  await expect(heading.locator("#revenue")).toBeAttached();
  // An explicit id wins over another heading's slug: no alias steals it.
  await expect(page.locator("article.tav-doc #costs")).toHaveCount(1);
});

test("an ordinary comment in a heading shows as hidden content, and stays out of the title", async ({
  page,
}) => {
  await openViewer(page);
  const text = `---\ntavola: "1.0"\n---\n\n# Revenue<!-- a secret note -->\n\nBody.\n`;
  await pickFile(page, toFile("comment.tavola.md", text));
  await waitForDocument(page);
  const comment = page.locator("article.tav-doc h1 details.tav-comment");
  await expect(comment.locator("summary")).toHaveText("Hidden comment");
  await expect(page).toHaveTitle("Revenue · Tavola");
});

test("a slow read of an older file never replaces a newer file", async ({ page }) => {
  // The first read takes 500 ms, so it ends after the second.
  await page.addInitScript(() => {
    let calls = 0;
    File.prototype.arrayBuffer = function slowFirst(this: File) {
      calls += 1;
      const result = new Response(this).arrayBuffer();
      return calls === 1
        ? new Promise((resolve) => setTimeout(() => resolve(result), 500))
        : result;
    };
  });
  await openViewer(page);
  await pickFile(page, toFile("old.tavola.md", `${buildFrontMatter("Old")}\n# Old\n`));
  await pickFile(page, toFile("new.tavola.md", `${buildFrontMatter("New")}\n# New\n`));
  await waitForDocument(page);
  await page.waitForTimeout(800);
  await expect(page.locator("article.tav-doc h1")).toHaveText("New");
  await expect(page).toHaveTitle("New · Tavola");
});

test("a titled callout shows its title, and a layout container shows its label then its children", async ({
  page,
}) => {
  await openViewer(page);
  const text = `${buildFrontMatter("Layout")}\n# Layout\n\n> [!WARNING]\n> **Migration risk**\n> The cut-over needs a weekend.\n\n:::grid[Regions]\n### APAC\nGrew fastest.\n### EMEA\nFlat.\n:::\n`;
  await pickFile(page, toFile("layout.tavola.md", text));
  await waitForDocument(page);
  const alert = page.locator("aside.tav-alert-warning");
  await expect(alert.locator("p.tav-alert-label")).toHaveText("Warning");
  await expect(alert.locator("p.tav-alert-title")).toHaveText("Migration risk");
  await expect(alert.locator("p").last()).toHaveText("The cut-over needs a weekend.");
  // A valid grid draws as a grid (feature 034), and keeps its label as text.
  const grid = page.locator("div.tav-grid");
  await expect(grid.locator("p.tav-grid-label")).toHaveText("Regions");
  await expect(grid.locator("section.tav-card h3")).toHaveText(["APAC", "EMEA"]);
});

/** The first 24 bytes of a PNG: the signature and an IHDR that declares the size. */
function buildPngHeader(width: number, height: number): Buffer {
  const bytes = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12, "latin1");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  return bytes;
}

test("an image over the raster limit of pins §10 shows its alt text, with no blob URL", async ({
  page,
}) => {
  await openViewer(page);
  const body = `${buildFrontMatter("Images")}\n# Images\n\n![Small](assets/small.png)\n\n![Huge](assets/huge.png)\n`;
  await pickFile(
    page,
    buildAssetFile(body, [
      { path: "assets/small.png", mediaType: "image/png", bytes: buildPngHeader(2, 2) },
      { path: "assets/huge.png", mediaType: "image/png", bytes: buildPngHeader(20_000, 20_000) },
    ]),
  );
  await waitForDocument(page);
  await expect(page.locator("article.tav-doc img")).toHaveCount(1);
  await expect(page.locator("article.tav-doc img")).toHaveAttribute("alt", "Small");
  await expect(page.locator("article.tav-doc span.tav-image-missing")).toHaveText("Huge");
});

test("the contents list holds a heading inside a quote, and marks it current", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 });
  await openViewer(page);
  const filler = "Text.\n\n".repeat(40);
  const text = `${buildFrontMatter("Nested")}\n# Nested\n\n${filler}> ## Quoted part\n>\n> Inside.\n\n${filler}`;
  await pickFile(page, toFile("nested.tavola.md", text));
  await waitForDocument(page);
  const panel = page.locator("nav.tav-contents-panel");
  await expect(panel.getByRole("link", { name: "Quoted part" })).toBeAttached();
  await page.locator("blockquote h2").evaluate((heading) => heading.scrollIntoView());
  await expect(panel.getByRole("link", { name: "Quoted part" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("footnote ids never collide with a heading id such as fn-1", async ({ page }) => {
  await openViewer(page);
  const text = `${buildFrontMatter("Notes")}\n# Notes\n\n## fn-1\n\n## fnref-1\n\nA claim.[^a]\n\n[^a]: The source.\n`;
  await pickFile(page, toFile("notes.tavola.md", text));
  await waitForDocument(page);
  await page.locator("sup.tav-footnote-ref a").click();
  await expect(page).toHaveURL(/#tav:fn-1$/);
  await expect(page.locator("section.tav-footnotes li")).toBeInViewport();
  await page.locator("a.tav-footnote-back").click();
  await expect(page).toHaveURL(/#tav:fnref-1$/);
});

test("a paragraph of 70,000 hard breaks renders, under the body limit", async ({ page }) => {
  await openViewer(page);
  const text = `${buildFrontMatter("Breaks")}\n${"x  \n".repeat(70_000)}x\n`;
  await pickFile(page, toFile("breaks.tavola.md", text));
  await waitForDocument(page);
  await expect(page.locator("article.tav-doc p br")).toHaveCount(70_000);
});

test("a table body row drops cells past the header's width, and a short row stays short", async ({
  page,
}) => {
  await openViewer(page);
  const text = `${buildFrontMatter("Table")}\n| Name | Value |\n|---|---|\n| A | 1 | extra |\n| B |\n`;
  await pickFile(page, toFile("table.tavola.md", text));
  await waitForDocument(page);
  const rows = page.locator("article.tav-doc tbody tr");
  await expect(rows.nth(0).locator("td")).toHaveText(["A", "1"]);
  await expect(rows.nth(1).locator("td")).toHaveText(["B"]);
});

test("a file with no contents entries uses the full width on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openViewer(page);
  const text = `${buildFrontMatter("Plain")}\nOnly a paragraph, with no heading.\n`;
  await pickFile(page, toFile("plain.tavola.md", text));
  await waitForDocument(page);
  await expect(page.locator(".tav-contents-panel")).toBeHidden();
  const width = await page.locator(".tav-main").evaluate((element) => element.clientWidth);
  expect(width).toBeGreaterThan(1000);
});

test("a file over 32 MiB is refused before it is read", async ({ page }) => {
  await openViewer(page);
  await pickFile(page, { name: "huge.tavola.md", bytes: Buffer.alloc(32 * 1024 * 1024 + 1, 0x61) });
  await expect(page.getByRole("status")).toHaveText(/over 32 MiB/);
  await expect(page.locator("article.tav-doc")).toHaveCount(0);
});

test("a wide table with many short rows builds one cell for each cell in the file", async ({
  page,
}) => {
  await openViewer(page);
  const header = `|${" c |".repeat(500)}\n|${"-|".repeat(500)}\n`;
  const text = `${buildFrontMatter("Wide")}\n${header}${"| x |\n".repeat(2000)}`;
  // Padding each row to the header width would build a million cells from this 6 KiB file.
  await pickFile(page, toFile("wide.tavola.md", text));
  await waitForDocument(page);
  await expect(page.locator("article.tav-doc tbody td")).toHaveCount(2000);
});

test("a table wider than 200 columns shows the first 200, with a notice", async ({ page }) => {
  await openViewer(page);
  // 5,000 columns over 20,000 short rows crashed the tab in Blink's table layout.
  const header = `|${" c |".repeat(5000)}\n|${"-|".repeat(5000)}\n`;
  const text = `${buildFrontMatter("Wide")}\n${header}${"| x |\n".repeat(20_000)}`;
  await pickFile(page, toFile("wide.tavola.md", text));
  await waitForDocument(page);
  await expect(page.locator("article.tav-doc thead th")).toHaveCount(200);
  await expect(page.locator("caption.tav-table-notice")).toHaveText(
    "This table has 5,000 columns. The viewer shows the first 200.",
  );
});

test("reference labels that differ by a no-break space stay distinct", async ({ page }) => {
  await openViewer(page);
  const text = `${buildFrontMatter("Refs")}\n[one][a\u00a0b] and [two][a b]\n\n[a\u00a0b]: https://example.com/one\n[a b]: https://example.com/two\n`;
  await pickFile(page, toFile("refs.tavola.md", text));
  await waitForDocument(page);
  await expect(page.getByRole("link", { name: "one" })).toHaveAttribute(
    "href",
    "https://example.com/one",
  );
  await expect(page.getByRole("link", { name: "two" })).toHaveAttribute(
    "href",
    "https://example.com/two",
  );
});

test("a scroll reads a few heading positions, not one for each heading", async ({ page }) => {
  await openViewer(page);
  const body = Array.from({ length: 5000 }, (_value, index) => `## Part ${index}\n\nText.\n`).join(
    "\n",
  );
  await pickFile(page, toFile("long.tavola.md", `${buildFrontMatter("Long")}\n# Long\n\n${body}`));
  await waitForDocument(page);
  const reads = await page.evaluate(async () => {
    let count = 0;
    // oxlint-disable-next-line typescript/unbound-method -- the test puts the same method back.
    const original = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function (this: Element) {
      count += 1;
      return original.call(this);
    };
    document.querySelector("#part-2500")?.scrollIntoView();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    Element.prototype.getBoundingClientRect = original;
    return count;
  });
  // A binary search over 5,001 headings reads about 13 positions.
  expect(reads).toBeLessThan(100);
  await expect(page.locator(".tav-contents-panel a[aria-current='true']")).toHaveText("Part 2500");
});

test("a contents link puts its heading below the sticky toolbar", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openViewer(page);
  const body = Array.from(
    { length: 40 },
    (_value, index) => `## Part ${index}\n\n${"Text. ".repeat(80)}\n`,
  );
  await pickFile(
    page,
    toFile("parts.tavola.md", `${buildFrontMatter("Parts")}\n# Parts\n\n${body.join("\n")}`),
  );
  await waitForDocument(page);
  await page.locator(".tav-contents-panel").getByRole("link", { name: "Part 30" }).click();
  const toolbarBottom = await page
    .locator(".tav-toolbar")
    .evaluate((element) => element.getBoundingClientRect().bottom);
  const headingTop = await page
    .locator("h2#part-30")
    .evaluate((element) => element.getBoundingClientRect().top);
  expect(headingTop).toBeGreaterThanOrEqual(toolbarBottom);
});

test("the contents panel marks the later card heading when cards sit side by side", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openViewer(page);
  const filler = Array.from({ length: 30 }, () => "Text.\n").join("\n");
  const text = `${buildFrontMatter("Cards")}\n# Cards\n\n## Before\n\n${filler}\n:::grid\n\n## North\n\n${filler}\n### North detail\n\n${filler}\n## South\n\nShort.\n\n:::\n\n## After\n\n${filler}\n## Later\n\n${filler}\n## Last\n\n${filler}${filler}`;
  await pickFile(page, toFile("cards.tavola.md", text));
  await waitForDocument(page);
  // Scroll so both card tops are above the line, but North detail is below it. With eight
  // headings, a search that assumes page order reads North detail first and marks North.
  await page.evaluate(() => {
    const south = document.querySelector("#south");
    if (south !== null) window.scrollBy(0, south.getBoundingClientRect().top - 60);
  });
  await expect(page.locator(".tav-contents-panel a[aria-current='true']")).toHaveText("South");
});
