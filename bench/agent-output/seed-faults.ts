// Seeded faults for S-004 (FR-008). Each kind makes one machineApplicable fix of the checker.
// `seedFault` puts one fault into a valid file at a seeded spot, or returns undefined.
import GithubSlugger from "github-slugger";

export const FAULT_KINDS = ["document-wrapper", "unclosed-at-end", "length-collision", "block-id", "mermaid-header", "heading-legacy"] as const;
export type FaultKind = (typeof FAULT_KINDS)[number];

// A small seeded generator (mulberry32), so a seed gives the same spot on each run.
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(items: readonly T[], next: () => number): T | undefined {
  return items.length === 0 ? undefined : items[Math.floor(next() * items.length)];
}

export function seedFault(text: string, kind: FaultKind, seed: number): string | undefined {
  const next = random(seed);
  const lines = text.split("\n");
  switch (kind) {
    case "document-wrapper":
      return text.startsWith("---") ? `\`\`\`\`markdown\n${text.endsWith("\n") ? text : `${text}\n`}\`\`\`\`\n` : undefined;
    case "unclosed-at-end": {
      // Cut the file after the last line that opens a rich block's body, so that fence is open at the end.
      const closers = lines.flatMap((line, index) => (/^```\s*$/.test(line) ? [index] : []));
      const last = closers.at(-1);
      if (last === undefined) {
        return undefined;
      }
      return `${lines.slice(0, last).join("\n")}\n`;
    }
    case "length-collision": {
      const headings = lines.flatMap((line, index) => (/^## /.test(line) ? [index] : []));
      const at = pick(headings, next);
      if (at === undefined) {
        return undefined;
      }
      const example = ["", "```markdown", "An example list:", "", "```text", "- one", "```", "```", ""];
      return [...lines.slice(0, at + 1), ...example, ...lines.slice(at + 1)].join("\n");
    }
    case "block-id": {
      const ids = lines.flatMap((line, index) => (/^id: [a-z]/.test(line) && /^```(chart|dataset)\s*$/.test(lines[index - 1] ?? "") ? [index] : []));
      const at = pick(ids, next);
      if (at === undefined) {
        return undefined;
      }
      return lines.filter((_, index) => index !== at).join("\n");
    }
    case "mermaid-header": {
      const opens = lines.flatMap((line, index) => (/^```mermaid\s*$/.test(line) && lines[index + 1] === "---" && lines[index + 3] === "---" ? [index] : []));
      const at = pick(opens, next);
      if (at === undefined) {
        return undefined;
      }
      return lines.filter((_, index) => index < at + 1 || index > at + 3).join("\n");
    }
    case "heading-legacy": {
      const headings = lines.flatMap((line, index) => (/^#{2,3} /.test(line) ? [index] : []));
      const at = pick(headings, next);
      if (at === undefined) {
        return undefined;
      }
      const line = lines[at] as string;
      const comment = /\s<!--\s*id:\s*(\S+)\s*-->\s*$/.exec(line);
      const text = comment === null ? line : line.slice(0, comment.index);
      const id = comment?.[1] ?? new GithubSlugger().slug(text.replace(/^#+\s*/, ""));
      if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id) || lines.some((other, index) => index !== at && (other === `id: ${id}` || other.includes(`<!-- id: ${id} -->`)))) {
        return undefined;
      }
      lines[at] = `${text} {#${id}}`;
      return lines.join("\n");
    }
  }
}
