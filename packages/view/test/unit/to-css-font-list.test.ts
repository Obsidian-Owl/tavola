import { expect, test } from "vitest";
import { toCssFontList } from "../../src/chart/to-css-font-list.ts";

test("a chart font list quotes each family name and keeps the generic keywords", () => {
  expect(toCssFontList("Source Serif 4, Georgia, serif")).toBe(
    '"Source Serif 4", "Georgia", serif',
  );
  expect(toCssFontList('"Segoe UI", system-ui, -apple-system')).toBe(
    '"Segoe UI", system-ui, -apple-system',
  );
});
