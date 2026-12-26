// The command line of the prototype Skill script: `tavola-check.mjs [--format agent] [--fix] [--profile deck] FILE`.
import { readFileSync, writeFileSync } from "node:fs";
import { checkFile, countErrors, formatAgent } from "./check.ts";
import { applyFixes } from "./fixes.ts";

const args = process.argv.slice(2);
const file = args.filter((arg, index) => !arg.startsWith("--") && args[index - 1] !== "--format" && args[index - 1] !== "--profile").at(-1);
if (file === undefined) {
  process.stderr.write("Usage: tavola-check.mjs [--format agent] [--fix] [--profile deck] FILE\n");
  process.exit(2);
}
const options = args.includes("--profile") && args[args.indexOf("--profile") + 1] === "deck" ? { profile: "deck" as const } : {};
let text = readFileSync(file, "utf8");
if (args.includes("--fix")) {
  const result = applyFixes(text, options);
  if (result.text !== text) {
    writeFileSync(file, result.text);
    text = result.text;
  }
  process.stdout.write(`Applied ${result.applied.length} fix(es) in ${result.passes} pass(es).\n`);
}
const diagnostics = checkFile(text, options);
process.stdout.write(`${formatAgent(text, diagnostics, file)}\n`);
process.exit(countErrors(diagnostics) > 0 ? 1 : 0);
