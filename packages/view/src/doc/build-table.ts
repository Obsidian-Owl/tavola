import { appendAll } from "./append-all.ts";
import type { Node } from "@tavola/schemas";
import type { BuildContext } from "./build-context.ts";
import { buildInlines } from "./build-inline.ts";
import { compareCells } from "./compare-cells.ts";
import { makeElement, readChildren, readPlainText } from "./read-node.ts";

type Order = "ascending" | "descending";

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

/** An empty cell with the column's alignment class. */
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
  const table = makeElement("table");
  const head = makeElement("thead");
  const headerRow = makeElement("tr");
  for (const [index, cell] of (headRow === undefined ? [] : readChildren(headRow)).entries()) {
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
  // GFM gives each body row the header's width: extra cells are dropped, missing ones are empty.
  const width = headRow === undefined ? 0 : readChildren(headRow).length;
  for (const row of bodyRows) {
    const element = makeElement("tr");
    const cells = readChildren(row);
    for (let index = 0; index < width; index++) {
      const cell = cells[index];
      element.append(
        cell === undefined
          ? makeCell("td", alignOf(index))
          : buildCell(cell, "td", alignOf(index), context),
      );
    }
    body.append(element);
  }
  table.append(head, body);
  const scroller = makeElement("div", "tav-table-scroll");
  scroller.tabIndex = 0;
  scroller.role = "region";
  const firstCell = headRow === undefined ? undefined : readChildren(headRow)[0];
  const firstHeader = firstCell === undefined ? "" : readPlainText(firstCell).slice(0, 60);
  scroller.ariaLabel = `Table ${number}: ${firstHeader}`;
  scroller.append(table);
  return scroller;
}
