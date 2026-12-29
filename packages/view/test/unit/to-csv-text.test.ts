import { expect, test } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { toCsvText } from "../../src/chart/to-csv-text.ts";

test("the formula guard covers column names as well as text cells", () => {
  const table = {
    columns: [
      { name: "=1+1", type: "string" },
      { name: "@total", type: "number" },
    ],
    rows: [["+cmd", -3]],
  } as DatasetTable;
  expect(toCsvText(table)).toBe(`"'=1+1","'@total"\r\n"'+cmd","-3"\r\n`);
});
