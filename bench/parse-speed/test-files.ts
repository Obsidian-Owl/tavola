// Seeded test files for EXP-06 (FR-003, data model "Test file").
// The same kind, size and seed give the same bytes on each run.
import { createHash } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export type TestFileKind = "prose" | "tables" | "mixed" | "worst-case";

export interface TestFile {
  readonly kind: TestFileKind;
  readonly bytes: number;
  readonly seed: number;
  readonly sha256: string;
  readonly content: Uint8Array;
}

export const KIB = 1024;
export const MIB = 1024 * KIB;
export const KINDS: readonly TestFileKind[] = ["prose", "tables", "mixed", "worst-case"];
export const SIZES: readonly number[] = [20 * KIB, 50 * KIB, 100 * KIB, 256 * KIB, MIB];
export const SEED = 6;

// Limits of pins §10 that the generator stays inside.
const MAX_CHARTS = 100;
const MAX_DATASETS = 50;
const MAX_DIAGRAMS = 50;
const MAX_NESTING = 32;

const WORDS = (
  "report revenue quarter growth table chart data source reader agent document view " +
  "slide region budget theme value series market cost margin north south east west " +
  "the a of and to in is for on with that by this from as at it be are"
).split(" ");

function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

class Writer {
  private readonly random: () => number;
  private charts = 0;
  private datasets = 0;
  private diagrams = 0;

  constructor(seed: number) {
    this.random = createRandom(seed);
  }

  pick(): string {
    return WORDS[Math.floor(this.random() * WORDS.length)];
  }

  sentence(length: number): string {
    const words = Array.from({ length }, () => this.pick());
    words[0] = words[0][0].toUpperCase() + words[0].slice(1);
    return `${words.join(" ")}.`;
  }

  paragraph(): string {
    const parts: string[] = [];
    for (let i = 0; i < 4; i++) {
      let sentence = this.sentence(8 + Math.floor(this.random() * 10));
      if (i === 1) sentence = sentence.replace(/^(\w+)/, "*$1*");
      if (i === 2) sentence = sentence.replace(/ (\w+)\./, " [$1](https://example.com/$1).");
      if (i === 3) sentence = sentence.replace(/ (\w+) /, " `$1` ");
      parts.push(sentence);
    }
    return `${parts.join(" ")}\n\n`;
  }

  heading(level: number): string {
    return `${"#".repeat(level)} ${this.sentence(4).slice(0, -1)}\n\n`;
  }

  list(): string {
    return `${Array.from({ length: 5 }, () => `- ${this.sentence(7)}`).join("\n")}\n\n`;
  }

  table(rows: number): string {
    const header = "| Region | Quarter | Revenue | Cost | Margin | Note |\n|---|---|---|---|---|---|\n";
    const body = Array.from({ length: rows }, (_, i) => {
      const revenue = Math.floor(this.random() * 100000);
      const cost = Math.floor(this.random() * revenue);
      return `| ${this.pick()} | Q${(i % 4) + 1} | ${revenue} | ${cost} | ${revenue - cost} | ${this.pick()} ${this.pick()} |`;
    }).join("\n");
    return `${header}${body}\n\n`;
  }

  chart(): string | undefined {
    if (this.charts >= MAX_CHARTS) return undefined;
    this.charts += 1;
    return (
      "```chart\n" +
      `id: chart-${this.charts}\n` +
      "type: bar\n" +
      `title: ${this.sentence(4).slice(0, -1)}\n` +
      `description: ${this.sentence(10)}\n` +
      `data: dataset-${Math.max(1, this.datasets)}\n` +
      "x: quarter\ny: revenue\n" +
      "options:\n  stacked: false\n  legend: bottom\n  number-format: \"#,##0\"\n" +
      "```\n\n"
    );
  }

