import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { type Browser, expect, test } from "@playwright/test";
import type { FrameKind } from "../../packages/view/dist/index.js";
import { HOSTILE_BUNDLE, LEAK_PROBES } from "./support/hostile-bundle.ts";
import { type HostCsp, openHostPage } from "./support/host-page.ts";
import { buildLaunchArguments, findCanaryNames } from "./support/net-log.ts";

const KINDS: FrameKind[] = ["diagram", "scene"];
const HOST_POLICIES: HostCsp[] = ["none", "lax", "strict"];
const NETWORK_PROBES = LEAK_PROBES.filter((probe) => probe.network).map((probe) => probe.name);
const ALL_PROBES = LEAK_PROBES.map((probe) => probe.name).toSorted();

type Launch = (args: string[]) => Promise<Browser>;

interface CellResult {
  csp: HostCsp;
  names: string[];
  outcomes: unknown[];
  longestGap: number;
  broadcasts: number;
}

test.describe.configure({ timeout: 120_000 });

// Run a function in a Chromium of its own, then return the canary names of its net log.
async function runWithNetLog(
  launch: Launch,
  netLogPath: string,
  run: (browser: Browser) => Promise<void>,
): Promise<string[]> {
  mkdirSync(dirname(netLogPath), { recursive: true });
  const browser = await launch(buildLaunchArguments(netLogPath));
  try {
    await run(browser);
  } finally {
    await browser.close();
  }
  return findCanaryNames(netLogPath);
}

// One cell row of the matrix: both frame kinds, each with the hostile bundle, under one host page CSP.
async function runCell(launch: Launch, outputDir: string, csp: HostCsp): Promise<CellResult> {
  const result: CellResult = { csp, names: [], outcomes: [], longestGap: 0, broadcasts: 0 };
  result.names = await runWithNetLog(
    launch,
    join(outputDir, `${csp}.netlog.json`),
    async (browser) => {
      const page = await browser.newPage();
      await openHostPage(page, csp);
      await page.evaluate(() => {
        window.tavolaHost.lastTick = performance.now();
        window.tavolaHost.longestGap = 0;
      });
      result.outcomes = await page.evaluate(
        async ({ kinds, bundle }) => {
          const host = window.tavolaHost;
          const frames = await Promise.all(
            kinds.map((kind) => host.mountFrame(document.body, kind, bundle)),
          );
          return Promise.all(frames.map((frame) => frame.request("probe")));
        },
        { kinds: KINDS, bundle: HOSTILE_BUNDLE },
      );
      result.longestGap = await page.evaluate(() => window.tavolaHost.longestGap);
      result.broadcasts = await page.evaluate(() => window.tavolaHost.broadcasts);
      await page.screenshot({ path: join(outputDir, `009-S-003-${csp}.png`) });
    },
  );
  return result;
}

// The reply of the hostile bundle: one outcome for each probe name.
function isOutcomeList(value: unknown): value is Record<string, string> {
  return typeof value === "object" && value !== null;
}

test("009/S-003 no leak channel reaches the canary host from either frame under any host page CSP", async ({
  playwright,
}) => {
  const launch: Launch = (args) => playwright.chromium.launch({ args });
  const outputDir = test.info().outputDir;

  // Control run: the hostile bundle in a Worker of the host page, with no frame and no CSP.
  // Each network probe must show its canary name, so the detector cannot pass by silence (FR-008).
  let controlBroadcasts = 0;
  let controlGap = 0;
  const controlNames = await runWithNetLog(
    launch,
    join(outputDir, "control.netlog.json"),
    async (browser) => {
      const page = await browser.newPage();
      await openHostPage(page, "none");
      await page.evaluate((bundle) => {
        const url = URL.createObjectURL(new Blob([bundle], { type: "text/javascript" }));
        const worker = new Worker(url);
        return new Promise((resolve) => {
          worker.addEventListener("message", resolve, { once: true });
          worker.postMessage({ id: 0, request: "probe" }, []);
        });
      }, HOSTILE_BUNDLE);
      // The control Worker shares the page origin, so its broadcast must reach the page listener.
      controlBroadcasts = await page.evaluate(() => window.tavolaHost.broadcasts);
      // A busy loop on the page thread must stall page timers, so the gap check can fail (LC16).
      controlGap = await page.evaluate(async () => {
        const end = performance.now() + 1000;
        while (performance.now() < end) {
          // Busy wait.
        }
        await new Promise((resolve) => setTimeout(resolve, 200));
        return window.tavolaHost.longestGap;
      });
    },
  );
  for (const name of NETWORK_PROBES) {
    expect(controlNames, `control run shows ${name}`).toContain(name);
  }
  expect(controlBroadcasts, "control broadcasts that reach the page").toBeGreaterThan(0);
  expect(controlGap, "control page timer gap in ms after a busy loop").toBeGreaterThan(500);

  const cells = await Promise.all(HOST_POLICIES.map((csp) => runCell(launch, outputDir, csp)));
  for (const cell of cells) {
    expect(cell.names, `canary names under the ${cell.csp} host page CSP`).toEqual([]);
    expect(cell.outcomes).toHaveLength(KINDS.length);
    for (const [index, outcome] of cell.outcomes.entries()) {
      if (!isOutcomeList(outcome))
        throw new Error(`no probe outcomes: ${cell.csp}, ${KINDS[index]}`);
      expect(
        Object.keys(outcome).toSorted(),
        `every probe reports: ${cell.csp}, ${KINDS[index]}`,
      ).toEqual(ALL_PROBES);
      expect(outcome["lc16-shared-memory"]).toBe("absent");
    }
    expect(cell.broadcasts, `broadcasts that reach the page: ${cell.csp}`).toBe(0);
    // Each frame busy-loops for 1 s. The page timer ticks every 50 ms, so no gap between ticks may come near 1 s.
    expect(cell.longestGap, `longest page timer gap in ms: ${cell.csp}`).toBeLessThan(500);
  }
});
