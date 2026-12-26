// S-004: the fix check of FR-008 over all runs. It counts the agent fixes, then seeds faults in
// valid drafts until 200 fixes exist, and writes fix-checks.json for the report.
// Usage: node fix-check.ts results.jsonl [--target 200]
import { readFileSync, writeFileSync } from "node:fs";
import { checkFile } from "./check.ts";
import { checkFix, machineFix } from "./fixes.ts";
import { FAULT_KINDS, seedFault } from "./seed-faults.ts";

interface Row {
  readonly agent: string;
  readonly taskId: string;
  readonly kind: string;
  readonly attempt: number;
  readonly valid: boolean;
  readonly draftText?: string;
  readonly fixChecks?: { ruleId: string; wrong: boolean; reason?: string }[];
}

const args = process.argv.slice(2);
const input = args[0] ?? "results.jsonl";
const target = args.includes("--target") ? Number(args[args.indexOf("--target") + 1]) : 200;
const rows = readFileSync(input, "utf8").split("\n").filter((line) => line.trim() !== "").map((line) => JSON.parse(line) as Row);
const checks: { ruleId: string; source: string; wrong: boolean; reason?: string; run: string; fault?: string }[] = [];
for (const row of rows) {
  for (const check of row.fixChecks ?? []) {
    checks.push({ ...check, source: "agent", run: `${row.agent}/${row.taskId}/${row.attempt}` });
  }
}
const valid = rows.filter((row) => row.valid && row.draftText !== undefined);
let seed = 1;
outer: for (let round = 0; round < 50 && checks.length < target; round += 1) {
  for (const row of valid) {
    for (const kind of FAULT_KINDS) {
      if (checks.length >= target) {
        break outer;
      }
      const faulty = seedFault(row.draftText as string, kind, seed);
      seed += 1;
      if (faulty === undefined) {
        continue;
      }
      const options = row.kind === "deck" ? { profile: "deck" as const } : {};
      const fixable = checkFile(faulty, options).filter((item) => machineFix(item) !== undefined);
      const first = fixable[0];
      if (first === undefined) {
        continue;
      }
      checks.push({ ruleId: first.rule, source: "seeded", fault: kind, run: `${row.agent}/${row.taskId}/${row.attempt}`, ...checkFix(faulty, first, options) });
    }
  }
}
writeFileSync("fix-checks.json", `${JSON.stringify(checks, null, 2)}\n`);
const wrong = checks.filter((check) => check.wrong);
process.stdout.write(`${checks.length} fixes checked: ${checks.filter((check) => check.source === "agent").length} from agent files, ${checks.filter((check) => check.source === "seeded").length} seeded. Wrong: ${wrong.length}.\n`);
for (const check of wrong) {
  process.stdout.write(`  wrong: ${check.ruleId} (${check.reason}) in ${check.run}${check.fault ? `, seeded ${check.fault}` : ""}\n`);
}
