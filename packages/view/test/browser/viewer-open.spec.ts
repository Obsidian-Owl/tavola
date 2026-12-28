/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  dropFile,
  EXAMPLE_PATH,
  openViewer,
  pickFile,
  readFixture,
  showFile,
  waitForDocument,
} from "./support/open-viewer.ts";

test("028/S-001 the viewer shows the quarterly review from the file picker, with no request", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  const requests = await openViewer(page);
  await expect(page.getByLabel("Open a file")).toBeAttached();
  await pickFile(page, { name: "quarterly-review.tavola.md", bytes: readFileSync(EXAMPLE_PATH) });
  await waitForDocument(page);
  const article = page.locator("article.tav-doc");
  await expect(article.locator("h1")).toHaveText("Q4 2026 quarterly review");
  // Format §6 rule 6: the description shows under the H1.
  await expect(article.locator("h1 + p.tav-description")).toHaveText(
    /^Revenue grew 12% in Q4 2026/,
  );
  await expect(article).toHaveAttribute("lang", "en-AU");
  for (const id of ["revenue", "region-share", "deals", "approval", "data"]) {
    await expect(article.locator(`h2#${id}`)).toBeVisible();
  }
  const contents = page.getByRole("navigation", { name: "Contents" });
  await expect(contents.getByRole("link", { name: "Revenue grew 12% in Q4" })).toHaveAttribute(
    "href",
    "#revenue",
  );
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
  await page.screenshot({ path: test.info().outputPath("028-S-001.png"), fullPage: true });
});

test("028/S-002 a dropped file replaces the open file, and the page title follows it", async ({
  page,
}) => {
  await openViewer(page);
  await pickFile(page, readFixture("sort.tavola.md"));
  await waitForDocument(page);
  await expect(page).toHaveTitle(/Sort/);
  await dropFile(page, readFixture("links.tavola.md"));
  await expect(page.locator("article.tav-doc h1")).toHaveText("Links");
  await expect(page).toHaveTitle(/Links/);
  await expect(page.locator("article.tav-doc")).toHaveCount(1);
  await expect(page.locator("article.tav-doc table")).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath("028-S-002.png") });
});

test("028/S-002 a file with no .tavola.md suffix shows as plain Markdown", async ({ page }) => {
  await openViewer(page);
  const text = "# Notes\n\nPlain *text*.\n\n```chart\ntitle: Sales\n```\n";
  await showFile(page, { name: "notes.md", bytes: Buffer.from(text) });
  await expect(page.locator("article.tav-doc h1")).toHaveText("Notes");
  await expect(page.locator("article.tav-doc em")).toHaveText("text");
  // A rich block is Tavola syntax, so plain Markdown shows the fence as a code block.
  await expect(page.locator("article.tav-doc figure.tav-rich-block")).toHaveCount(0);
  await expect(page.locator("article.tav-doc pre code")).toHaveText(/title: Sales/);
  await page.screenshot({ path: test.info().outputPath("028-S-002-plain.png") });
});
