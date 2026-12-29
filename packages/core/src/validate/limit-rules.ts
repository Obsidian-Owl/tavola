/**
 * The count limits of a file in pins §10: rich blocks, the diagram text and assets. The Structure stage meets
 * them, so it reports `limit.exceeded` once for each limit, at the first block or asset over it.
 */
import type { Node } from "@tavola/schemas";
import type { Context } from "./context.ts";

const MIB = 1024 * 1024;
const LIMIT_HELP = "Split the file, or remove some blocks or assets.";

/** A limit on the rich blocks of a file. Each block that `isIn` takes counts once. */
interface BlockLimit {
  what: string;
  most: number;
  isIn: (name: string) => boolean;
}

const BLOCK_LIMITS: readonly BlockLimit[] = [
  { what: "rich blocks", most: 200, isIn: () => true },
  { what: "charts", most: 100, isIn: (name) => name === "chart" },
  { what: "diagrams", most: 50, isIn: (name) => name === "mermaid" },
  { what: "extension blocks", most: 50, isIn: (name) => name.includes(".") },
];

/** The diagram ceiling of pins §10, in characters of the diagram text after the header. */
const DIAGRAM_TEXT = 20_000;

/** The asset limits of pins §10, counted in file order by the declared `size` (R-PKG-011). */
const ASSET_COUNT = 100;
const ASSET_SIZE = 8 * MIB;
const ASSET_TOTAL = 22 * MIB;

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

function reportAssetLimits(context: Context): void {
  let total = 0;
  for (const [index, entry] of (context.tree.assets ?? []).entries()) {
    total += entry.size;
    const over =
      index >= ASSET_COUNT
        ? `more than ${String(ASSET_COUNT)} assets`
        : entry.size > ASSET_SIZE
          ? "an asset over 8 MiB"
          : total > ASSET_TOTAL
            ? "assets over 22 MiB in total"
            : undefined;
    if (over === undefined) continue;
    context.findings.push({
      rule: "limit.exceeded",
      start: entry.position.start.offset,
      end: entry.position.end.offset,
      message: `The file has ${over}.`,
      help: LIMIT_HELP,
    });
    return;
  }
}

/** `limit.exceeded` for the block and asset counts of the file. */
export function reportCountLimits(context: Context): void {
  reportBlocks(context);
  reportAssetLimits(context);
}
