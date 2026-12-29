import { expect, test } from "vitest";
import { buildRoleMap } from "../../src/frame/to-scene.ts";
import { buildChartConfig, DEFAULT_CHART_THEME } from "../../src/theme.ts";

test("each theme colour of the config maps to its colour role, by lowercase hex", () => {
  const light = DEFAULT_CHART_THEME.light;
  const roles = buildRoleMap(buildChartConfig(light, "y"));
  expect(roles.get(light.background)).toEqual(["color.background"]);
  expect(roles.get(light.title.color)).toEqual(["color.text"]);
  expect(roles.get(light.axis.labelColor)).toEqual(["color.text-muted"]);
  expect(roles.get(light.axis.gridColor)).toEqual(["color.border"]);
  for (const [index, colour] of light.range.category.entries()) {
    expect(roles.get(colour.toLowerCase())).toEqual([`chart.category-${String(index + 1)}`]);
  }
});

test("a colour keeps each of its roles in config order, and a config with no colours maps none", () => {
  const roles = buildRoleMap({ background: "#ABCDEF", title: { color: "#abcdef" } });
  expect(roles.get("#abcdef")).toEqual(["color.background", "color.text"]);
  expect(buildRoleMap(undefined).size).toBe(0);
  expect(buildRoleMap({ range: { category: "#ffffff" } }).size).toBe(0);
});
