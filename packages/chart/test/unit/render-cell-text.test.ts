import { expect, test } from "vitest";
import { renderCellText } from "../../src/render-cell-text.ts";

test("a number with no format shows its shortest form to 15 significant digits", () => {
  expect(renderCellText(0.1 + 0.2, {}, "en")).toBe("0.3");
  expect(renderCellText(1.5, {}, "en")).toBe("1.5");
  expect(renderCellText(123_456_789_012, {}, "en")).toBe("123456789012");
  expect(renderCellText("text", {}, "en")).toBe("text");
  expect(renderCellText(null, {}, "en")).toBe("");
});
