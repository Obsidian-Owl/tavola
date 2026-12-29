import { describe, it } from "node:test";
import { assertCasesPass } from "./parser-cases.ts";

describe("layout block format items of feature 034", () => {
  it("034/S-001 a grid highlight names one card or cell by its number, and any other value is invalid", () => {
    assertCasesPass(["lay-highlight-"], "lay");
  });

  it("034/S-002 a kpi tile trend is a list of 2 to 52 numbers, and any other trend is invalid", () => {
    assertCasesPass(["lay-trend-"], "lay");
  });
});
