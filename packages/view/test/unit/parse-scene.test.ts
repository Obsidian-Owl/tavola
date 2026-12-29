/* oxlint-disable id-length -- the scene format names its coordinates x and y */
import { expect, test } from "vitest";
import { parseScene } from "../../src/chart/parse-scene.ts";

function buildBar(key: string, detail: number): Record<string, unknown> {
  return {
    parent: 0,
    shape: { kind: "rect", x: 10, y: 20, width: 30, height: 60, radius: 0 },
    fill: { kind: "role", role: "chart.category-1" },
    opacity: 1,
    role: "symbol",
    key,
    detail,
    focusOrder: Number(key.slice(1)),
  };
}

function buildScene(bars: Record<string, unknown>[]): string {
  return JSON.stringify({
    width: 120,
    height: 80,
    nodes: [
      { shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object" },
      ...bars,
    ],
    details: [
      { title: "Q1", lines: [{ label: "Revenue", value: "120.0" }] },
      { title: "Q2", lines: [{ label: "Revenue", value: "80.0" }] },
    ],
  });
}

test("each detail serves one node, so no label text is copied past the text limit", () => {
  expect(parseScene(buildScene([buildBar("r0", 0), buildBar("r1", 1)]))).toHaveProperty("scene");
  expect(parseScene(buildScene([buildBar("r0", 0), buildBar("r1", 0)]))).toEqual({
    reason:
      "The scene breaks the scene format: nodes[2].detail names a detail that another node names.",
  });
});

test("an unknown key is named by its path only, never by the key text", () => {
  const bar = { ...buildBar("r0", 0), ["x".repeat(10_000)]: 1 };
  const result = parseScene(buildScene([bar]));
  expect(result).toEqual({
    reason: "The scene breaks the scene format: nodes[1] has an unknown key.",
  });
});
