/** "Copy as CSV" text of a dataset table (feature 033 FR-004). */
import type { DatasetTable } from "@tavola/core";

// A start after white space or a zero-width character counts too: some imports trim them.
const FORMULA_START = /^[\s\u200B-\u200D\u2060\uFEFF]*[=+\-@\t\r\n＝＋－＠]/u;

function quoteField(text: string): string {
  return `"${text.replaceAll('"', '""')}"`;
}

/** A field that a spreadsheet could read as a formula gains a leading `'` (components §3). */
function toSafeText(text: string): string {
  return FORMULA_START.test(text) ? `'${text}` : text;
}

/** The CSV text of FR-004: RFC 4180 with each field quoted, and the formula guard on names and text. */
export function toCsvText(table: DatasetTable): string {
  const lines = [table.columns.map((column) => quoteField(toSafeText(column.name))).join(",")];
  for (const [rowIndex, row] of table.rows.entries()) {
    const fields = table.columns.map((column, index) => {
      const cell = row[index] ?? null;
      const written = table.numberTexts?.get(rowIndex * table.columns.length + index);
      const text = written ?? (cell === null ? "" : String(cell));
      return quoteField(column.type === "string" ? toSafeText(text) : text);
    });
    lines.push(fields.join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}
