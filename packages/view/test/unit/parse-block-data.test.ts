import { expect, test } from "vitest";
import { parseBlockData } from "../../src/chart/draw-charts.ts";

// Two columns and two rows: four cells, so a count of rows alone or columns alone fails.
const BODY = { fields: { one: "integer", two: "integer" }, csv: "one,two\n1,2\n3,4\n" };
const REASON = { reason: "The file has more than 2,000,000 CSV cells." };

test("the CSV cell budget of a file holds at its edge and gives a reason past it", () => {
  const budget = { left: 8 };
  expect(parseBlockData(BODY, budget)).toHaveProperty("table");
  expect(budget.left).toBe(4);
  expect(parseBlockData(BODY, budget)).toHaveProperty("table");
  expect(budget.left).toBe(0);
  expect(parseBlockData(BODY, budget)).toEqual(REASON);
});

test("one cell past the budget gives the reason", () => {
  expect(parseBlockData(BODY, { left: 3 })).toEqual(REASON);
});

test("a spent budget refuses a block without parsing it", () => {
  // Bad CSV would give a CSV reason if the block were parsed.
  const bad = { fields: { one: "integer" }, csv: 'one\n"open\n' };
  expect(parseBlockData(bad, { left: -1 })).toEqual(REASON);
});
