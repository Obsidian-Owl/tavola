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
