// Known cases of the subset check (plan §3). The run fails if one gives the wrong answer.
import { checkSubset, type Reason } from "./subset-check.ts";

const A = "  accTitle: T\n  accDescr: D\n";
export const CASES: { name: string; text: string; strict: boolean; fit: boolean; reason?: Reason }[] = [
  { name: "full flowchart", text: `---\nid: approval-flow\n---\nflowchart LR\n${A}  A["Start"] --> B{Ok?}\n  B -->|yes| C([Done])\n  B -.-> D[(Store)]\n  A & B --> E((Hub))\n  E ==> F{{Hex}}\n  F --o G[/In/]\n  G --x H[\\Out\\]\n  H <--> I>Flag]\n  I --- J[[Sub]]\n  J -.- K@{ shape: doc, label: "Doc" }\n  subgraph grp ["Group"]\n    direction TB\n    K\n  end\n`, strict: true, fit: true },
  { name: "full sequence", text: `sequenceDiagram\n${A}  participant A as Alice\n  actor B\n  box Team\n    participant C\n  end\n  autonumber\n  A->>+B: Hi<br/>there\n  B-->>-A: Ok #quot;yes#quot;\n  A-xC: lost\n  A-)C: async\n  A<<->>C: both\n  Note over A,B: note\n  Note left of C: left\n  loop Every day\n    alt x\n      A->B: a\n    else y\n      A-->B: b\n    end\n  end\n  par one\n    A->>B: p\n  and two\n    A->>C: q\n  end\n  create participant D\n  A->>D: new\n  destroy D\n  activate A\n  deactivate A\n`, strict: false, fit: true },
  { name: "no accessibility", text: "flowchart TD\n  A --> B\n", strict: false, fit: true, reason: "no-accessibility" },
  { name: "pie", text: "pie\n  \"a\": 1\n", strict: false, fit: false, reason: "type" },
  { name: "title front matter", text: `---\ntitle: X\n---\nflowchart TD\n${A}  A --> B\n`, strict: false, fit: false, reason: "front-matter" },
  { name: "quoted id", text: `---\nid: "x"\n---\nflowchart TD\n${A}  A --> B\n`, strict: false, fit: false, reason: "front-matter" },
  { name: "directive", text: `%%{init: {"theme":"dark"}}%%\nflowchart TD\n${A}  A --> B\n`, strict: false, fit: false, reason: "directive" },
  { name: "classDef", text: `flowchart TD\n${A}  classDef red fill:#f00\n  A:::red --> B\n`, strict: false, fit: false, reason: "style" },
  { name: "style", text: `flowchart TD\n${A}  A --> B\n  style A fill:#f00\n`, strict: false, fit: false, reason: "style" },
  { name: "click", text: `flowchart TD\n${A}  A --> B\n  click A "https://x"\n`, strict: false, fit: false, reason: "link" },
  { name: "html", text: `flowchart TD\n${A}  A["<b>bold</b>"] --> B\n`, strict: false, fit: false, reason: "markup" },
  { name: "markdown string", text: `flowchart TD\n${A}  A["\`**md**\`"] --> B\n`, strict: false, fit: false, reason: "markup" },
  { name: "semicolon", text: `flowchart TD\n${A}  A --> B;\n`, strict: false, fit: false, reason: "syntax" },
  { name: "inline edge text", text: `flowchart TD\n${A}  A -- text --> B\n`, strict: false, fit: false, reason: "syntax" },
  { name: "box colour", text: `sequenceDiagram\n${A}  box Aqua Team\n    participant A\n  end\n  A->>A: x\n`, strict: false, fit: false, reason: "style" },
  { name: "rect", text: `sequenceDiagram\n${A}  rect rgb(0,0,0)\n    A->>B: x\n  end\n`, strict: false, fit: false, reason: "style" },
  { name: "too many participants", text: `sequenceDiagram\n${A}${Array.from({ length: 21 }, (_, i) => `  P${i}->>P0: m\n`).join("")}`, strict: false, fit: false, reason: "limit" },
];

export function checkCases(): string[] {
  const wrong: string[] = [];
  for (const c of CASES) {
    for (const [reading, want] of [["strict", c.strict], ["fit", c.fit]] as const) {
      const r = checkSubset(c.text, reading);
      if (r.passes !== want) wrong.push(`${c.name} (${reading}): passes=${r.passes} ${r.reasons.join(",")} ${r.details.join(" | ")}`);
    }
    if (c.reason) {
      const r = checkSubset(c.text, "strict");
      if (!r.reasons.includes(c.reason)) wrong.push(`${c.name}: no ${c.reason} in ${r.reasons.join(",")}`);
    }
  }
  return wrong;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const wrong = checkCases();
  console.log(wrong.length ? wrong.join("\n") : `all ${CASES.length} cases right`);
  process.exit(wrong.length ? 1 : 0);
}
