/**
 * The chart theme object (feature 033 FR-010) and the base chart style (FR-011). The theme compiler
 * of SL-22 writes one `ChartThemeConfig` for each colour scheme. Until a file has a theme, charts use
 * `DEFAULT_CHART_THEME`, which matches the doc view tokens.
 */

/** The Vega-Lite `config` of one colour scheme. Every colour is 6-digit hex. */
export interface ChartThemeConfig {
  background: string;
  font: string;
  title: { color: string; font: string };
  axis: {
    labelColor: string;
    titleColor: string;
    domainColor: string;
    tickColor: string;
    gridColor: string;
  };
  legend: { titleColor: string; labelColor: string };
  range: { category: string[]; ramp: string[]; heatmap: string[]; diverging: string[] };
  bar: { cornerRadiusEnd: number };
}

/** The theme object of each colour scheme. */
export interface ChartThemes {
  light: ChartThemeConfig;
  dark?: ChartThemeConfig;
}

const FONT = '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif';

function buildDefault(
  ink: string,
  inkSoft: string,
  line: string,
  background: string,
  category: string[],
): ChartThemeConfig {
  return {
    background,
    font: FONT,
    title: { color: ink, font: FONT },
    axis: {
      labelColor: inkSoft,
      titleColor: ink,
      domainColor: inkSoft,
      tickColor: inkSoft,
      gridColor: line,
    },
    legend: { titleColor: ink, labelColor: inkSoft },
    range: {
      category,
      ramp: [line, category[0] ?? ink],
      heatmap: [line, category[0] ?? ink],
      diverging: [category[1] ?? ink, line, category[0] ?? ink],
    },
    bar: { cornerRadiusEnd: 10 },
  };
}

/** The theme objects that match the doc view tokens of `doc-view.css`. */
export const DEFAULT_CHART_THEME: Readonly<Required<ChartThemes>> = {
  light: buildDefault("#1b1f24", "#4a5260", "#d9dde3", "#ffffff", [
    "#2457c5",
    "#c2410c",
    "#1d7a4a",
    "#7a3cc5",
    "#b3261e",
    "#5b6b7f",
    "#0e7c86",
    "#8a6100",
  ]),
  dark: buildDefault("#e7e9ec", "#a9b0bb", "#353b44", "#121417", [
    "#8fb0ff",
    "#ff9b6b",
    "#6fd19b",
    "#c9a4ff",
    "#ff8a80",
    "#a3b1c2",
    "#5fd0d9",
    "#e2b84f",
  ]),
};

/**
 * The Vega-Lite `config` of a chart: the base style of FR-011 under the theme object. The grid sits
 * on the value axis only, axes have no domain line, and axis text is muted.
 */
export function buildChartConfig(
  theme: ChartThemeConfig,
  valueAxis: "x" | "y",
): Record<string, unknown> {
  const categoryAxis = valueAxis === "x" ? "axisY" : "axisX";
  const valueAxisKey = valueAxis === "x" ? "axisX" : "axisY";
  const first = theme.range.category[0] ?? theme.title.color;
  return {
    aria: false,
    background: theme.background,
    font: theme.font,
    view: { stroke: null },
    title: { color: theme.title.color, font: theme.title.font },
    axis: {
      ...theme.axis,
      domain: false,
      ticks: false,
      labelFontSize: 12,
      titleFontSize: 12,
      titleFontWeight: "normal",
      labelPadding: 6,
      titlePadding: 10,
    },
    [categoryAxis]: { grid: false },
    [valueAxisKey]: { grid: true, tickCount: 5 },
    legend: {
      ...theme.legend,
      orient: "top",
      labelFontSize: 12,
      titleFontSize: 12,
      symbolType: "circle",
    },
    range: {
      category: theme.range.category,
      ramp: theme.range.ramp,
      heatmap: theme.range.heatmap,
      diverging: theme.range.diverging,
    },
    mark: { color: first },
    bar: { cornerRadiusEnd: theme.bar.cornerRadiusEnd, stroke: theme.background, strokeWidth: 1 },
    arc: { stroke: theme.background, strokeWidth: 1 },
    line: { strokeWidth: 2 },
    point: { size: 36, filled: true },
    text: { color: theme.title.color, fontSize: 12 },
  };
}
