/* oxlint-disable id-length, id-denylist, no-underscore-dangle -- the chart format names the keys x, y and data, and engine config §2.2 names _row */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CHART_ENTRY, VEGA_SPEC_ENTRY } from "./chart-fixture.ts";
import { CORE_ENTRY } from "./parser-cases.ts";

/** The parts of the compiler interface that these tests use (feature 033 plan §1 and §5). */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };
interface Table {
  columns: { name: string; type: string; title: string }[];
  rows: (string | number | boolean | null)[][];
}
interface Chart {
  buildChartSpec: (body: JsonObject, table: Table) => { spec: JsonObject };
  assertLockedSpec: (spec: JsonObject) => void;
}
type BuildVegaSpec = (spec: JsonObject) => JsonObject;
type ParseDatasetCsv = (csv: string, fields: JsonObject) => { table?: Table };

async function loadAll(): Promise<{
  chart: Chart;
  buildVegaSpec: BuildVegaSpec;
  parseDatasetCsv: ParseDatasetCsv;
}> {
  const core: { parseDatasetCsv?: ParseDatasetCsv } = await import(CORE_ENTRY);
  const chart: Partial<Chart> = await import(CHART_ENTRY);
  const frame: { buildVegaSpec?: BuildVegaSpec } = await import(VEGA_SPEC_ENTRY);
  assert.ok(chart.buildChartSpec !== undefined, "@tavola/chart exports buildChartSpec");
  assert.ok(chart.assertLockedSpec !== undefined, "@tavola/chart exports assertLockedSpec");
  assert.ok(frame.buildVegaSpec !== undefined, "the frame bundle exports buildVegaSpec");
  assert.ok(core.parseDatasetCsv !== undefined, "@tavola/core exports parseDatasetCsv");
  return {
    chart: { buildChartSpec: chart.buildChartSpec, assertLockedSpec: chart.assertLockedSpec },
    buildVegaSpec: frame.buildVegaSpec,
    parseDatasetCsv: core.parseDatasetCsv,
  };
}

function toTable(parseDatasetCsv: ParseDatasetCsv, fields: JsonObject, csv: string): Table {
  const { table } = parseDatasetCsv(csv, fields);
  assert.ok(table !== undefined, `the test data parses: ${csv}`);
  return table;
}

function isObject(value: Json | undefined): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Each unit spec: the top level, or each layer of a layered spec. */
function findUnits(spec: JsonObject): JsonObject[] {
  const layers = spec.layer;
  return Array.isArray(layers) ? layers.filter(isObject) : [spec];
}

/** The field and the channel definition of one channel, from the first unit spec that has it. */
function findChannel(spec: JsonObject, channel: string): JsonObject | undefined {
  for (const unit of [spec, ...findUnits(spec)]) {
    const encoding = unit.encoding;
    if (isObject(encoding) && isObject(encoding[channel])) return encoding[channel];
  }
  return undefined;
}

/** A channel definition or a section that a test breaks; it must exist. */
function getObject(value: Json | undefined, name: string): JsonObject {
  assert.ok(isObject(value), `the spec has ${name}`);
  return value;
}

function getChannel(spec: JsonObject, channel: string): JsonObject {
  return getObject(findChannel(spec, channel), `a ${channel} channel`);
}

function getEncoding(spec: JsonObject): JsonObject {
  return getObject(findUnits(spec)[0]?.encoding, "an encoding");
}

function fieldOf(spec: JsonObject, channel: string): string {
  const field = findChannel(spec, channel)?.field;
  assert.ok(typeof field === "string", `the ${channel} channel names a field`);
  return field;
}

function valuesOf(spec: JsonObject): JsonObject[] {
  const data = spec.data;
  const values = isObject(data) ? data.values : undefined;
  assert.ok(Array.isArray(values), "the spec holds its data as values");
  return values.filter(isObject);
}

