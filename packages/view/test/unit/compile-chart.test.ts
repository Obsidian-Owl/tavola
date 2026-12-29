/* oxlint-disable id-length, id-denylist -- a chart body names its axes x and y, and Vega-Lite names its data */
import { expect, test, vi } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { DEFAULT_CHART_THEME } from "@tavola/chart";
import { compileChart } from "../../src/chart/compile-chart.ts";

// A compiler that writes a spec outside the locked profile: a data URL that Vega would load.
vi.mock(import("@tavola/chart"), async (importOriginal) => {
  const chart = await importOriginal();
  return {
    ...chart,
    buildChartSpec: (...input: Parameters<typeof chart.buildChartSpec>) => {
      const build = chart.buildChartSpec(...input);
      return { ...build, spec: { ...build.spec, data: { url: "https://example.com/rows.json" } } };
    },
  };
});

test("a spec outside the locked profile gives a reason, so no frame request is sent", () => {
  const table: DatasetTable = {
    columns: [
      { name: "region", title: "Region", type: "string" },
      { name: "units", title: "Units", type: "number" },
    ],
    rows: [["APAC", 3]],
  };
  const body = { type: "bar", x: "region", y: "units" };
  const result = compileChart(body, { table }, DEFAULT_CHART_THEME.light, "en");
  expect(result).toBe("spec.data.url: is a forbidden key (locked Vega-Lite profile)");
});
