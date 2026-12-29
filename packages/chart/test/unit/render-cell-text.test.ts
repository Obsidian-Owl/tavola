import { expect, test } from "vitest";
import { renderCellText } from "../../src/render-cell-text.ts";

test("a number with no format shows exactly, even at the edge of the safe integers", () => {
  expect(renderCellText(9_007_199_254_740_991, {}, "en")).toBe("9007199254740991");
  expect(renderCellText(1_234_567_890_123_457, {}, "en")).toBe("1234567890123457");
  expect(renderCellText(1.5, {}, "en")).toBe("1.5");
  expect(renderCellText("text", {}, "en")).toBe("text");
  expect(renderCellText(null, {}, "en")).toBe("");
});

test("a number format follows the document language", () => {
  expect(renderCellText(1250.5, {}, "de-DE", { decimals: 1 })).toBe("1.250,5");
  expect(renderCellText(1250.5, {}, "en-AU", { decimals: 1 })).toBe("1,250.5");
});
