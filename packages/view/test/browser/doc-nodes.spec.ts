/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { expect, test } from "@playwright/test";
import { openViewer, readFixture, showFile } from "./support/open-viewer.ts";

test("028/S-005 each node type gives its element, and file text never becomes an element", async ({
  page,
}) => {
  await openViewer(page);
  await showFile(page, readFixture("nodes.tavola.md"));
  const article = page.locator("article.tav-doc");
  await expect(article).toHaveAttribute("lang", "en-AU");
  for (const [selector, text] of [
    ["em", "emphasis"],
    ["strong", "strong"],
    ["del", "delete"],
    ["p code", "inline code"],
    ["sub", "2"],
    ["sup:not(.tav-footnote-ref)", "2"],
    ["kbd", "Ctrl"],
    ["blockquote p", "A block quote."],
    ["ol > li", "First ordered item"],
    ["pre code", 'print("code")'],
    ["div.tav-container p", "A paragraph inside a container."],
  ] as const) {
    await expect(article.locator(selector).first(), selector).toHaveText(text);
  }
  await expect(article.locator("p br")).toHaveCount(1);
  await expect(article.locator("hr")).toHaveCount(1);
  // An alert is an aside with a label for its kind.
  const alert = article.locator("aside.tav-alert-warning");
  await expect(alert).toContainText("Warning");
  await expect(alert).toContainText("An alert of kind warning.");
  // Task items have disabled checkboxes.
  const boxes = article.locator("li input[type=checkbox]");
  await expect(boxes).toHaveCount(2);
  await expect(boxes.first()).toBeChecked();
  await expect(boxes.first()).toBeDisabled();
  await expect(boxes.nth(1)).not.toBeChecked();
  // Table cells keep their alignment as a class.
  await expect(article.locator("td.tav-align-center")).toHaveText("b");
  await expect(article.locator("td.tav-align-right")).toHaveText("c");
  // The footnote reference links to its note, and the note links back.
  await article.locator("sup.tav-footnote-ref a").click();
  await expect(article.locator("section.tav-footnotes li")).toContainText("The footnote text.");
  await expect(article.locator("section.tav-footnotes a.tav-footnote-back")).toHaveCount(1);
  // A reference link uses its definition.
  await expect(article.getByRole("link", { name: "reference link" })).toHaveAttribute(
    "href",
    "https://example.com/ref",
  );
  // A remote, a reference and a missing asset image show only their alt text (FR-008).
  await expect(article.locator("span.tav-image-missing")).toHaveText([
    "Remote chart",
    "Reference chart",
    "Missing chart",
  ]);
  // A rich block shows its title and a closed source disclosure.
  const figure = article.locator("figure.tav-rich-block");
  await expect(figure).toContainText("Revenue by quarter");
  const source = figure.locator("details");
  await expect(source).not.toHaveAttribute("open");
  await expect(source.locator("summary")).toHaveText(/Show source/);
  await expect(source.locator("pre")).toHaveText(/title: Revenue by quarter/);
  // A comment is a closed "Hidden comment" disclosure.
  const comment = article.locator("details.tav-comment");
  await expect(comment.locator("summary")).toHaveText("Hidden comment");
  await expect(comment).not.toHaveAttribute("open");
  // Raw HTML shows as text, and no element or script comes from it.
  await expect(article).toContainText('<img src=x onerror="window.pwned=1">');
  await expect(article).toContainText("<script>window.pwned = 2</script>");
  await expect(article.locator("img, script, span[onclick], iframe, object, embed")).toHaveCount(0);
  expect(await page.evaluate(() => Reflect.get(window, "pwned"))).toBeUndefined();
  // No element in the view carries a style attribute or an event handler attribute.
  const attributes = await article.evaluate((root) =>
    [...root.querySelectorAll("*")].flatMap((element) =>
      element.getAttributeNames().filter((name) => name === "style" || name.startsWith("on")),
    ),
  );
  expect(attributes).toEqual([]);
  await page.screenshot({ path: test.info().outputPath("028-S-005.png"), fullPage: true });
});

test("028/S-006 a header button sorts the rows up, then down, with numbers in numeric order", async ({
  page,
}) => {
  await openViewer(page);
  await showFile(page, readFixture("sort.tavola.md"));
  const table = page.locator("article.tav-doc table");
  const firstColumn = () => table.locator("tbody tr td:first-child").allTextContents();
  expect(await firstColumn()).toEqual(["Pacific", "Europe", "Americas", "APAC"]);
  const revenue = table.getByRole("button", { name: "Revenue" });
  const revenueHeader = table.locator("th").nth(1);
  await expect(revenueHeader).not.toHaveAttribute("aria-sort", /ascending|descending/);
  await revenue.click();
  await expect(revenueHeader).toHaveAttribute("aria-sort", "ascending");
  expect(await firstColumn()).toEqual(["Pacific", "Americas", "Europe", "APAC"]);
  await revenue.press("Enter");
  await expect(revenueHeader).toHaveAttribute("aria-sort", "descending");
  expect(await firstColumn()).toEqual(["APAC", "Europe", "Americas", "Pacific"]);
  await table.getByRole("button", { name: "Region" }).click();
  await expect(table.locator("th").first()).toHaveAttribute("aria-sort", "ascending");
  await expect(revenueHeader).not.toHaveAttribute("aria-sort", /ascending|descending/);
  expect(await firstColumn()).toEqual(["Americas", "APAC", "Europe", "Pacific"]);
  await page.screenshot({ path: test.info().outputPath("028-S-006.png") });
});

test("028/S-008 each link kind follows security §3, and a web link opens a new tab with no opener", async ({
  page,
  context,
}) => {
  await openViewer(page);
  await showFile(page, readFixture("links.tavola.md"));
  const article = page.locator("article.tav-doc");
  await expect(article.getByRole("link", { name: "anchor" })).toHaveAttribute("href", "#target");
  for (const [name, href] of [
    ["web", "https://example.com/page"],
    ["plain web", "http://example.com/plain"],
    ["mail", "mailto:team@example.com"],
  ] as const) {
    const link = article.getByRole("link", { name, exact: true });
    await expect(link).toHaveAttribute("href", href);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await expect(link).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(await link.getAttribute("ping")).toBeNull();
  }
  // A library link and each target of no allowed kind show as text, with no link.
  for (const name of ["library", "script", "data", "file", "userinfo"]) {
    await expect(article.getByRole("link", { name, exact: true })).toHaveCount(0);
    await expect(article.getByText(name, { exact: true })).toBeVisible();
  }
  await expect(
    article.locator("a[href^='javascript'], a[href^='data'], a[href^='file']"),
  ).toHaveCount(0);
  // Hover and focus never navigate.
  await article.getByRole("link", { name: "web", exact: true }).hover();
  await article.getByRole("link", { name: "web", exact: true }).focus();
  expect(context.pages()).toHaveLength(1);
  // Stop the new tab from leaving the machine, then check that it has no opener.
  await context.route("https://example.com/**", (route) =>
    route.fulfill({ body: "<p>page</p>", contentType: "text/html" }),
  );
  const [opened] = await Promise.all([
    context.waitForEvent("page"),
    article.getByRole("link", { name: "web", exact: true }).click(),
  ]);
  await opened.waitForLoadState();
  expect(await opened.evaluate(() => window.opener)).toBeNull();
  expect(await opened.evaluate(() => document.referrer)).toBe("");
  await page.screenshot({ path: test.info().outputPath("028-S-008.png") });
});
