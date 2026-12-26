// Takes Mermaid blocks out of a Markdown file, and names the diagram type (FR-001).
import { createHash } from "node:crypto";

export type DiagramType = "flowchart" | "sequence" | "other";

export interface Block {
  index: number; // 0-based index among the mermaid blocks of the file
  text: string;
  type: DiagramType;
}

const FENCE_OPEN = /^( {0,3})(`{3,}|~{3,})[ \t]*mermaid[ \t]*$/i;

export function findBlocks(markdown: string): Block[] {
  const lines = markdown.split(/\r\n|\r|\n/);
  const blocks: Block[] = [];
  for (let i = 0; i < lines.length; i++) {
    const open = FENCE_OPEN.exec(lines[i]);
    if (!open) continue;
    const indent = open[1].length;
    const fence = open[2];
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      const close = lines[j].trim();
      if (close.startsWith(fence[0].repeat(fence.length)) && /^[`~]+$/.test(close)) break;
      body.push(indent > 0 ? lines[j].replace(new RegExp(`^ {0,${indent}}`), "") : lines[j]);
    }
    const text = `${body.join("\n")}\n`;
    blocks.push({ index: blocks.length, text, type: findType(text) });
    i = j;
  }
  return blocks;
}

export function findType(text: string): DiagramType {
  const lines = text.split("\n");
  let i = 0;
  // Skip blank lines, a front matter, comments and directives.
  while (i < lines.length && lines[i].trim() === "") i++;
  if (lines[i]?.trim() === "---") {
    i++;
    while (i < lines.length && lines[i].trim() !== "---") i++;
    i++;
  }
  for (; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === "" || t.startsWith("%%")) continue;
    if (/^(flowchart|graph)(\s|$)/.test(t)) return "flowchart";
    if (/^sequenceDiagram(\s|$)/.test(t)) return "sequence";
    return "other";
  }
  return "other";
}

export function hashText(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}