/** The rows sent to Vega-Lite as [x, series, y] triples, with `_row` checked to count from 0. */
function readPoints(spec: JsonObject, channels: [string, string | undefined, string]): Json[][] {
  const [xField, seriesField, yField] = [
    fieldOf(spec, channels[0]),
    channels[1] === undefined ? undefined : fieldOf(spec, channels[1]),
    fieldOf(spec, channels[2]),
  ];
  const values = valuesOf(spec);
  assert.deepEqual(
    values.map((row) => row._row),
    values.map((_, index) => index),
    "_row counts the rows from 0",
  );
  return values.map((row) =>
    seriesField === undefined
      ? [row[xField] ?? null, row[yField] ?? null]
      : [row[xField] ?? null, row[seriesField] ?? null, row[yField] ?? null],
  );
}

const SALES_FIELDS: JsonObject = {
  quarter: "string",
  region: "string",
  revenue: { type: "number", title: "Revenue (AUD m)" },
  cost: { type: "number", title: "Cost (AUD m)" },
};
const SALES_CSV = [
  "quarter,region,revenue,cost",
  "Q1,APAC,1,10",
  "Q1,APAC,2,20",
  "Q1,EMEA,6,30",
  "Q2,EMEA,4,40",
  "Q2,APAC,5,50",
  "",
].join("\n");

const BASE: JsonObject = {
  id: "c",
  title: "A chart",
  description: "A chart for the compiler test.",
  data: "sales",
};

