#!/usr/bin/env node
/**
 * The `tavola` command: `version [--json]` and `serve --stdio` (implementation §3.2).
 * Any other command prints usage and exits with code 2 (SL-13 FR-002).
 */
import manifest from "../package.json" with { type: "json" };
import { serve } from "./serve.ts";

// The parse Worker must not read V8 code from a folder that the environment names.
delete process.env.NODE_COMPILE_CACHE;

const USAGE = "usage: tavola version [--json]\n       tavola serve --stdio\n";

async function main(args: string[]): Promise<number> {
  // Each argument is compared whole, so one argument "version --json" is not two.
  const command = JSON.stringify(args);
  if (command === JSON.stringify(["version"])) {
    process.stdout.write(`tavola ${manifest.version}\n`);
    return 0;
  }
  if (command === JSON.stringify(["version", "--json"])) {
    process.stdout.write(`${JSON.stringify({ version: manifest.version })}\n`);
    return 0;
  }
  if (command === JSON.stringify(["serve", "--stdio"])) {
    await serve(process.stdin, process.stdout);
    return 0;
  }
  process.stderr.write(USAGE);
  return 2;
}

// A single executable repeats its own path as argv[1], so both forms drop two entries.
process.exitCode = await main(process.argv.slice(2));
