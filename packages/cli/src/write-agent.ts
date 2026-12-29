/**
 * The `agent` format of `tavola check` (validator §5, diagnostic §agent format): errors first,
 * then the rest by position. Repeats of one rule in one block share one entry. It stops after
 * the agent diagnostics limit of pins §10, and the summary counts every diagnostic.
 */
import type { Diagnostic } from "@tavola/core";
import { type FileReport, summarise, toShownPath, toShownText, writeSummary } from "./report.ts";

/** The agent diagnostics limit of pins §10 (AGT-05). */
const AGENT_LIMIT = 20;
const RANK: Record<Diagnostic["severity"], number> = { error: 0, warning: 1, note: 2 };

interface Entry {
  uri: string;
  diagnostic: Diagnostic;
  repeats: number;
}

/** The entries in agent order, with repeats of one rule in one block joined. */
function listEntries(files: readonly FileReport[]): Entry[] {
  const entries: Entry[] = [];
  const byBlock = new Map<string, Entry>();
  for (const file of files) {
    for (const diagnostic of file.diagnostics) {
      const { block } = diagnostic.location;
      const key = `${file.uri}\n${block ?? ""}\n${diagnostic.rule}`;
      const earlier = block === undefined ? undefined : byBlock.get(key);
      if (earlier !== undefined) {
        earlier.repeats += 1;
        continue;
      }
      const entry = { uri: file.uri, diagnostic, repeats: 0 };
      if (block !== undefined) byBlock.set(key, entry);
      entries.push(entry);
    }
  }
  // Array sort is stable, so each rank keeps the file and position order.
  return entries.toSorted(
    (left, right) => RANK[left.diagnostic.severity] - RANK[right.diagnostic.severity],
  );
}

export function writeAgent(files: readonly FileReport[]): string {
  const lines: string[] = [];
  for (const { uri, diagnostic, repeats } of listEntries(files).slice(0, AGENT_LIMIT)) {
    const { location } = diagnostic;
    const inside = toShownText(
      [location.block && `block ${location.block}`, location.pointer].filter(Boolean).join(", "),
    );
    const place = `${toShownPath(uri)}:${location.startLine}:${location.startColumn}`;
    lines.push(
      `${diagnostic.severity}[${diagnostic.rule}] ${place}${inside === "" ? "" : ` (${inside})`}`,
      `  ${toShownText(diagnostic.message)}`,
    );
    if (diagnostic.help !== undefined) lines.push(`  help: ${toShownText(diagnostic.help)}`);
    if (repeats > 0) lines.push(`  repeats: ${repeats} more in this block.`);
  }
  lines.push(writeSummary(summarise(files)));
  return `${lines.join("\n")}\n`;
}
