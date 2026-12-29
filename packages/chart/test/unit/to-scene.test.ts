/* oxlint-disable id-length -- a chart body names its axes x and y */
import { expect, test } from "vitest";
import type { DatasetTable } from "@tavola/core";
import { buildChartSpec } from "../../src/build-chart-spec.ts";
import { renderChartScene } from "../../src/frame/run-vega.ts";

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
