/** `tavola rules` and `tavola explain <rule>` (SL-27 FR-012): the rule registry as the CLI prints it. */
import { RULE_ROWS } from "@tavola/core";
import { UsageError } from "./usage-error.ts";
import { toSarifRule } from "./write-sarif.ts";

/** The registry as text, JSON or SARIF rule entries. */
export function writeRules(args: readonly string[]): string {
  const [flag, format = "text"] = args;
  if (args.length > 0 && (flag !== "--format" || args.length !== 2)) {
    throw new UsageError("usage: tavola rules [--format text|json|sarif]");
  }
  const rows = RULE_ROWS.map(({ id, severity, stage, trigger, fix, home }) => ({
    id,
    severity,
    stage,
    trigger,
    fix,
    home,
  }));
  if (format === "json") return `${JSON.stringify(rows, undefined, 2)}\n`;
  if (format === "sarif") return `${JSON.stringify(RULE_ROWS.map(toSarifRule), undefined, 2)}\n`;
  if (format !== "text") throw new UsageError(`rules does not write ${format}`);
  return rows.map((row) => `${row.id} ${row.severity} ${row.stage}\n`).join("");
}

/** The trigger, severity, stage, fix and home of one rule. */
export function explainRule(args: readonly string[]): string {
  const [id] = args;
  const row = RULE_ROWS.find((each) => each.id === id);
  if (args.length !== 1 || row === undefined) {
    throw new UsageError(`explain needs one rule id from tavola rules, not ${args.join(" ")}`);
  }
  return [
    row.id,
    "",
    row.trigger,
    "",
    `Severity: ${row.severityText}`,
    `Stage: ${row.stage}`,
    `Fix: ${row.fix}`,
    `Home: ${row.home}`,
    "",
  ].join("\n");
}
