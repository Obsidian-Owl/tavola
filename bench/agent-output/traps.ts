// The five syntax traps of validator §7 (S-005). `findTrap` names the traps in one file.
import type { Code, RootContent } from "mdast";
import type { Diagnostic } from "./check.ts";
import { parseFile } from "./parse.ts";
import { parseTavolaYaml } from "./yaml-body.ts";

export const TRAPS = ["flow-mapping", "mermaid-id-header", "decorative-break", "moved-marker", "title-only-slide"] as const;
export type Trap = (typeof TRAPS)[number];

function codeBlocks(nodes: readonly RootContent[], found: Code[] = []): Code[] {
  for (const node of nodes) {
    if (node.type === "code") {
      found.push(node);
    } else if ("children" in node) {
      codeBlocks(node.children as RootContent[], found);
    }
  }
  return found;
}

export function findTrap(text: string, diagnostics: readonly Diagnostic[]): Trap[] {
  const traps: Trap[] = [];
  // Flow mappings: a chart or dataset body with a flow collection, and an error in that block.
  const blocks = codeBlocks(parseFile(text).tree.children);
  for (const block of blocks) {
    if (block.lang !== "chart" && block.lang !== "dataset") {
      continue;
    }
    const start = block.position?.start.offset ?? 0;
    const end = block.position?.end.offset ?? 0;
    const inBlock = diagnostics.some((item) => item.severity === "error" && item.start >= start && item.start <= end && (item.rule.startsWith("schema.") || item.rule.startsWith("syntax.yaml")));
    if (inBlock && parseTavolaYaml(block.value).flowCollection) {
      traps.push("flow-mapping");
    }
  }
  for (const item of diagnostics) {
    if ((item.rule === "id.missing" && item.message.includes("`mermaid`")) || (item.rule === "schema.diagram-subset" && item.message.includes("header"))) {
      traps.push("mermaid-id-header");
    } else if (item.rule === "deck.break-empty" || (item.rule === "syntax.setext-heading" && /\n\s{0,3}-{3,}\s*$/.test(text.slice(item.start, item.end)))) {
      traps.push("decorative-break");
    } else if (item.rule === "deck.marker-empty" || item.rule === "deck.layout-position") {
      traps.push("moved-marker");
    } else if (item.rule === "deck.statement-slide") {
      traps.push("title-only-slide");
    }
  }
  return traps;
}

// Other common faults, outside the five traps, that the report counts for the Skill authors.
export function findOtherFaults(diagnostics: readonly Diagnostic[]): string[] {
  return diagnostics.filter((item) => item.severity === "error").map((item) => item.rule);
}
