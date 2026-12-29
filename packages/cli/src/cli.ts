#!/usr/bin/env node
/**
 * The `tavola` command: `version [--json]`, `serve --stdio`, `check`, `rules` and `explain`
 * (implementation §3.2). Any other command prints usage and exits with code 2 (SL-13 FR-002).
 */
import manifest from "../package.json" with { type: "json" };
import { runCheck } from "./check.ts";
import { toShownText } from "./report.ts";
import { explainRule, writeRules } from "./rules.ts";
import { serve } from "./serve.ts";
import { UsageError } from "./usage-error.ts";

// The parse Worker must not read V8 code from a folder that the environment names.
delete process.env.NODE_COMPILE_CACHE;

const USAGE = `usage: tavola version [--json]
       tavola serve --stdio
       tavola check [--format text|agent|json|jsonl|sarif] [--fail-on error|warning|note]
                    [--config <file>] [--base <git-ref>] <path>...
       tavola rules [--format text|json|sarif]
       tavola explain <rule>
`;

function print(text: string): void {
  process.stdout.write(text);
}

async function main(args: string[]): Promise<number> {
  // Each argument is compared whole, so one argument "version --json" is not two.
  const command = JSON.stringify(args);
  if (command === JSON.stringify(["version"])) {
    print(`tavola ${manifest.version}\n`);
    return 0;
  }
  if (command === JSON.stringify(["version", "--json"])) {
    print(`${JSON.stringify({ version: manifest.version })}\n`);
    return 0;
  }
  if (command === JSON.stringify(["serve", "--stdio"])) {
    await serve(process.stdin, process.stdout);
    return 0;
  }
  const [name, ...rest] = args;
  try {
    if (name === "check") return await runCheck(rest, process.stdin, print);
    if (name === "rules") {
      print(writeRules(rest));
      return 0;
    }
    if (name === "explain") {
      print(explainRule(rest));
      return 0;
    }
  } catch (cause) {
    if (cause instanceof UsageError) {
      // A message can quote a path or a configuration key, so its hidden characters show as marks.
      process.stderr.write(`tavola: ${toShownText(cause.message)}\n`);
      return 2;
    }
    const message = cause instanceof Error ? cause.message : String(cause);
    process.stderr.write(`tavola: internal error: ${toShownText(message)}\n`);
    return 3;
  }
  process.stderr.write(USAGE);
  return 2;
}

// A single executable repeats its own path as argv[1], so both forms drop two entries.
process.exitCode = await main(process.argv.slice(2));
