/* oxlint-disable id-length, id-denylist -- a chart body names its axes x and y, and Vega-Lite names its data */
import { expect, test } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { buildChartSpec } from "../../src/build-chart-spec.ts";

test("folded columns with the same title stay separate series", () => {
  const table: DatasetTable = {
    columns: [
      { name: "quarter", title: "Quarter", type: "string" },
      { name: "east", title: "Amount", type: "number" },
      { name: "west", title: "Amount", type: "number" },
    ],
    rows: [["Q1", 10, 20]],
  };
  const { spec } = buildChartSpec(
    { type: "bar", x: "quarter", y: ["east", "west"], aggregate: "sum" },
    table,
  );
  expect(spec).toMatchObject({
    data: {
      values: [
        { f2: 10, f1: "Amount (east)" },
        { f2: 20, f1: "Amount (west)" },
      ],
    },
  });
});

test("a made series name that meets another title gets a number, so no columns merge", () => {
  const table: DatasetTable = {
    columns: [
      { name: "quarter", title: "Quarter", type: "string" },
      { name: "a", title: "Sales", type: "number" },
      { name: "b", title: "Sales", type: "number" },
      { name: "c", title: "Sales (a)", type: "number" },
    ],
    rows: [["Q1", 10, 20, 30]],
  };
  const { spec } = buildChartSpec(
    { type: "bar", x: "quarter", y: ["a", "b", "c"], aggregate: "sum" },
    table,
  );
  expect(spec).toMatchObject({
    data: {
      values: [
        { f2: 10, f1: "Sales (a) 2" },
        { f2: 20, f1: "Sales (b)" },
        { f2: 30, f1: "Sales (a)" },
      ],
    },
  });
});

