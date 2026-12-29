import { expect, test } from "vitest";
import { parseBlockData } from "../../src/chart/draw-charts.ts";

const BODY = { fields: { col: "integer" }, csv: "col\n1\n2\n" };

test("the CSV cell budget of a file holds at its edge and gives a reason past it", () => {
  const budget = { left: 4 };
  expect(parseBlockData(BODY, budget)).toHaveProperty("table");
  expect(budget.left).toBe(2);
  expect(parseBlockData(BODY, budget)).toHaveProperty("table");
  expect(parseBlockData(BODY, budget)).toEqual({
    reason: "The file has more than 2,000,000 CSV cells.",
  });
});
