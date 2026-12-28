import { expect, test } from "@playwright/test";
import { buildFrontMatter, openViewer, pickFile, waitForDocument } from "./support/open-viewer.ts";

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
  const grid = page.locator("div.tav-container");
  await expect(grid.locator("p.tav-container-label")).toHaveText("Regions");
  await expect(grid.locator("h3")).toHaveText(["APAC", "EMEA"]);
});
