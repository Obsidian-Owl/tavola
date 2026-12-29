/**
 * `@tavola/chart`: the chart compiler of the page (feature 033 FR-005, FR-006, FR-010). The frame
 * bundle that runs Vega in the Scene frame Worker is the `./frame` entry.
 */
export { assertLockedSpec, LockedProfileError } from "./assert-locked-spec.ts";
export {
  buildChartSpec,
  ChartBodyError,
  type ChartBuild,
  type ChartDetail,
  type ChartOptions,
  type ChartType,
} from "./build-chart-spec.ts";
export { renderCellText } from "./render-cell-text.ts";
export { type ChartThemeConfig, type ChartThemes, DEFAULT_CHART_THEME } from "./theme.ts";
export { CATEGORY_ROLES, COLOR_ROLES, SCENE_LIMITS } from "./scene-types.ts";
export type {
  ColorRole,
  Paint,
  PathCommand,
  Scene,
  SceneDetail,
  SceneNode,
  ScenePoint,
  SceneRect,
  Shape,
  Stroke,
  TextShape,
} from "./scene-types.ts";