describe("033/S-005 chart data work", () => {
  it("033/S-005 each aggregate gives its value, in x order then series order", async () => {
    const { chart, parseDatasetCsv } = await loadAll();
    const table = toTable(parseDatasetCsv, SALES_FIELDS, SALES_CSV);
    const expected: Record<string, Json[][]> = {
      sum: [
        ["Q1", "APAC", 3],
        ["Q1", "EMEA", 6],
        ["Q2", "APAC", 5],
        ["Q2", "EMEA", 4],
      ],
      mean: [
        ["Q1", "APAC", 1.5],
        ["Q1", "EMEA", 6],
        ["Q2", "APAC", 5],
        ["Q2", "EMEA", 4],
      ],
      median: [
        ["Q1", "APAC", 1.5],
        ["Q1", "EMEA", 6],
        ["Q2", "APAC", 5],
        ["Q2", "EMEA", 4],
      ],
      min: [
        ["Q1", "APAC", 1],
        ["Q1", "EMEA", 6],
        ["Q2", "APAC", 5],
        ["Q2", "EMEA", 4],
      ],
      max: [
        ["Q1", "APAC", 2],
        ["Q1", "EMEA", 6],
        ["Q2", "APAC", 5],
        ["Q2", "EMEA", 4],
      ],
    };
    for (const [aggregate, points] of Object.entries(expected)) {
      const body = {
        ...BASE,
        type: "bar",
        x: "quarter",
        y: "revenue",
        series: "region",
        aggregate,
      };
      const { spec } = chart.buildChartSpec(body, table);
      chart.assertLockedSpec(spec);
      assert.deepEqual(readPoints(spec, ["x", "color", "y"]), points, aggregate);
    }
    const counted = chart.buildChartSpec(
      { ...BASE, type: "bar", x: "region", aggregate: "count" },
      table,
    );
    assert.deepEqual(readPoints(counted.spec, ["x", undefined, "y"]), [
      ["APAC", 3],
      ["EMEA", 2],
    ]);
  });

  it("033/S-005 a y list folds into series named by column titles, and the sort orders by value", async () => {
    const { chart, parseDatasetCsv } = await loadAll();
    const table = toTable(parseDatasetCsv, SALES_FIELDS, SALES_CSV);
    const folded = chart.buildChartSpec(
      { ...BASE, type: "line", x: "quarter", y: ["revenue", "cost"], aggregate: "sum" },
      table,
    ).spec;
    assert.deepEqual(readPoints(folded, ["x", "color", "y"]), [
      ["Q1", "Revenue (AUD m)", 9],
      ["Q1", "Cost (AUD m)", 60],
      ["Q2", "Revenue (AUD m)", 9],
      ["Q2", "Cost (AUD m)", 90],
    ]);
    const sorted = chart.buildChartSpec(
      {
        ...BASE,
        type: "bar",
        x: "region",
        y: "revenue",
        aggregate: "sum",
        sort: "descending",
        horizontal: true,
      },
      table,
    ).spec;
    assert.deepEqual(readPoints(sorted, ["y", undefined, "x"]), [
      ["EMEA", 10],
      ["APAC", 8],
    ]);
    assert.equal(
      findChannel(sorted, "y")?.sort,
      null,
      "the sort sits in the rows, never in a sort array",
    );
    // File order B, C, A differs from both value orders, so each sort value shows.
    const mixed = toTable(
      parseDatasetCsv,
      { region: "string", revenue: "number" },
      "region,revenue\nB,2\nC,3\nA,1\n",
    );
    const orders: [string, string[]][] = [
      ["data", ["B", "C", "A"]],
      ["ascending", ["A", "B", "C"]],
      ["descending", ["C", "B", "A"]],
    ];
    for (const [sort, regions] of orders) {
      const spec = chart.buildChartSpec(
        { ...BASE, type: "bar", x: "region", y: "revenue", sort },
        mixed,
      ).spec;
      assert.deepEqual(
        readPoints(spec, ["x", undefined, "y"]).map(([region]) => region),
        regions,
        `sort ${sort}`,
      );
    }
  });

  it("033/S-005 a percent stack normalises, a pie gets its shares, and dates become epoch milliseconds", async () => {
    const { chart, parseDatasetCsv } = await loadAll();
    const table = toTable(parseDatasetCsv, SALES_FIELDS, SALES_CSV);
    const percent = chart.buildChartSpec(
      {
        ...BASE,
        type: "bar",
        x: "quarter",
        y: "revenue",
        series: "region",
        aggregate: "sum",
        stack: "percent",
      },
      table,
    ).spec;
    assert.equal(findChannel(percent, "y")?.stack, "normalize");
    const pieTable = toTable(
      parseDatasetCsv,
      { region: "string", revenue: "number" },
      "region,revenue\nAPAC,176\nEMEA,112\n",
    );
    const pie = chart.buildChartSpec(
      { ...BASE, type: "pie", x: "region", y: "revenue" },
      pieTable,
    ).spec;
    const rows = valuesOf(pie);
    const shares = Object.keys(rows[0] ?? {}).filter((key) =>
      rows.every((row) => {
        const share = row[key];
        return typeof share === "number" && share <= 1;
      }),
    );
    assert.ok(
      shares.some(
        (key) =>
          Math.abs(
            rows.reduce((sum, row) => {
              const share = row[key];
              return sum + (typeof share === "number" ? share : Number.NaN);
            }, 0) - 1,
          ) < 1e-9 && key !== "_row",
      ),
      `a pie row holds its share: ${JSON.stringify(rows)}`,
    );
    const dated = toTable(
      parseDatasetCsv,
      { day: "date", units: "integer" },
      "day,units\n2026-03-01,4\n2026-03-02,7\n",
    );
    const line = chart.buildChartSpec({ ...BASE, type: "line", x: "day", y: "units" }, dated).spec;
    assert.deepEqual(readPoints(line, ["x", undefined, "y"]), [
      [Date.UTC(2026, 2, 1), 4],
      [Date.UTC(2026, 2, 2), 7],
    ]);
    assert.equal(getObject(getChannel(line, "x").scale, "an x scale").type, "utc");
  });

  it("033/S-005 each unit spec has a literal title on each channel, the _row order and aria off", async () => {
    const { chart, parseDatasetCsv } = await loadAll();
    const table = toTable(parseDatasetCsv, SALES_FIELDS, SALES_CSV);
    for (const type of ["bar", "line", "area", "scatter", "pie", "donut"]) {
      const body: JsonObject =
        type === "pie" || type === "donut"
          ? { ...BASE, type, x: "region", y: "revenue", aggregate: "sum" }
          : type === "scatter"
            ? { ...BASE, type, x: "revenue", y: "cost" }
            : { ...BASE, type, x: "quarter", y: "revenue", series: "region", aggregate: "sum" };
      const { spec } = chart.buildChartSpec(body, table);
      assert.equal(getObject(spec.config, "a config").aria, false, `${type}: config.aria is false`);
      for (const unit of findUnits(spec)) {
        const encoding = unit.encoding;
        assert.ok(isObject(encoding), `${type}: each unit spec has an encoding`);
        assert.deepEqual(
          encoding.order,
          { field: "_row", type: "quantitative" },
          `${type}: order on _row`,
        );
        for (const [channel, definition] of Object.entries(encoding)) {
          if (!isObject(definition) || typeof definition.field !== "string" || channel === "order")
            continue;
          if (channel === "detail" || channel === "text") continue;
          assert.equal(
            typeof definition.title,
            "string",
            `${type}: the ${channel} channel has a literal title`,
          );
        }
      }
    }
  });
});

