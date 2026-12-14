// The sample loop and the summary of EXP-06 (FR-002, data model "Samples" and "Summary").
export const WARM_UP = 5;
export const SAMPLE_COUNT = 30;

export interface Summary {
  readonly median: number;
  readonly percentile95: number;
  readonly budget?: number;
  readonly verdict?: "meets" | "misses";
  readonly marginPercent?: number;
}

// Runs `call` WARM_UP times, then SAMPLE_COUNT timed times. Works in Node.js and in a browser.
export function measureCall(call: () => unknown, count = SAMPLE_COUNT): number[] {
  for (let i = 0; i < WARM_UP; i++) call();
  const milliseconds: number[] = [];
  for (let i = 0; i < count; i++) {
    const start = performance.now();
    call();
    milliseconds.push(performance.now() - start);
  }
  return milliseconds;
}

function nearestRank(sorted: readonly number[], percent: number): number {
  const rank = Math.ceil((percent / 100) * sorted.length);
  return sorted[Math.max(0, rank - 1)];
}

// The budget applies to the median, or to the 95th percentile when `onPercentile95` is set.
export function buildSummary(
  milliseconds: readonly number[],
  budget?: number,
  onPercentile95 = false,
): Summary {
  const sorted = [...milliseconds].sort((left, right) => left - right);
  const median = (sorted[Math.floor((sorted.length - 1) / 2)] + sorted[Math.ceil((sorted.length - 1) / 2)]) / 2;
  const percentile95 = nearestRank(sorted, 95);
  if (budget === undefined) return { median, percentile95 };
  const measured = onPercentile95 ? percentile95 : median;
  return {
    median,
    percentile95,
    budget,
    verdict: measured <= budget ? "meets" : "misses",
    marginPercent: ((budget - measured) / budget) * 100,
  };
}
