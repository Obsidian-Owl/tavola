/* oxlint-disable id-length -- a chart body names its axes x and y */
import { expect, test } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { buildChartSpec } from "../../src/build-chart-spec.ts";
import { renderChartScene } from "../../src/frame/run-vega.ts";
import { DEFAULT_CHART_THEME } from "../../src/theme.ts";

const TABLE: DatasetTable = {
  columns: [
    { name: "year", title: "Year", type: "integer" },
    { name: "amount", title: "Amount", type: "number" },
  ],
  rows: [
    [2001, 5],
    [2002, 7],
    [2003, 6],
  ],
};

interface SceneNode {
  shape: { kind: string; r?: number };
  fill: { kind: string; role?: string };
  opacity: number;
  role: string;
}

async function drawNodes(type: string): Promise<SceneNode[]> {
  const { spec, details } = buildChartSpec({ type, x: "year", y: "amount" }, TABLE);
  const reply = await renderChartScene({ spec, details });
  if (!("scene" in reply)) throw new Error(reply.reason);
  const scene: { nodes: SceneNode[] } = JSON.parse(reply.scene);
  return scene.nodes.filter((node) => node.fill.kind === "role" && node.role === "symbol");
}

test("an area keeps its fill alpha on a theme role colour", async () => {
  const marks = await drawNodes("area");
  expect(marks.length).toBeGreaterThan(0);
  for (const mark of marks) expect(mark.opacity).toBeCloseTo(0.85, 5);
});

test("a scatter point keeps its alpha, and a circle of size 48 has the radius Vega draws", async () => {
  const marks = await drawNodes("scatter");
  expect(marks.length).toBe(3);
  for (const mark of marks) {
    expect(mark.opacity).toBeLessThan(1);
    if (mark.shape.kind === "circle") expect(mark.shape.r).toBeCloseTo(Math.sqrt(48) / 2, 5);
  }
});

test("a category colour that equals the muted text keeps each node on its own role", async () => {
  const light = DEFAULT_CHART_THEME.light;
  const theme = {
    ...light,
    range: { ...light.range, category: [light.axis.labelColor, ...light.range.category.slice(1)] },
  };
  const { spec, details } = buildChartSpec({ type: "bar", x: "year", y: "amount" }, TABLE, {
    theme,
  });
  const reply = await renderChartScene({ spec, details });
  if (!("scene" in reply)) throw new Error(reply.reason);
  const scene: { nodes: SceneNode[] } = JSON.parse(reply.scene);
  const bars = scene.nodes.filter((node) => node.role === "symbol");
  const labels = scene.nodes.filter((node) => node.shape.kind === "text");
  expect(bars.length).toBe(3);
  for (const bar of bars) expect(bar.fill.role).toBe("chart.category-1");
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) expect(label.fill.role).toMatch(/^color\.text/u);
  expect(labels.some((label) => label.fill.role === "color.text-muted")).toBe(true);
});
