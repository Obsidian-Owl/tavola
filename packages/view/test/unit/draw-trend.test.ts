import { describe, expect, it } from "vitest";
import { toTrendPoints } from "../../src/doc/draw-trend.ts";

describe("toTrendPoints", () => {
  it("spreads the values across the width, low at the bottom and high at the top", () => {
    expect(toTrendPoints([1, 3, 2])).toEqual([
      [0, 22],
      [50, 2],
      [100, 12],
    ]);
  });

  it("draws equal values as a flat line in the middle", () => {
    expect(toTrendPoints([5, 5, 5, 5]).map(([, down]) => down)).toEqual([12, 12, 12, 12]);
  });

  it("keeps negative values in the box", () => {
    const points = toTrendPoints([-4, 0, -2]);
    expect(points.map(([, down]) => down)).toEqual([22, 2, 12]);
    expect(points.at(-1)?.[0]).toBe(100);
  });

  it("draws values near the largest number without overflow", () => {
    expect(toTrendPoints([-1e308, 0, 1e308]).map(([, down]) => down)).toEqual([22, 12, 2]);
  });
});
