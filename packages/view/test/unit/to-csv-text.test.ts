import { expect, test } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { toCsvText } from "../../src/chart/to-csv-text.ts";

test("the formula guard covers column names as well as text cells", () => {
  const table: DatasetTable = {
    columns: [
      { name: "=1+1", title: "Sum", type: "string" },
      { name: "@total", title: "Total", type: "number" },
    ],
    rows: [["+cmd", -3]],
  };
  expect(toCsvText(table)).toBe(`"'=1+1","'@total"\r\n"'+cmd","-3"\r\n`);
});

test("each formula start is guarded, also after white space or a zero-width character", () => {
  const starts = ["=1", "+1", "-1+cmd", "@A1", "\t1", "\r1", "\n1", "＝1", "＋1", "－1", "＠1"];
  const hidden = [" =1+1", "\u00A0=1", "\u3000=1", "\u200B=1", "\uFEFF@1"];
  const texts = [...starts, ...hidden, "1+1", "a-b"];
  const table: DatasetTable = {
    columns: [{ name: "text", title: "Text", type: "string" }],
    rows: texts.map((text) => [text]),
  };
  const lines = toCsvText(table).split("\r\n").slice(1, -1);
  const guarded = texts.map((text) => (text === "1+1" || text === "a-b" ? text : `'${text}`));
  expect(lines).toEqual(guarded.map((text) => `"${text}"`));
});

test("a number cell keeps its written text", () => {
  const table: DatasetTable = {
    columns: [{ name: "value", title: "Value", type: "number" }],
    rows: [[418], [1000], [7]],
    numberTexts: new Map([
      [0, "418.0"],
      [1, "1e3"],
    ]),
  };
  expect(toCsvText(table)).toBe(`"value"\r\n"418.0"\r\n"1e3"\r\n"7"\r\n`);
});
