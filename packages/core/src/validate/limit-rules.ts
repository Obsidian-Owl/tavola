/**
 * The block limits of a file in pins §10: rich block counts and the diagram text. The Structure
 * stage meets them, so it reports `limit.exceeded` once for each limit, at the first block over it.
 * Parse reports the asset limits.
 */
import type { Node } from "@tavola/schemas";
import type { Context } from "./context.ts";

const LIMIT_HELP = "Split the file, or remove some blocks or assets.";

/** A limit on the rich blocks of a file. Each block that `isIn` takes counts once. */
interface BlockLimit {
  what: string;
  most: number;
  isIn: (name: string) => boolean;
}

/** The charts that one file may draw (pins §10). The viewer shows the charts past it as code. */
export const CHART_LIMIT = 100;

const BLOCK_LIMITS: readonly BlockLimit[] = [
  { what: "rich blocks", most: 200, isIn: () => true },
  { what: "charts", most: CHART_LIMIT, isIn: (name) => name === "chart" },
  { what: "diagrams", most: 50, isIn: (name) => name === "mermaid" },
  { what: "extension blocks", most: 50, isIn: (name) => name.includes(".") },
];

/** The diagram ceiling of pins §10, in characters of the diagram text after the header. */
const DIAGRAM_TEXT = 20_000;

function reportBlocks(context: Context): void {
  const counts = BLOCK_LIMITS.map(() => 0);
  for (const node of context.nodes) {
    if (node.type !== "richBlock") continue;
    const { name, payload } = node as Node & { name?: unknown; payload?: unknown };
    if (typeof name !== "string") continue;
    if (typeof payload === "string" && Array.from(payload).length > DIAGRAM_TEXT) {
      context.findings.push({
        rule: "limit.exceeded",
        start: node.position.start.offset,
        end: node.position.end.offset,
        message: `The diagram text is over ${String(DIAGRAM_TEXT)} characters.`,
        help: "Split the diagram into smaller diagrams.",
      });
    }
    for (const [index, limit] of BLOCK_LIMITS.entries()) {
      if (!limit.isIn(name)) continue;
      counts[index] = (counts[index] ?? 0) + 1;
      if (counts[index] !== limit.most + 1) continue;
      context.findings.push({
        rule: "limit.exceeded",
        start: node.position.start.offset,
        end: node.position.end.offset,
        message: `The file has more than ${String(limit.most)} ${limit.what}.`,
        help: LIMIT_HELP,
      });
    }
  }
}

/** `limit.exceeded` for the block counts of the file. Parse reports the asset limits. */
export function reportCountLimits(context: Context): void {
  reportBlocks(context);
}
