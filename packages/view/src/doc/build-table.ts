import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import type { BuildContext } from "./build-context.ts";
import { buildInlines } from "./build-inline.ts";
import { compareCells } from "./compare-cells.ts";
import { makeElement, readChildren, readPlainText } from "./read-node.ts";

type Order = "ascending" | "descending";

/** The column limit of a CSV dataset in pins §10, which the viewer applies to every table. */
const COLUMN_LIMIT = 200;

/** Sort the body rows by one column, and set `aria-sort` on each header (FR-006). */
function sortRows(table: HTMLTableElement, column: number, order: Order): void {
  const body = table.tBodies[0];
  if (body === undefined) return;
  const rows = [...body.rows];
  const textOf = (row: HTMLTableRowElement): string => row.cells[column]?.textContent ?? "";
  // Array.prototype.toSorted is stable, so equal cells keep the order before the sort.
  const sorted = rows.toSorted((left, right) => {
    const result = compareCells(textOf(left), textOf(right));
    return order === "ascending" ? result : -result;
  });
  appendAll(body, sorted);
  for (const [index, header] of [...(table.tHead?.rows[0]?.cells ?? [])].entries()) {
    if (index === column) header.ariaSort = order;
    else header.ariaSort = null;
  }
}

/** A cell with the column's alignment class. */
function makeCell(tag: "th" | "td", align: unknown): HTMLTableCellElement {
  const element = makeElement(tag);
  if (align === "left" || align === "center" || align === "right")
    element.className = `tav-align-${align}`;
  return element;
}

function buildCell(
  cell: Node,
  tag: "th" | "td",
  align: unknown,
  context: BuildContext,
): HTMLTableCellElement {
  const element = makeCell(tag, align);
  appendAll(element, buildInlines(cell, context));
  return element;
}

/** A table in a focusable scroll container, with a sort button in each header (views and deck §8). */
export function buildTable(node: Node, context: BuildContext, number: number): HTMLElement {
  const aligns: unknown = Reflect.get(node, "align");
  const alignOf = (index: number): unknown => (Array.isArray(aligns) ? aligns[index] : undefined);
  const [headRow, ...bodyRows] = readChildren(node);
  const headCells = headRow === undefined ? [] : readChildren(headRow);
  const table = makeElement("table");
  // Blink lays out a slot for each column in each row, so a wide header over many rows can crash
  // the tab from a small file. The viewer shows at most the column limit of a CSV dataset.
  const width = Math.min(headCells.length, COLUMN_LIMIT);
  if (headCells.length > COLUMN_LIMIT) {
    const notice = table.createCaption();
    notice.className = "tav-table-notice";
    notice.textContent = `This table has ${headCells.length.toLocaleString("en-AU")} columns. The viewer shows the first ${COLUMN_LIMIT}.`;
  }
  const head = makeElement("thead");
  const headerRow = makeElement("tr");
  for (const [index, cell] of headCells.slice(0, width).entries()) {
    const header = buildCell(cell, "th", alignOf(index), context);
    header.scope = "col";
    const button = makeElement("button", "tav-sort");
    button.type = "button";
    appendAll(button, header.childNodes);
    button.addEventListener("click", () => {
      const next: Order = header.ariaSort === "ascending" ? "descending" : "ascending";
      sortRows(table, index, next);
    });
    header.append(button);
    headerRow.append(header);
  }
  head.append(headerRow);
  const body = makeElement("tbody");
  // GFM drops the cells past the header's width. A short row is not padded, since the browser
  // draws it as it is, and padding would make columns times rows cells from a small file.
  for (const row of bodyRows) {
    const element = makeElement("tr");
    for (const [index, cell] of readChildren(row).slice(0, width).entries())
      element.append(buildCell(cell, "td", alignOf(index), context));
    body.append(element);
  }
  table.append(head, body);
  const scroller = makeElement("div", "tav-table-scroll");
  scroller.tabIndex = 0;
  scroller.role = "region";
  const firstCell = headCells[0];
  const firstHeader = firstCell === undefined ? "" : readPlainText(firstCell).slice(0, 60);
  scroller.ariaLabel = `Table ${number}: ${firstHeader}`;
  scroller.append(table);
  return scroller;
}
