// Marker placement of S-003. A deck task lists its intended slides. A marker is right when its
// token and its scope match at the intended heading (research row "Markers").
import type { Blockquote, Heading, RootContent } from "mdast";
import { parseFile } from "./parse.ts";

export interface IntendedMarker {
  readonly heading: string;
  readonly marker: string; // "slide", "slide-only", "notes-only", "doc-only" or "layout NAME"
  readonly scope: "section" | "block";
}

export interface MarkerCheck {
  readonly intended: IntendedMarker;
  readonly right: boolean;
  readonly reason?: "no-heading" | "no-marker" | "wrong-scope";
}

function headingText(node: Heading): string {
  const text = node.children.map((child) => ("value" in child && child.type !== "html" ? child.value : "children" in child ? headingText(child as unknown as Heading) : "")).join("");
  return normalise(text);
}

function normalise(text: string): string {
  return text.replace(/\{#[^}]*\}/g, "").replace(/\s+/g, " ").trim().toLowerCase();
}

function tokensOf(node: Blockquote): { tokens: string[]; empty: boolean } {
  const first = node.children[0];
  if (first?.type !== "paragraph") {
    return { tokens: [], empty: false };
  }
  const text = first.children.map((child) => ("value" in child ? child.value : "")).join("").replace(/\\\[/g, "[");
  const match = /^\s*((?:\[![^\]]+\]\s*)+)/.exec(text);
  if (match === null) {
    return { tokens: [], empty: false };
  }
  const tokens = [...(match[1] as string).matchAll(/\[!([^\]]+)\]/g)].map((token) => (token[1] as string).trim().replace(/\s+/g, " ").toLowerCase());
  return { tokens, empty: text.slice(match[0].length).trim() === "" && node.children.length === 1 };
}

export function checkMarkers(text: string, intended: readonly IntendedMarker[]): MarkerCheck[] {
  const nodes = parseFile(text).tree.children;
  return intended.map((want) => {
    const index = nodes.findIndex((node) => node.type === "heading" && headingText(node) === normalise(want.heading));
    if (index === -1) {
      return { intended: want, right: false, reason: "no-heading" };
    }
    const heading = nodes[index] as Heading;
    const section: RootContent[] = [];
    for (const node of nodes.slice(index + 1)) {
      if (node.type === "heading" && node.depth <= heading.depth) {
        break;
      }
      section.push(node);
    }
    const marker = want.marker.toLowerCase();
    const holders = section.flatMap((node, position) => {
      if (node.type !== "blockquote") {
        return [];
      }
      const read = tokensOf(node);
      return read.tokens.includes(marker) ? [{ position, empty: read.empty }] : [];
    });
    if (holders.length === 0) {
      return { intended: want, right: false, reason: "no-marker" };
    }
    const right = want.scope === "section" ? holders.some((holder) => holder.position === 0 && holder.empty) : holders.some((holder) => !holder.empty);
    return right ? { intended: want, right } : { intended: want, right, reason: "wrong-scope" };
  });
}
