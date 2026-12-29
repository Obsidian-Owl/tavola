/**
 * The table of a `dataset` block and of a chart's data (feature 033 FR-003, FR-004, FR-012):
 * caption, typed sort, number format, alignment, a row limit with "Show all", and "Copy as CSV".
 */
import type { DatasetCell, DatasetColumn, DatasetTable } from "@tavola/core";
import { renderCellText } from "@tavola/chart";
import { makeElement } from "../doc/read-node.ts";

type Order = "ascending" | "descending" | "none";

/** The caption of a table: the title, the description, then the source (components §3). */
interface TableCaption {
  title: string;
  description?: string;
  source?: string;
}

export interface DatasetTableOptions {
  caption?: TableCaption;
  lang: string;
  /** The rows to show before "Show all". */
  rowLimit: number;
  /** "Copy as CSV" under the table. */
  copy: boolean;
}

const NEXT_ORDER: Record<Order, Order> = {
  none: "ascending",
  ascending: "descending",
  descending: "none",
};
const FORMULA_START = /^[=+\-@\t\r\n＝＋－＠]/u;

/** An up-sort comparison of two non-absent cells of one column (components §3). */
function buildCompare(
  column: DatasetColumn,
  lang: string,
): (left: DatasetCell, right: DatasetCell) => number {
  const collator = new Intl.Collator(lang === "" ? undefined : lang, { numeric: true });
  const { categories, type } = column;
  if (categories !== undefined)
    return (left, right) => categories.indexOf(String(left)) - categories.indexOf(String(right));
  if (type === "number" || type === "integer") return (left, right) => Number(left) - Number(right);
  if (type === "boolean") return (left, right) => Number(left) - Number(right);
  if (type === "datetime")
    return (left, right) => Date.parse(String(left)) - Date.parse(String(right));
  if (type === "string") return (left, right) => collator.compare(String(left), String(right));
  // Dates, times, years and year-months sort in the order of their lexical form.
  return (left, right) =>
    String(left) < String(right) ? -1 : String(left) > String(right) ? 1 : 0;
}

/** The row order for a sort of one column: stable, and absent values last in both orders. */
function sortRows(table: DatasetTable, column: number, order: Order, lang: string): number[] {
  const indexes = table.rows.map((_row, index) => index);
  const definition = table.columns[column];
  if (order === "none" || definition === undefined) return indexes;
  const compare = buildCompare(definition, lang);
  const sign = order === "ascending" ? 1 : -1;
  return indexes.toSorted((leftIndex, rightIndex) => {
    const left = table.rows[leftIndex]?.[column] ?? null;
    const right = table.rows[rightIndex]?.[column] ?? null;
    if (left === null || right === null) return (left === null ? 1 : 0) - (right === null ? 1 : 0);
    return sign * compare(left, right);
  });
}

function quoteField(text: string): string {
  return `"${text.replaceAll('"', '""')}"`;
}