/** Each text key of a chart and its data holds a marked string, so a leak is easy to find. */
const MARK = "ZQXMARK";
const MARKED_FIELDS: JsonObject = {
  [`${MARK}k`]: { type: "string", title: `${MARK} key title` },
  [`${MARK}g`]: { type: "string", title: `${MARK} group title` },
  [`${MARK}v`]: { type: "number", title: `${MARK} value title` },
  [`${MARK}w`]: { type: "number", title: `${MARK} second value title` },
};
const MARKED_CSV = [
  `${MARK}k,${MARK}g,${MARK}v,${MARK}w`,
  `${MARK} a,${MARK} red,1,4`,
  `${MARK} a,${MARK} blue,2,5`,
  `${MARK} b,${MARK} red,3,6`,
  `${MARK} b,${MARK} blue,4,7`,
  "",
].join("\n");
const MARKED_BASE: JsonObject = {
  id: "marked",
  title: `${MARK} chart title`,
  description: `${MARK} chart description, long enough for the rule.`,
  data: "marked",
  "x-title": `${MARK} x axis`,
  "y-title": `${MARK} y axis`,
};

/** The chart test set of conformance §3: a stacked bar and a pie with colour domains, and every type. */
const MARKED_CHARTS: JsonObject[] = [
  { type: "bar", x: `${MARK}k`, y: `${MARK}v`, series: `${MARK}g`, stack: true },
  { type: "bar", x: `${MARK}k`, y: `${MARK}v`, series: `${MARK}g`, stack: "percent", labels: true },
  {
    type: "bar",
    x: `${MARK}k`,
    y: `${MARK}v`,
    aggregate: "sum",
    horizontal: true,
    sort: "descending",
  },
  { type: "line", x: `${MARK}k`, y: [`${MARK}v`, `${MARK}w`], labels: true },
  { type: "area", x: `${MARK}k`, y: `${MARK}v`, series: `${MARK}g` },
  { type: "scatter", x: `${MARK}v`, y: `${MARK}w`, series: `${MARK}g` },
  { type: "pie", x: `${MARK}g`, y: `${MARK}v`, aggregate: "sum" },
  { type: "donut", x: `${MARK}g`, y: `${MARK}v`, aggregate: "sum" },
].map((chart) => Object.assign({}, MARKED_BASE, chart));

const EXPRESSION_KEYS = new Set(["signal", "expr", "update", "init", "test"]);

/** Each path in a Vega spec where an expression property holds the mark. */
function findLeaks(value: Json, path: string, inExpression: boolean): string[] {
  if (typeof value === "string") return inExpression && value.includes(MARK) ? [path] : [];
  if (Array.isArray(value))
    return value.flatMap((entry, index) => findLeaks(entry, `${path}[${index}]`, inExpression));
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, entry]) =>
    findLeaks(entry, `${path}.${key}`, inExpression || EXPRESSION_KEYS.has(key)),
  );
}

