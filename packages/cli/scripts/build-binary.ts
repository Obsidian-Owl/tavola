/**
 * Builds the native `tavola` binary for the host target (SL-13 FR-010). It bundles the parse
 * Worker into a string, bundles the CLI around it, then runs `node --build-sea`.
 * Run it with the Node.js version of pins §4, which the binary embeds.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(PACKAGE, "dist");
const MAIN = join(DIST, "tavola.mjs");
const OUTPUT = join(DIST, process.platform === "win32" ? "tavola.exe" : "tavola");

function run(program: string, args: string[]): void {
  const result = spawnSync(program, args, { stdio: "inherit" });
  if (result.status !== 0) throw new Error(`${program} ${args.join(" ")} failed`);
}

mkdirSync(DIST, { recursive: true });
const worker = await build({
  entryPoints: [join(PACKAGE, "src/parse-worker.ts")],
  bundle: true,
  platform: "node",
  format: "cjs",
  target: "node24",
  write: false,
});
const workerSource = worker.outputFiles[0]?.text;
if (workerSource === undefined) throw new Error("esbuild wrote no Worker bundle");
await build({
  entryPoints: [join(PACKAGE, "src/cli.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node24",
  outfile: MAIN,
  define: { TAVOLA_WORKER_SOURCE: JSON.stringify(workerSource) },
});

// Code cache and snapshots stay off: neither works with an ESM main on every target.
const config = join(DIST, "sea-config.json");
writeFileSync(
  config,
  `${JSON.stringify({
    main: MAIN,
    mainFormat: "module",
    output: OUTPUT,
    disableExperimentalSEAWarning: true,
    useCodeCache: false,
    useSnapshot: false,
    // NODE_OPTIONS never reaches the parser of hostile files, so it cannot add --require or --inspect.
    execArgvExtension: "none",
    // SIGUSR1 must not open the inspector on a running serve.
    execArgv: ["--disable-sigusr1"],
  })}\n`,
);
run(process.execPath, ["--build-sea", config]);
// The build changes the signed Node.js executable, so macOS needs a new ad hoc signature.
if (process.platform === "darwin") run("codesign", ["--sign", "-", "--force", OUTPUT]);
console.log(`built ${OUTPUT}`);
