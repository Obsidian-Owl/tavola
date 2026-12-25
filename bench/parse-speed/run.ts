// Runs the EXP-06 measures and writes one run (FR-009, data model "Run"), or prints the report.
//   node run.ts [--only parse,edit,request,browser,sweep] [--out results.json] [--sweep-stop 2000]
//   node run.ts --report results-ci.json [results-ci-2.json] [--laptop results-laptop.json]
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { parseArgs } from "node:util";
import { findBodyByteLimit, measureParse as measureBrowserParse, openBrowser, type SweepStep } from "./measure-browser.ts";
import { buildBinary, measureRequest } from "./measure-binary.ts";
import { measureEdit, measureParse } from "./measure-node.ts";
import { renderReport } from "./report.ts";
import { WARM_UP } from "./samples.ts";
import { buildTestFile, KIB, KINDS, MIB, type TestFile, type TestFileKind } from "./test-files.ts";

export type MeasureName = "parse" | "edit" | "request" | "sweep";
export type Host = "node" | "chromium" | "binary";

export interface Samples {
  readonly measure: { readonly name: MeasureName; readonly host: Host; readonly throttle: number };
  readonly testFile: { readonly kind: TestFileKind; readonly bytes: number; readonly seed: number; readonly sha256: string };
  readonly warmUp: number;
  readonly milliseconds: number[];
}

export interface Run {
  readonly runner: string;
  readonly cpu: string;
  readonly node: string;
  chromium?: string;
  readonly harnessCommit: string;
  readonly date: string;
  readonly samples: Samples[];
  readonly bodyByteLimits: Partial<Record<TestFileKind, number | null>>;
}

const ALL_MEASURES = ["parse", "edit", "request", "browser", "sweep"];

function toSamples(name: MeasureName, host: Host, throttle: number, file: TestFile, milliseconds: number[]): Samples {
  const { kind, bytes, seed, sha256 } = file;
  return { measure: { name, host, throttle }, testFile: { kind, bytes, seed, sha256 }, warmUp: WARM_UP, milliseconds };
}

function getCommit(): string {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA;
  return spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim() || "unknown";
}

async function measureAll(only: readonly string[], sweepStop: number): Promise<Run> {
  const run: Run = {
    runner: process.env.GITHUB_ACTIONS
      ? `GitHub Actions ${process.env.ImageOS ?? ""} ${process.env.ImageVersion ?? ""}`.trim()
      : "local",
    cpu: `${cpus()[0]?.model ?? "unknown"} (${cpus().length} cores)`,
    node: process.version,
    harnessCommit: getCommit(),
    date: new Date().toISOString(),
    samples: [],
    bodyByteLimits: {},
  };
  const files50 = KINDS.map((kind) => buildTestFile(kind, 50 * KIB));
  const log = (text: string) => process.stderr.write(`${text}\n`);

  if (only.includes("parse")) {
    for (const file of files50) {
      log(`parse node ${file.kind}`);
      run.samples.push(toSamples("parse", "node", 1, file, measureParse(file)));
    }
  }
  if (only.includes("edit")) {
    for (const kind of KINDS) {
      for (const bytes of [256 * KIB, MIB]) {
        const file = buildTestFile(kind, bytes);
        log(`edit node ${kind} ${bytes}`);
        run.samples.push(toSamples("edit", "node", 1, file, measureEdit(file)));
      }
    }
  }
  if (only.includes("request")) {
    await buildBinary();
    for (const file of files50) {
      log(`request binary ${file.kind}`);
      run.samples.push(toSamples("request", "binary", 1, file, measureRequest(file)));
    }
  }
  if (only.includes("browser")) {
    const session = await openBrowser(1);
    run.chromium = session.version;
    for (const file of files50) {
      log(`parse chromium ${file.kind}`);
      run.samples.push(toSamples("parse", "chromium", 1, file, await measureBrowserParse(session, file)));
    }
    await session.browser.close();
  }
  if (only.includes("sweep")) {
    const session = await openBrowser(4);
    run.chromium = session.version;
    for (const kind of KINDS) {
      const steps: SweepStep[] = [];
      log(`sweep chromium ${kind}`);
      const limit = await findBodyByteLimit(session, kind, steps, sweepStop);
      run.bodyByteLimits[kind] = limit ?? null;
      for (const step of steps) {
        run.samples.push(toSamples("sweep", "chromium", 4, buildTestFile(kind, step.bytes), step.milliseconds));
      }
    }
    await session.browser.close();
  }
  return run;
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    only: { type: "string", default: ALL_MEASURES.join(",") },
    out: { type: "string", default: "results.json" },
    report: { type: "boolean", default: false },
    laptop: { type: "string" },
    "sweep-stop": { type: "string", default: "2000" },
  },
});

if (values.report) {
  const load = (path: string): Run => JSON.parse(readFileSync(path, "utf8"));
  const laptop = values.laptop === undefined ? undefined : load(values.laptop);
  process.stdout.write(renderReport(positionals.map(load), laptop));
} else {
  const only = values.only.split(",");
  const unknown = only.filter((name) => !ALL_MEASURES.includes(name));
  if (unknown.length > 0) throw new Error(`unknown measure: ${unknown.join(", ")}`);
  const run = await measureAll(only, Number(values["sweep-stop"]));
  writeFileSync(values.out, `${JSON.stringify(run, null, 1)}\n`);
  process.stderr.write(`wrote ${values.out}: ${run.samples.length} sample sets\n`);
}
