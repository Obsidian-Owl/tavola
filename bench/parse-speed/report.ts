// Renders the EXP-06 report from CI runs and an optional laptop run (FR-008, quickstart §3).
import type { Run, Samples } from "./run.ts";
import { buildSummary } from "./samples.ts";
import { KIB } from "./test-files.ts";

// Budgets of pins §9 on the reference laptop. `onPercentile95` marks a 95th percentile budget.
const BUDGETS: Record<string, { readonly milliseconds: number; readonly onPercentile95: boolean; readonly row: string }> = {
  "parse/node": { milliseconds: 150, onPercentile95: false, row: "Core parse, one 50 KiB file" },
  "parse/chromium": { milliseconds: 150, onPercentile95: false, row: "Core parse, one 50 KiB file" },
  "edit/node": { milliseconds: 100, onPercentile95: true, row: "LSP check after an edit, file up to 1 MiB" },
  "request/binary": { milliseconds: 250, onPercentile95: true, row: "Native binary, one check request" },
};

const CALIBRATION_KIND = "prose";

function keyOf(samples: Samples): string {
  return `${samples.measure.name}/${samples.measure.host}/${samples.testFile.kind}/${samples.testFile.bytes}`;
}

function findSamples(run: Run, name: string, host: string, kind: string, bytes: number): Samples | undefined {
  return run.samples.find((samples) => keyOf(samples) === `${name}/${host}/${kind}/${bytes}`);
}

export interface Calibration {
  readonly ciMedian: number;
  readonly laptopMedian: number;
  readonly factor: number;
  readonly spread: number;
}

// The ratio of the CI median to the laptop median of the Node.js parse of the 50 KiB prose file.
export function getCalibrationFactor(ci: Run, laptop: Run): Calibration | undefined {
  const ciSamples = findSamples(ci, "parse", "node", CALIBRATION_KIND, 50 * KIB);
  const laptopSamples = findSamples(laptop, "parse", "node", CALIBRATION_KIND, 50 * KIB);
  if (ciSamples === undefined || laptopSamples === undefined) return undefined;
  const ciSummary = buildSummary(ciSamples.milliseconds);
  const laptopSummary = buildSummary(laptopSamples.milliseconds);
  return {
    ciMedian: ciSummary.median,
    laptopMedian: laptopSummary.median,
    factor: ciSummary.median / laptopSummary.median,
    // The worse of the two 95th-percentile-to-median ratios, in per cent.
    spread:
      Math.max(ciSummary.percentile95 / ciSummary.median, laptopSummary.percentile95 / laptopSummary.median) * 100 -
      100,
  };
}

const format = (value: number) => value.toFixed(1);
const formatBytes = (bytes: number) => (bytes >= 1024 * KIB ? `${bytes / (1024 * KIB)} MiB` : `${bytes / KIB} KiB`);

export function renderReport(ciRuns: readonly Run[], laptop?: Run): string {
  const lines: string[] = [];
  const calibration = laptop === undefined ? undefined : getCalibrationFactor(ciRuns[0], laptop);
  const factor = calibration?.factor ?? 1;

  lines.push("## Runs", "", "| Run | Runner | CPU | Node.js | Chromium | Commit | Date |", "|---|---|---|---|---|---|---|");
  for (const [index, run] of [...ciRuns, ...(laptop ? [laptop] : [])].entries()) {
    const label = index < ciRuns.length ? `CI ${index + 1}` : "Laptop";
    lines.push(
      `| ${label} | ${run.runner} | ${run.cpu} | ${run.node} | ${run.chromium ?? "none"} | \`${run.harnessCommit.slice(0, 7)}\` | ${run.date.slice(0, 10)} |`,
    );
  }

  lines.push(
    "",
    "## Budgets",
    "",
    `Each CI value is the slower of the CI runs (spec §5). The laptop value is the CI value divided by the calibration factor ${format(factor)}.`,
    "",
    "| Budget | Host | File | Budget ms | CI median | CI p95 | Laptop value | Verdict | Margin |",
    "|---|---|---|---|---|---|---|---|---|",
  );
  const keys = [...new Set(ciRuns[0].samples.map(keyOf))].filter((key) => !key.startsWith("sweep/"));
  for (const key of keys) {
    const [name, host, kind, bytes] = key.split("/");
    const budget = BUDGETS[`${name}/${host}`];
    const summaries = ciRuns
      .map((run) => findSamples(run, name, host, kind, Number(bytes)))
      .filter((samples) => samples !== undefined)
      .map((samples) => buildSummary(samples.milliseconds));
    const slowest = summaries.reduce((left, right) => (right.median > left.median ? right : left));
    const measured = budget.onPercentile95 ? slowest.percentile95 : slowest.median;
    const laptopValue = measured / factor;
    const verdict = laptopValue <= budget.milliseconds ? "meets" : "misses";
    const margin = ((budget.milliseconds - laptopValue) / budget.milliseconds) * 100;
    lines.push(
      `| ${budget.row} | ${host} | ${kind}, ${formatBytes(Number(bytes))} | ${budget.milliseconds}${budget.onPercentile95 ? " (p95)" : ""} | ${format(slowest.median)} | ${format(slowest.percentile95)} | ${format(laptopValue)} | ${verdict} | ${format(margin)}% |`,
    );
  }

  lines.push(
    "",
    "## Body byte limit",
    "",
    `The largest body that parses in less than 2 s in Chromium with a 4 times CPU throttle (FR-007), in steps of 256 KiB. The raw limit uses the CI time. The calibrated limit divides each CI median by the factor ${format(factor)} first. "At least" marks a sweep that stopped before the calibrated time reached 2 s.`,
    "",
    "| File kind | Run | Raw limit | Calibrated limit |",
    "|---|---|---|---|",
  );
  for (const kind of Object.keys(ciRuns[0].bodyByteLimits)) {
    for (const [index, run] of ciRuns.entries()) {
      const raw = run.bodyByteLimits[kind as keyof Run["bodyByteLimits"]];
      const steps = run.samples
        .filter((samples) => samples.measure.name === "sweep" && samples.testFile.kind === kind)
        .map((samples) => ({ bytes: samples.testFile.bytes, median: buildSummary(samples.milliseconds).median / factor }))
        .sort((left, right) => left.bytes - right.bytes);
      const firstMiss = steps.findIndex((step) => step.median >= 2000);
      const passing = firstMiss === -1 ? steps : steps.slice(0, firstMiss);
      const calibrated =
        passing.length === 0
          ? "under 256 KiB"
          : `${firstMiss === -1 ? "at least " : ""}${formatBytes(passing[passing.length - 1].bytes)}`;
      lines.push(
        `| ${kind} | CI ${index + 1} | ${raw === null || raw === undefined ? "under 256 KiB" : formatBytes(raw)} | ${calibrated} |`,
      );
    }
  }

  lines.push("", "## Calibration", "");
  if (calibration === undefined) {
    lines.push("No laptop run yet. The factor is 1, so each laptop value equals the CI value.");
  } else {
    lines.push(
      "| CI median | Laptop median | Factor | Spread |",
      "|---|---|---|---|",
      `| ${format(calibration.ciMedian)} | ${format(calibration.laptopMedian)} | ${calibration.factor.toFixed(2)} | ${format(calibration.spread)}% |`,
    );
  }
  return `${lines.join("\n")}\n`;
}
