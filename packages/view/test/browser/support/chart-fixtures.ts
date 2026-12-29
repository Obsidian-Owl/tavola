import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { ViewerFile } from "./open-viewer.ts";

const CHART_FIXTURES: string = join(import.meta.dirname, "../fixtures/charts");

/** Read a chart or dataset fixture by its name, as `readFixture` does for the doc view fixtures. */
export function readChartFixture(name: string): ViewerFile {
  return { name, bytes: readFileSync(join(CHART_FIXTURES, `${name}.txt`)) };
}

/** A file with one scatter chart of `count` points, built in memory so that no large fixture sits on disk. */
export function buildScatterFile(count: number): ViewerFile {
  // Two `y` columns give two marks for each record, so `count` marks fit in the record limit.
  const rows = Array.from(
    { length: Math.ceil(count / 2) },
    (_value, index) => `    ${index},${(index * 7) % 101},${(index * 13) % 97}`,
  );
  const text = [
    "---",
    'tavola: "1.0"',
    "title: Many points",
    "description: A scatter chart with many points.",
    "date: 2026-12-29",
    "---",
    "",
    "# Many points",
    "",
    "```chart",
    "id: many-points",
    "type: scatter",
    "title: Many points",
    "description: A scatter chart with more points than the viewer draws.",
    "data:",
    "  fields:",
    "    x: integer",
    "    low: integer",
    "    high: integer",
    "  csv: |",
    "    x,low,high",
    ...rows,
    "x: x",
    "y: [low, high]",
    "```",
    "",
  ].join("\n");
  return { name: "many-points.tavola.md", bytes: Buffer.from(text) };
}