test("a pie or donut whose values sum to 0 throws a chart body error", () => {
  const table: DatasetTable = {
    columns: [
      { name: "part", title: "Part", type: "string" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      ["A", 0],
      ["B", -2],
    ],
  };
  for (const type of ["pie", "donut"]) {
    expect(() => buildChartSpec({ type, x: "part", y: "amount" }, table)).toThrow(
      "The pie values sum to 0.",
    );
  }
});

test("the resolved table keeps its column names unique when x is named value or series", () => {
  const table: DatasetTable = {
    columns: [
      { name: "series", title: "Group", type: "string" },
      { name: "value", title: "Label", type: "string" },
      { name: "east", title: "East", type: "number" },
      { name: "west", title: "West", type: "number" },
    ],
    rows: [["G", "A", 1, 2]],
  };
  for (const x of ["series", "value"]) {
    const build = buildChartSpec({ type: "bar", x, y: ["east", "west"], aggregate: "sum" }, table);
    const names = build.table.columns.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
    expect(names[0]).toBe(x);
  }
});

test("a pie or donut with a value below 0 throws a chart body error", () => {
  const table: DatasetTable = {
    columns: [
      { name: "part", title: "Part", type: "string" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      ["A", 5],
      ["B", -2],
    ],
  };
  for (const type of ["pie", "donut"]) {
    expect(() => buildChartSpec({ type, x: "part", y: "amount" }, table)).toThrow(
      "A pie value is below 0.",
    );
  }
});

test("an area or line with a number x keeps 0 off its x domain", () => {
  const table: DatasetTable = {
    columns: [
      { name: "year", title: "Year", type: "integer" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      [2001, 5],
      [2020, 7],
    ],
  };
  for (const type of ["area", "line"]) {
    const { spec } = buildChartSpec({ type, x: "year", y: "amount" }, table);
    // The x scale must say false: with no scale key, Vega-Lite would put 0 on the domain.
    expect(JSON.stringify(spec)).toContain('"scale":{"zero":false}');
    expect(JSON.stringify(spec)).not.toContain('"zero":true');
  }
});

test("a computed sum drops float noise, and an integer sum stays exact", () => {
  const table: DatasetTable = {
    columns: [
      { name: "part", title: "Part", type: "string" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      ["A", 0.1],
      ["A", 0.2],
      ["B", 9_007_199_254_740_990],
      ["B", 1],
    ],
  };
  const build = buildChartSpec({ type: "bar", x: "part", y: "amount", aggregate: "sum" }, table);
  expect(build.table.rows).toEqual([
    ["A", 0.3],
    ["B", 9_007_199_254_740_991],
  ]);
});

test("a lone value, a min and a max keep every digit of the source", () => {
  const table: DatasetTable = {
    columns: [
      { name: "part", title: "Part", type: "string" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      ["A", 0.123_456_789_012_345_66],
      ["B", 0.123_456_789_012_345_66],
      ["B", 0.5],
    ],
  };
  for (const aggregate of ["sum", "mean", "median", "min", "max"]) {
    const build = buildChartSpec({ type: "bar", x: "part", y: "amount", aggregate }, table);
    expect(build.table.rows[0]).toEqual(["A", 0.123_456_789_012_345_66]);
  }
  const min = buildChartSpec({ type: "bar", x: "part", y: "amount", aggregate: "min" }, table);
  expect(min.table.rows[1]).toEqual(["B", 0.123_456_789_012_345_66]);
});

test("a mean or an even median of values near the largest double stays finite", () => {
  const table: DatasetTable = {
    columns: [
      { name: "part", title: "Part", type: "string" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      ["A", 1e308],
      ["A", 1e308],
    ],
  };
  for (const aggregate of ["mean", "median"]) {
    const build = buildChartSpec({ type: "bar", x: "part", y: "amount", aggregate }, table);
    expect(build.table.rows[0]).toEqual(["A", 1e308]);
  }
});

test("a sum whose running total passes the largest double keeps a finite result", () => {
  const columns: DatasetTable["columns"] = [
    { name: "part", title: "Part", type: "string" },
    { name: "amount", title: "Amount", type: "number" },
  ];
  const rows: DatasetTable["rows"] = [
    ["A", 1e308],
    ["A", 1e308],
    ["A", -1e308],
  ];
  const body = { type: "bar", x: "part", y: "amount", aggregate: "sum" } as const;
  expect(buildChartSpec(body, { columns, rows }).table.rows[0]).toEqual(["A", 1e308]);
  const over = { columns, rows: rows.slice(0, 2) };
  expect(() => buildChartSpec(body, over)).toThrow("A sum is beyond the largest number.");
});

test("pie shares of values near the largest double stay correct", () => {
  const table: DatasetTable = {
    columns: [
      { name: "part", title: "Part", type: "string" },
      { name: "amount", title: "Amount", type: "number" },
    ],
    rows: [
      ["A", 1e308],
      ["B", 1e308],
    ],
  };
  const build = buildChartSpec({ type: "pie", x: "part", y: "amount" }, table);
  expect(build.details.map(({ lines }) => lines.at(-1)?.value)).toEqual(["50.0%", "50.0%"]);
});

test("a percent stack shares a negative value by its size, as Vega stacks it", () => {
  const table: DatasetTable = {
    columns: [
      { name: "quarter", title: "Quarter", type: "string" },
      { name: "east", title: "East", type: "number" },
      { name: "west", title: "West", type: "number" },
    ],
    rows: [
      ["Q1", 10, -5],
      ["Q2", -3, -1],
    ],
  };
  const build = buildChartSpec(
    { type: "bar", x: "quarter", y: ["east", "west"], stack: "percent" },
    table,
  );
  expect(build.details.map(({ lines }) => lines.at(-1)?.value)).toEqual([
    "66.7%",
    "33.3%",
    "75.0%",
    "25.0%",
  ]);
});

test("a pie gives each slice its exact share of the whole", () => {
  const table: DatasetTable = {
    columns: [
      { name: "region", title: "Region", type: "string" },
      { name: "revenue", title: "Revenue", type: "number" },
    ],
    rows: [
      ["APAC", 176],
      ["EMEA", 112],
    ],
  };
  const { spec, details } = buildChartSpec({ type: "pie", x: "region", y: "revenue" }, table);
  const source: unknown = spec.data;
  const values: unknown =
    typeof source === "object" && source !== null ? Reflect.get(source, "values") : [];
  const rows = Array.isArray(values) ? values.filter((row) => typeof row === "object") : [];
  const shares = rows.map((row: object) =>
    Object.values(row).filter((cell) => cell === 176 / 288 || cell === 112 / 288),
  );
  expect(shares).toEqual([[176 / 288], [112 / 288]]);
  expect(details.map((detail) => detail.lines.at(-1)?.value)).toEqual(["61.1%", "38.9%"]);
});