  dataset(): string | undefined {
    if (this.datasets >= MAX_DATASETS) return undefined;
    this.datasets += 1;
    const records = Array.from(
      { length: 12 },
      (_, i) => `  - { quarter: Q${(i % 4) + 1}, revenue: ${Math.floor(this.random() * 100000)} }`,
    ).join("\n");
    return `\`\`\`dataset\nid: dataset-${this.datasets}\ntitle: ${this.sentence(3).slice(0, -1)}\nrecords:\n${records}\n\`\`\`\n\n`;
  }

  diagram(): string | undefined {
    if (this.diagrams >= MAX_DIAGRAMS) return undefined;
    this.diagrams += 1;
    const edges = Array.from({ length: 10 }, (_, i) => `  N${i} --> N${i + 1}`).join("\n");
    return `\`\`\`mermaid\n---\nid: diagram-${this.diagrams}\n---\nflowchart LR\n${edges}\n\`\`\`\n\n`;
  }

  nestedList(): string {
    return `${Array.from({ length: MAX_NESTING }, (_, depth) => `${"  ".repeat(depth)}- ${this.sentence(5)}`).join("\n")}\n\n`;
  }

  nestedQuote(): string {
    return `${Array.from({ length: MAX_NESTING }, (_, depth) => `${"> ".repeat(depth + 1)}${this.sentence(5)}`).join("\n")}\n\n`;
  }

  // Unmatched emphasis and link openers: a slow path of the CommonMark inline parser.
  delimiters(): string {
    return `${Array.from({ length: 60 }, () => `*${this.pick()} _${this.pick()} [${this.pick()}`).join(" ")}\n\n`;
  }

  section(kind: TestFileKind, index: number): string {
    switch (kind) {
      case "prose":
        return this.heading(2) + this.paragraph() + this.paragraph() + this.list() + this.paragraph();
      case "tables":
        return this.heading(2) + this.table(40);
      case "mixed":
        return (
          this.heading(2) +
          this.paragraph() +
          this.table(10) +
          (index % 2 === 0 ? (this.dataset() ?? "") : "") +
          (this.chart() ?? "") +
          (index % 3 === 0 ? (this.diagram() ?? "") : "")
        );
      case "worst-case":
        return (
          this.nestedList() +
          this.nestedQuote() +
          this.delimiters() +
          (this.chart() ?? "") +
          (this.dataset() ?? "") +
          (this.diagram() ?? "") +
          this.table(30)
        );
    }
  }
}

function frontMatter(kind: TestFileKind, bytes: number): string {
  return (
    "---\n" +
    "tavola: 1.0\n" +
    `title: Test file ${kind} ${bytes}\n` +
    `description: A generated ${kind} file of ${bytes} bytes for EXP-06.\n` +
    "topics: [speed, parse]\n" +
    "---\n\n" +
    `# Test file ${kind} ${bytes}\n\n`
  );
}

// Builds a file of exactly `bytes` bytes: whole sections, then one padding paragraph.
export function buildTestFile(kind: TestFileKind, bytes: number, seed = SEED): TestFile {
  const writer = new Writer(seed + bytes);
  const parts = [frontMatter(kind, bytes)];
  let length = parts[0].length;
  for (let index = 0; ; index++) {
    const next = writer.section(kind, index);
    if (length + next.length > bytes - 1) break;
    parts.push(next);
    length += next.length;
  }
  // Pad with words, then letters, to one byte under the size; the final newline makes it exact.
  while (length < bytes - 1) {
    const word = `${writer.pick()} `;
    const piece = length + word.length <= bytes - 1 ? word : "x";
    parts.push(piece);
    length += piece.length;
  }
  parts.push("\n");
  const content = new TextEncoder().encode(parts.join(""));
  const sha256 = createHash("sha256").update(content).digest("hex");
  return { kind, bytes: content.length, seed, sha256, content };
}

export function writeTestFiles(folder: string, files: readonly TestFile[]): void {
  mkdirSync(folder, { recursive: true });
  for (const file of files) {
    writeFileSync(join(folder, `${file.kind}-${file.bytes}.md`), file.content);
  }
}
