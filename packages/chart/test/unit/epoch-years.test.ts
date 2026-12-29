/* oxlint-disable id-length, id-denylist -- a chart body names its axes x and y, and Vega-Lite names its data */
import { expect, test } from "vitest";
import type { DatasetColumn, DatasetTable } from "@tavola/core";
import { buildChartSpec } from "../../src/build-chart-spec.ts";

function buildSpec(type: DatasetColumn["type"], texts: string[]): Record<string, unknown> {
  const table: DatasetTable = {
    columns: [
      { name: "when", title: "When", type },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: texts.map((text, index) => [text, index]),
  };
  return buildChartSpec({ type: "line", x: "when", y: "amount" }, table).spec;
}

function toValues(texts: string[]): { f0: number }[] {
  return texts.map((text) => ({ f0: Date.parse(`${text}T00:00:00Z`) }));
}

test("a year, yearmonth or date before 0100 keeps its literal UTC year", () => {
  expect(buildSpec("year", ["0001", "0100"])).toMatchObject({
    data: { values: toValues(["0001-01-01", "0100-01-01"]) },
  });
  expect(buildSpec("yearmonth", ["0042-03"])).toMatchObject({
    data: { values: toValues(["0042-03-01"]) },
  });
  expect(buildSpec("date", ["0099-12-31"])).toMatchObject({
    data: { values: toValues(["0099-12-31"]) },
  });
});
