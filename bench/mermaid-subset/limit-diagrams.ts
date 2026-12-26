// Two generated diagrams at the mermaid block limits of pins §10 (FR-011).
export function makeLimitFlowchart(): string {
  const out = ["flowchart TB", "  accTitle: Limit flowchart", "  accDescr: 150 nodes, 300 edges and 30 groups nested 3 deep"];
  let n = 0;
  const nodes = (count: number, pad: string) => { for (let i = 0; i < count; i++, n++) out.push(`${pad}N${n}["Step ${n} of the generated limit diagram"]`); };
  for (let a = 0; a < 10; a++) {
    out.push(`  subgraph G${a} ["Group ${a}"]`);
    nodes(5, "    ");
    out.push(`    subgraph G${a}b ["Group ${a}b"]`);
    nodes(5, "      ");
    out.push(`      subgraph G${a}c ["Group ${a}c"]`);
    nodes(5, "        ");
    out.push("      end", "    end", "  end");
  }
  let edges = 0;
  for (let i = 0; i + 1 < n; i++, edges++) out.push(`  N${i} --> N${i + 1}`);
  for (let i = 0; edges < 300; i++, edges++) out.push(`  N${i % n} -.-> N${(i * 7 + 31) % n}`);
  return `${out.join("\n")}\n`;
}

export function makeLimitSequence(): string {
  const out = ["sequenceDiagram", "  accTitle: Limit sequence", "  accDescr: 20 participants and 300 messages"];
  for (let i = 0; i < 20; i++) out.push(`  participant P${i} as Participant ${i}`);
  for (let m = 0; m < 300; m++) out.push(`  P${m % 20}->>P${(m * 3 + 1) % 20}: Message ${m} of the generated limit diagram`);
  return `${out.join("\n")}\n`;
}