describe("033/S-006 no file string in a chart expression", () => {
  it("033/S-006 no marked string reaches a signal, expr, update, init or test property (C66)", async () => {
    const { chart, buildVegaSpec, parseDatasetCsv } = await loadAll();
    const table = toTable(parseDatasetCsv, MARKED_FIELDS, MARKED_CSV);
    for (const body of MARKED_CHARTS) {
      const { spec } = chart.buildChartSpec(body, table);
      chart.assertLockedSpec(spec);
      const vega = buildVegaSpec(spec);
      assert.ok(
        JSON.stringify(vega).includes(MARK),
        `${JSON.stringify(body.type)}: the marked strings reach the Vega spec as data`,
      );
      assert.deepEqual(
        findLeaks(vega, "$", false),
        [],
        `${JSON.stringify(body.type)} ${JSON.stringify(body.stack ?? "")}`,
      );
    }
  });
});

describe("033/S-007 the locked profile check", () => {
  it("033/S-007 rejects each forbidden key and each field outside f0 to f63 and _row", async () => {
    const { chart, parseDatasetCsv } = await loadAll();
    const table = toTable(parseDatasetCsv, SALES_FIELDS, SALES_CSV);
    const good = chart.buildChartSpec(
      { ...BASE, type: "bar", x: "quarter", y: "revenue", series: "region" },
      table,
    ).spec;
    chart.assertLockedSpec(good);
    const breaks: [string, (spec: JsonObject) => void][] = [
      [
        "data.url",
        (spec) => {
          Reflect.set(spec, "data", { url: "https://example.com/data.json" });
        },
      ],
      [
        "named data",
        (spec) => {
          Reflect.set(spec, "data", { name: "table" });
        },
      ],
      [
        "datasets",
        (spec) => {
          spec.datasets = { a: [] };
        },
      ],
      [
        "transform",
        (spec) => {
          spec.transform = [{ filter: "true" }];
        },
      ],
      [
        "params",
        (spec) => {
          spec.params = [{ name: "p", value: 1 }];
        },
      ],
      [
        "usermeta",
        (spec) => {
          spec.usermeta = { a: 1 };
        },
      ],
      [
        "$ref",
        (spec) => {
          spec.$ref = "#/x";
        },
      ],
      [
        "mark tooltip",
        (spec) => {
          spec.mark = { type: "bar", tooltip: true };
        },
      ],
      [
        "image mark",
        (spec) => {
          spec.mark = "image";
        },
      ],
      [
        "facet",
        (spec) => {
          spec.facet = { field: "f0" };
        },
      ],
      [
        "channel bin",
        (spec) => {
          getChannel(spec, "x").bin = true;
        },
      ],
      [
        "channel aggregate",
        (spec) => {
          getChannel(spec, "y").aggregate = "sum";
        },
      ],
      [
        "channel condition",
        (spec) => {
          getChannel(spec, "x").condition = { test: "true", value: 1 };
        },
      ],
      [
        "channel href",
        (spec) => {
          getEncoding(spec).href = { field: "f0" };
        },
      ],
      [
        "raw field name",
        (spec) => {
          getChannel(spec, "x").field = "quarter";
        },
      ],
      [
        "field past f63",
        (spec) => {
          getChannel(spec, "x").field = "f64";
        },
      ],
      [
        "axis labelExpr",
        (spec) => {
          getChannel(spec, "x").axis = { labelExpr: "datum.label" };
        },
      ],
      [
        "no order channel",
        (spec) => {
          delete getEncoding(spec).order;
        },
      ],
      [
        "config aria",
        (spec) => {
          getObject(spec.config, "a config").aria = true;
        },
      ],
    ];
    for (const [name, breakSpec] of breaks) {
      const spec = structuredClone(good);
      breakSpec(spec);
      assert.throws(() => chart.assertLockedSpec(spec), Error, `${name} breaks the locked profile`);
    }
  });
});
