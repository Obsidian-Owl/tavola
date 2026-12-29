/** The compile step of the view (feature 033 FR-006, FR-012): a checked build, or one reason. */
import type { DatasetTable } from "@tavola/core";
import {
  assertLockedSpec,
  buildChartSpec,
  type ChartBuild,
  type ChartThemeConfig,
} from "@tavola/chart";

/** The chart limits of pins §10. */
const MARK_LIMIT = 10_000;
const SERIES_LIMIT = 50;

/**
 * Compiles one chart body against its data and checks the spec against the locked profile.
 * Gives the build, or the reason for the failure display. No unchecked spec leaves this step.
 */
export function compileChart(
  body: Record<string, unknown>,
  source: { table: DatasetTable } | { reason: string },
  theme: ChartThemeConfig,
  lang: string,
): ChartBuild | string {
  if (!("table" in source)) return source.reason;
  try {
    const build = buildChartSpec(body, source.table, { theme, lang });
    const groups = new Set(
      build.table.rows.map((row) => (build.table.columns.length > 2 ? row[1] : null)),
    );
    if (build.details.length > MARK_LIMIT)
      return "The chart has more marks than the viewer can draw.";
    if (groups.size > SERIES_LIMIT) return "The chart has more series than the viewer can draw.";
    assertLockedSpec(build.spec);
    return build;
  } catch (error) {
    return error instanceof Error ? error.message : "The chart could not be compiled.";
  }
}
