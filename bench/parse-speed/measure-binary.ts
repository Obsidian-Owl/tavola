// Native binary measure of EXP-06 (FR-006): one check request to a Node.js SEA, start-up included.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";
import { WARM_UP, SAMPLE_COUNT } from "./samples.ts";
import type { TestFile } from "./test-files.ts";

const folder = new URL(".", import.meta.url).pathname;
export const BINARY_PATH = join(folder, "dist/tavola-bench");

// Bundles the entry, then builds the SEA with the running Node.js (`node --build-sea`).
export async function buildBinary(): Promise<void> {
  await build({
    entryPoints: [join(folder, "binary.ts")],
    bundle: true,
    format: "cjs",
    platform: "node",
    target: "node26",
    outfile: join(folder, "dist/binary.cjs"),
  });
  const result = spawnSync(process.execPath, ["--build-sea", "sea-config.json"], { cwd: folder, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`SEA build failed: ${result.stderr}`);
}

// Each sample spawns the binary, sends one request and waits for its exit.
export function measureRequest(file: TestFile): number[] {
  const path = join(mkdtempSync(join(tmpdir(), "exp-06-")), `${file.kind}-${file.bytes}.md`);
  writeFileSync(path, file.content);
  const input = JSON.stringify({ method: "check", path });
  const milliseconds: number[] = [];
  for (let i = 0; i < WARM_UP + SAMPLE_COUNT; i++) {
    const start = performance.now();
    const result = spawnSync(BINARY_PATH, [], { input, encoding: "utf8" });
    const elapsed = performance.now() - start;
    if (result.status !== 0 || !result.stdout.includes('"method":"check"')) {
      throw new Error(`request failed: ${result.stderr}`);
    }
    if (i >= WARM_UP) milliseconds.push(elapsed);
  }
  return milliseconds;
}