/** The CSV text of FR-004: RFC 4180 with each field quoted, and the formula guard of components §3. */
function toCsvText(table: DatasetTable): string {
  const lines = [table.columns.map((column) => quoteField(column.name)).join(",")];
  for (const row of table.rows) {
    const fields = table.columns.map((column, index) => {
      const cell = row[index] ?? null;
      const text = cell === null ? "" : String(cell);
      return quoteField(column.type === "string" && FORMULA_START.test(text) ? `'${text}` : text);
    });
    lines.push(fields.join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}

function buildCaption(caption: TableCaption): HTMLTableCaptionElement {
  const element = makeElement("caption", "tav-dataset-caption");
  element.append(makeElement("span", "tav-dataset-title", caption.title));
  if (caption.description !== undefined) {
    element.append(makeElement("span", "tav-dataset-description", caption.description));
  }
  if (caption.source !== undefined) {
    element.append(makeElement("span", "tav-dataset-source", `Source: ${caption.source}`));
  }
  return element;
}

function isNumeric(column: DatasetColumn): boolean {
  return column.type === "number" || column.type === "integer";
}

/**
 * A sortable table of typed rows. Each header is a sort button that cycles from low to high, high
 * to low, and file order. It shows `rowLimit` rows, then a "Show all" button.
 */
export function buildDatasetTable(table: DatasetTable, options: DatasetTableOptions): HTMLElement {
  const element = makeElement("div", "tav-dataset-table");
  const tableElement = makeElement("table");
  if (options.caption !== undefined) tableElement.append(buildCaption(options.caption));
  const head = makeElement("thead");
  const headerRow = makeElement("tr");
  const body = makeElement("tbody");
  let order: number[] = table.rows.map((_row, index) => index);
  let showAll = table.rows.length <= options.rowLimit;
  const fillBody = (): void => {
    const shown = showAll ? order : order.slice(0, options.rowLimit);
    body.replaceChildren(
      ...shown.map((rowIndex) => {
        const row = makeElement("tr");
        for (const [index, column] of table.columns.entries()) {
          const cell = makeElement("td", isNumeric(column) ? "tav-number" : undefined);
          cell.textContent = renderCellText(
            table.rows[rowIndex]?.[index] ?? null,
            column,
            options.lang,
          );
          row.append(cell);
        }
        return row;
      }),
    );
  };
  const headers: HTMLTableCellElement[] = [];
  for (const [index, column] of table.columns.entries()) {
    const header = makeElement("th", isNumeric(column) ? "tav-number" : undefined);
    header.scope = "col";
    header.title = [`${column.title} (${column.type})`, column.description]
      .filter(Boolean)
      .join(": ");
    const button = makeElement("button", "tav-sort", column.title);
    button.type = "button";
    button.addEventListener("click", () => {
      const next =
        NEXT_ORDER[
          header.ariaSort === "ascending" || header.ariaSort === "descending"
            ? header.ariaSort
            : "none"
        ];
      for (const other of headers) other.ariaSort = null;
      if (next !== "none") header.ariaSort = next;
      order = sortRows(table, index, next, options.lang);
      fillBody();
    });
    header.append(button);
    headers.push(header);
    headerRow.append(header);
  }
  head.append(headerRow);
  tableElement.append(head, body);
  fillBody();
  const scroller = makeElement("div", "tav-table-scroll");
  scroller.tabIndex = 0;
  scroller.role = "region";
  scroller.ariaLabel = options.caption?.title ?? "Data";
  scroller.append(tableElement);
  element.append(scroller);
  const actions = makeElement("div", "tav-dataset-actions");
  if (!showAll) {
    const more = makeElement(
      "button",
      "tav-button",
      `Show all ${table.rows.length.toLocaleString(options.lang || undefined)} rows`,
    );
    more.type = "button";
    more.addEventListener("click", () => {
      showAll = true;
      fillBody();
      more.remove();
    });
    actions.append(more);
  }
  if (options.copy) {
    const copy = makeElement("button", "tav-button", "Copy as CSV");
    copy.type = "button";
    copy.addEventListener("click", () => {
      navigator.clipboard.writeText(toCsvText(table)).catch(() => {
        copy.textContent = "Copy failed";
      });
    });
    actions.append(copy);
  }
  if (actions.childElementCount > 0) element.append(actions);
  return element;
}

/**
 * The figure of a `dataset` block with `display: table` (FR-003). `data` is the read table, or the
 * reason that the CSV text has none (`source`).
 */
export function buildDatasetFigure(
  body: Record<string, unknown>,
  source: { table: DatasetTable } | { reason: string },
  lang: string,
  rowLimit: number,
): HTMLElement {
  const figure = makeElement("figure", "tav-dataset");
  const title = typeof body.title === "string" ? body.title : "Dataset";
  if ("reason" in source) {
    figure.append(
      makeElement("figcaption", "tav-dataset-title", title),
      makeElement("p", "tav-chart-status", `The viewer cannot show this dataset. ${source.reason}`),
    );
    return figure;
  }
  const caption: TableCaption = {
    title,
    ...(typeof body.description === "string" ? { description: body.description } : {}),
    ...(typeof body.source === "string" ? { source: body.source } : {}),
  };
  figure.append(buildDatasetTable(source.table, { caption, lang, rowLimit, copy: true }));
  return figure;
}
