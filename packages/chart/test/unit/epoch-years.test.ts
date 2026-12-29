/* oxlint-disable id-length -- a chart body names its axes x and y */
import { expect, test } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { buildChartSpec } from "../../src/build-chart-spec.ts";

function toFirstValues(type: string, texts: string[]): unknown[] {
  const table = {
    columns: [
      { name: "when", type },
      { name: "amount", type: "number" },
    ],
    rows: texts.map((text, index) => [text, index]),
  } as DatasetTable;
  const { spec } = buildChartSpec({ type: "line", x: "when", y: "amount" }, table);
  const { values } = Reflect.get(spec, "data") as { values: Record<string, unknown>[] };
  return values.map((value) => value.f0);
}

test("a year, yearmonth or date before 0100 keeps its literal UTC year", () => {
  expect(toFirstValues("year", ["0001", "0100"])).toEqual([
    Date.parse("0001-01-01T00:00:00Z"),
    Date.parse("0100-01-01T00:00:00Z"),
  ]);
  expect(toFirstValues("yearmonth", ["0042-03"])).toEqual([Date.parse("0042-03-01T00:00:00Z")]);
  expect(toFirstValues("date", ["0099-12-31"])).toEqual([Date.parse("0099-12-31T00:00:00Z")]);
});
