/* oxlint-disable no-await-in-loop -- browser steps run in order, one after another */
import { expect, type Locator, type Page, test } from "@playwright/test";
import { readChartFixture } from "./support/chart-fixtures.ts";
import { buildFrontMatter, openViewer, showFile, type ViewerFile } from "./support/open-viewer.ts";

/** The text of the first cell of each body row. */
async function readFirstColumn(table: Locator): Promise<string[]> {
  return table
    .locator("tbody tr")
    .evaluateAll((rows) =>
      rows.map((row) => row.querySelector("th, td")?.textContent?.trim() ?? ""),
    );
}

async function pressHeader(table: Locator, name: string): Promise<void> {
  await table.getByRole("button", { name }).click();
}

test("033/S-002 a dataset shows a caption, formats, alignment and a three-step sort", async ({
  page,
}) => {
  await openViewer(page);
  await showFile(page, readChartFixture("dataset-table.tavola.md"));
  const figure = page.locator("figure.tav-dataset");
  await expect(figure).toHaveCount(1);
  const table = figure.locator("table");
  const caption = table.locator("caption");
  await expect(caption).toContainText("Revenue by region, 2026");
  await expect(caption).toContainText("Revenue and margin for each region.");
  await expect(caption).toContainText("Source: Example Pty Ltd management accounts");
  // The caption gives the title, then the description, then the source (components §3).
  const captionText = (await caption.textContent()) ?? "";
  expect(captionText.indexOf("Revenue by region")).toBeLessThan(
    captionText.indexOf("Revenue and margin"),
  );
  expect(captionText.indexOf("Revenue and margin")).toBeLessThan(captionText.indexOf("Source:"));
  await expect(table.locator("thead")).toContainText("Revenue (AUD m)");
  // Number formats in the document language, en-AU: group separators, decimals and percent.
  const apac = table.locator("tbody tr").filter({ hasText: "APAC" });
  await expect(apac).toContainText("1,250.5");
  await expect(apac).toContainText("18%");
  const revenueCell = apac.locator("td").filter({ hasText: "1,250.5" });
  await expect(revenueCell).toHaveCSS("text-align", "right");
  await expect(revenueCell).toHaveCSS("font-variant-numeric", "tabular-nums");
  // File order differs from both sort orders, so each press shows a distinct order.
  expect(await readFirstColumn(table)).toEqual(["EMEA", "APAC", "Americas", "Pacific"]);

  const revenueHeader = table.locator("thead th").filter({ hasText: "Revenue (AUD m)" });
  await pressHeader(table, "Revenue (AUD m)");
  await expect(revenueHeader).toHaveAttribute("aria-sort", "ascending");
  expect(await readFirstColumn(table)).toEqual(["Americas", "EMEA", "APAC", "Pacific"]);
  await pressHeader(table, "Revenue (AUD m)");
  await expect(revenueHeader).toHaveAttribute("aria-sort", "descending");
  expect(await readFirstColumn(table)).toEqual(["APAC", "EMEA", "Americas", "Pacific"]);
  await pressHeader(table, "Revenue (AUD m)");
  await expect(revenueHeader).not.toHaveAttribute("aria-sort", /ascending|descending/);
  expect(await readFirstColumn(table)).toEqual(["EMEA", "APAC", "Americas", "Pacific"]);

  // A categories field sorts by its list order, and the sort is stable.
  await pressHeader(table, "Size");
  expect(await readFirstColumn(table)).toEqual(["Americas", "EMEA", "APAC", "Pacific"]);
  // An absent margin sorts last in both orders.
  await pressHeader(table, "Margin");
  expect((await readFirstColumn(table)).at(-1)).toBe("Americas");
  await pressHeader(table, "Margin");
  expect((await readFirstColumn(table)).at(-1)).toBe("Americas");
  await page.screenshot({ path: test.info().outputPath("033-S-002.png"), fullPage: true });
});

/** The `string` values of the long dataset: formula starters, a comma and a quote. */
const NAMES = ["=SUM(A1)", "+1", "-2", "@here", "＝wide", "plain, with comma", 'quote "q"'];

function buildLongDataset(rowCount: number): ViewerFile {
  const rows = Array.from({ length: rowCount }, (_value, index) => {
    const name = NAMES[index % NAMES.length] ?? "x";
    return `    "${name.replaceAll('"', '""')}",${index - 3},${index % 2 === 0}`;
  });
  const text = [
    buildFrontMatter("Long dataset"),
    "# Long dataset",
    "",
    "```dataset",
    "id: long",
    "title: Long dataset",
    "fields:",
    '  "@name": string',
    "  amount: integer",
    "  flag: boolean",
    "csv: |",
    "  @name,amount,flag",
    ...rows.map((row) => row.slice(2)),
    "```",
    "",
  ].join("\n");
  return { name: "long.tavola.md", bytes: Buffer.from(text) };
}

/** The CSV text of FR-004: every field in quotes, CRLF line ends, and `'` before a formula starter. */
function quote(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

function buildExpectedCsv(rowCount: number): string {
  // A header name gets the formula guard too.
  const lines = [["'@name", "amount", "flag"].map(quote).join(",")];
  for (let index = 0; index < rowCount; index += 1) {
    const name = NAMES[index % NAMES.length] ?? "x";
    const guarded = /^[=+\-@\t\r\n＝＋－＠]/u.test(name) ? `'${name}` : name;
    lines.push([guarded, String(index - 3), String(index % 2 === 0)].map(quote).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

async function captureClipboard(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          Reflect.set(window, "tavCopied", text);
        },
      },
    });
  });
}

test("033/S-003 a long dataset shows 25 rows, then all rows, and copies guarded CSV", async ({
  page,
}) => {
  await captureClipboard(page);
  await openViewer(page);
  await showFile(page, buildLongDataset(30));
  const figure = page.locator("figure.tav-dataset");
  const table = figure.locator("table");
  await expect(table.locator("tbody tr")).toHaveCount(25);
  await figure.getByRole("button", { name: "Show all 30 rows" }).click();
  await expect(table.locator("tbody tr")).toHaveCount(30);
  await figure.getByRole("button", { name: "Copy as CSV" }).click();
  await expect
    .poll(() => page.evaluate(() => Reflect.get(window, "tavCopied")))
    .toBe(buildExpectedCsv(30));
  await page.screenshot({ path: test.info().outputPath("033-S-003.png"), fullPage: true });
});
