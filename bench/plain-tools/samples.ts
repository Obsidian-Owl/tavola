// Writes the sample files of FR-001 and FR-004, and the probes of each comment.
// Throw-away harness for SL-06: this branch never merges.
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const here = import.meta.dirname;
const sampleDir = join(here, "samples");

const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAJ0lEQVR42mOQt8ogCTHQV8N/HIDaGkh2EkV+oI0G+vqB2vEwOBIfAEd6NUB0xZbwAAAAAElFTkSuQmCC",
  "base64",
);

function buildAssetEntry(path: string, mediaType: string, bytes: Buffer): string {
  const hash = createHash("sha256").update(bytes).digest("hex");
  const lines = bytes.toString("base64").match(/.{1,64}/g) ?? [];
  return [`asset ${path} ${mediaType} ${bytes.length} sha256:${hash}`, ...lines].join("\n");
}

function buildAssetSection(entries: string[]): string {
  return `<!-- tavola-assets\n${entries.join("\n\n")}\n-->\n`;
}

function buildFrontMatter(title: string, description: string): string {
  return `---\ntavola: "1.0"\ntitle: ${title}\ndescription: ${description}\ndate: 2026-12-26\n---\n`;
}

const headings = `${buildFrontMatter("Heading id comments", "Headings of each level, each with an id comment.")}
# Heading id comments

The sections below each have an explicit id.

## Revenue grew in Q4 <!-- id: probe-h2-revenue -->

Revenue rose in each quarter.

### Costs by region <!-- id: probe-h3-costs -->

Costs fell in two regions.

#### Staff costs <!-- id: probe-h4-staff -->

Staff costs stayed flat.

##### Travel <!-- id: probe-h5-travel -->

Travel costs rose.

###### Notes on method <!-- id: probe-h6-method -->

The figures are unaudited.

- A list item that holds a heading:

  ## Nested heading <!-- id: probe-nested -->

> ## Quoted heading <!-- id: probe-quoted -->
`;

const table = `${buildFrontMatter("Table sample", "A table with mapped tags, under a heading with an id comment.")}
# Table sample

## Revenue by region <!-- id: probe-table-head -->

| Region | Q3 | Q4 |
|---|---|---|
| APAC | 120.0 | 176.0 |
| EMEA<br>and Africa | 101.2 | 112.6 |
| H<sub>2</sub>O and x<sup>2</sup> | 1 | 2 |
| Press <kbd>Ctrl</kbd> | 3 | 4 |
`;

const richBlocks = `${buildFrontMatter("Rich blocks", "A chart, a dataset and a diagram, each under a heading with an id comment.")}
# Rich blocks

## Sales chart <!-- id: probe-chart-head -->

\`\`\`chart
id: sales-chart
type: bar
title: Sales by quarter
description: Sales rose in each quarter.
data: sales
x: quarter
y: sales
\`\`\`

## Sales data <!-- id: probe-data-head -->

\`\`\`dataset
id: sales
title: Sales by quarter
fields:
  quarter: string
  sales: number
csv: |
  quarter,sales
  Q1,10
  Q2,12
\`\`\`

## Approval flow <!-- id: probe-flow-head -->

\`\`\`mermaid
%% id: approval
flowchart LR
  A[Draft] --> B[Review] --> C[Approve]
\`\`\`
`;

const csv = Buffer.from("quarter,sales\nQ1,10\nQ2,12\nQ3,15\nQ4,19\n");
const twoAssets = `${buildFrontMatter("Two assets", "A file with a PNG asset and a CSV asset.")}
# Two assets

## Logo <!-- id: probe-logo-head -->

![A white letter E on a dark blue square](assets/logo.png)

## Source data <!-- id: probe-csv-head -->

The [source data](assets/sales.csv) has four rows.

${buildAssetSection([buildAssetEntry("assets/logo.png", "image/png", png), buildAssetEntry("assets/sales.csv", "text/csv", csv)])}`;

// FR-004: ten headings. The last one has the text of an explicit id of another heading.
const slugs = `${buildFrontMatter("Slug set", "Ten headings that compare GitHub anchors with Tavola slugs.")}
# Slug set

## Revenue <!-- id: revenue -->

## Q4: revenue, costs & margin! <!-- id: q4-margin -->

## Café über Straße 東京 <!-- id: cafe -->

## Some *emphasis* here <!-- id: emphasis -->

## The \`parse\` call <!-- id: parse-call -->

## A [link](https://example.com) inside <!-- id: link-head -->

## Trailing space    <!-- id: trailing -->

## Revenue

## Revenue <!-- id: revenue-two -->

## Parse call
`;

export const sampleFiles: Record<string, string> = {
  "headings.tavola.md": headings,
  "table.tavola.md": table,
  "rich-blocks.tavola.md": richBlocks,
  "two-assets.tavola.md": twoAssets,
};

export function writeSamples(): void {
  mkdirSync(sampleDir, { recursive: true });
  copyFileSync(
    join(here, "../../docs/architecture/examples/quarterly-review.tavola.md"),
    join(sampleDir, "quarterly-review.tavola.md"),
  );
  for (const [name, text] of Object.entries(sampleFiles)) writeFileSync(join(sampleDir, name), text);
  writeFileSync(join(sampleDir, "slugs.tavola.md"), slugs);
}

export interface Probe {
  kind: "id-comment" | "asset-section";
  text: string;
  pattern: RegExp;
}

// FR-002 and research row "Comment probe": the probes of the hidden comments in one file.
export function findProbes(text: string): Probe[] {
  const probes: Probe[] = [];
  for (const match of text.matchAll(/^(?:\s*|> )?#{1,6} .*?(<!-- id: ([a-z0-9-]+) -->)$/gmu)) {
    const id = match[2] ?? "";
    probes.push({ kind: "id-comment", text: match[1] ?? "", pattern: new RegExp(`id: ${id}(?![a-z0-9-])`, "u") });
  }
  const start = text.lastIndexOf("<!-- tavola-assets");
  if (start !== -1) {
    const section = text.slice(start, text.indexOf("-->", start) + 3);
    probes.push({ kind: "asset-section", text: "tavola-assets", pattern: /tavola-assets/u });
    for (const line of section.split("\n")) {
      if (/^[A-Za-z0-9+/=]{64}$/u.test(line)) {
        const probe = line.slice(8, 24);
        probes.push({ kind: "asset-section", text: probe, pattern: new RegExp(probe.replaceAll(/[+/]/gu, "\\$&"), "u") });
      }
      if (line.startsWith("asset ")) {
        probes.push({ kind: "asset-section", text: line.slice(0, 30), pattern: /sha256:[0-9a-f]{16}/u });
      }
    }
  }
  return probes;
}

export function readSample(name: string): string {
  return readFileSync(join(sampleDir, name), "utf8");
}

if (import.meta.main) writeSamples();
