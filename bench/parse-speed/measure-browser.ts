// Headless Chromium measures of EXP-06: core parse (FR-004) and the body byte sweep (FR-007).
import { build } from "esbuild";
import { type Browser, chromium, type Page } from "playwright";
import { buildSummary } from "./samples.ts";
import { buildTestFile, KIB, MIB, type TestFile, type TestFileKind } from "./test-files.ts";

// Above this size the core parses in a Worker (pins §9).
export const WORKER_THRESHOLD = 256 * KIB;
export const SWEEP_STEP = 256 * KIB;
export const SWEEP_CEILING = 32 * MIB;
export const SWEEP_BUDGET = 2000;

export interface BrowserSession {
  readonly browser: Browser;
  readonly page: Page;
  readonly version: string;
}

async function buildBundle(): Promise<string> {
  const result = await build({
    entryPoints: [new URL("./worker.ts", import.meta.url).pathname],
    bundle: true,
    format: "iife",
    // Neutral, not browser: the browser build of a micromark dependency needs `document`,
    // which a Worker lacks. The core needs the same DOM-free build.
    platform: "neutral",
    mainFields: ["module", "main"],
    target: "es2022",
    write: false,
    minify: true,
  });
  return result.outputFiles[0].text;
}

export async function openBrowser(throttle: number): Promise<BrowserSession> {
  const bundle = await buildBundle();
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
  const page = await browser.newPage();
  await page.addScriptTag({ content: bundle });
  await page.evaluate((code) => {
    (globalThis as unknown as { workerUrl: string }).workerUrl = URL.createObjectURL(
      new Blob([code], { type: "text/javascript" }),
    );
  }, bundle);
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: throttle });
  return { browser, page, version: browser.version() };
}

// Times `parse` in the page, or in a Worker above WORKER_THRESHOLD. The clock runs where the parse runs.
export async function measureParse(
  session: BrowserSession,
  file: TestFile,
  count?: number,
  inWorker = file.bytes > WORKER_THRESHOLD,
): Promise<number[]> {
  const bytes = Array.from(file.content);
  return session.page.evaluate(
    async ({ bytes, count, inWorker }) => {
      const content = new Uint8Array(bytes);
      const scope = globalThis as unknown as {
        runSamples: (content: Uint8Array, count?: number) => number[];
        workerUrl: string;
      };
      if (!inWorker) return scope.runSamples(content, count);
      const worker = new Worker(scope.workerUrl);
      const samples = await new Promise<number[]>((resolve, reject) => {
        worker.onmessage = (event) => resolve(event.data);
        worker.onerror = (event) => reject(new Error(event.message));
        worker.postMessage({ bytes: content, count });
      });
      worker.terminate();
      return samples;
    },
    { bytes, count, inWorker },
  );
}

export interface SweepStep {
  readonly bytes: number;
  readonly milliseconds: number[];
}

// Grows the body by SWEEP_STEP until the median reaches `stop` ms, by default SWEEP_BUDGET.
// A stop above SWEEP_BUDGET lets the report apply the budget after calibration.
// Undefined: even the first step reaches SWEEP_BUDGET.
// The sweep times the page, not a Worker: the CDP CPU throttle slows the page but not a Worker
// (measured: 4 times on the page, none in the Worker). The parse code is the same in both.
export async function findBodyByteLimit(
  session: BrowserSession,
  kind: TestFileKind,
  steps: SweepStep[],
  stop = SWEEP_BUDGET,
): Promise<number | undefined> {
  let limit: number | undefined;
  let missed = false;
  for (let bytes = SWEEP_STEP; bytes <= SWEEP_CEILING; bytes += SWEEP_STEP) {
    const milliseconds = await measureParse(session, buildTestFile(kind, bytes), undefined, false);
    steps.push({ bytes, milliseconds });
    const median = buildSummary(milliseconds).median;
    if (median >= SWEEP_BUDGET) missed = true;
    if (!missed) limit = bytes;
    if (median >= stop) break;
  }
  return limit;
}
