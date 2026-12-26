// FR-006 and FR-007: 200 seeded canonical cases and 20 non-canonical inputs, with their Tavola values.
// Field types follow docs/spec/schemas/: front-matter, chart and dataset.
// Throw-away harness for SL-06: this branch never merges.
import { renderCanonicalYaml, type Shape } from "./canonical-writer.ts";

export type TavolaValue = string | number | boolean | null | TavolaValue[] | { [key: string]: TavolaValue };

export interface YamlCase {
  id: string;
  block: "front-matter" | "chart" | "dataset";
  canonical: boolean;
  yaml: string;
  expected: TavolaValue;
}

// The hazard table of tavola-grammar §8, then dates, numbers in text, non-ASCII and YAML syntax.
export const hazardStrings = [
  "yes", "No", "ON", "off", "y", "n", "01234", "12:30", "0x1F", "0o17", "0b101", ".inf", ".nan",
  "null", "Null", "NULL", "~", "+61", "1.10",
];
const otherStrings = [
  "2026-12-11", "2026-12-11T09:30:00+10:00", "2026-12-11 09:30:00", "Café über Straße", "東京の売上",
  "Revenue: Q4", "Note # not a comment", "- leading dash", " leading space", "trailing space ", "true", "false",
  "12", "-3.5", "1e3", "@handle", "%percent", "it's", 'say "hi"', "a\tb", "Plain words",
];

function buildRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const frontMatterShape: Shape = {
  kind: "map",
  fields: [
    ["tavola", { kind: "string" }],
    ["id", { kind: "string" }],
    ["title", { kind: "string" }],
    ["description", { kind: "string" }],
    ["topics", { kind: "list", item: { kind: "string" } }],
    ["audience", { kind: "list", item: { kind: "string" } }],
    ["authors", { kind: "list", item: { kind: "map", fields: [["name", { kind: "string" }], ["kind", { kind: "string" }]] } }],
    ["date", { kind: "string" }],
    ["updated", { kind: "string" }],
    ["lang", { kind: "string" }],
    ["theme", { kind: "string" }],
    ["deck", { kind: "map", fields: [["slide-level", { kind: "number" }]] }],
  ],
};
const chartShape: Shape = {
  kind: "map",
  fields: [
    ["id", { kind: "string" }],
    ["type", { kind: "string" }],
    ["title", { kind: "string" }],
    ["description", { kind: "string" }],
    ["data", { kind: "string" }],
    ["x", { kind: "string" }],
    ["y", { kind: "list", item: { kind: "string" } }],
    ["series", { kind: "string" }],
    ["horizontal", { kind: "boolean" }],
    ["x-title", { kind: "string" }],
    ["y-title", { kind: "string" }],
    ["labels", { kind: "boolean" }],
    ["zero", { kind: "boolean" }],
  ],
};
const datasetShape: Shape = {
  kind: "map",
  fields: [
    ["id", { kind: "string" }],
    ["title", { kind: "string" }],
    ["description", { kind: "string" }],
    ["display", { kind: "string" }],
    ["fields", { kind: "map", fields: [["quarter", { kind: "string" }], ["region", { kind: "string" }], ["sales", { kind: "string" }]] }],
    ["csv", { kind: "string" }],
  ],
};
export const shapes = { "front-matter": frontMatterShape, chart: chartShape, dataset: datasetShape } as const;

export function buildCases(seed = 20261226): YamlCase[] {
  const random = buildRandom(seed);
  const pick = <T>(items: readonly T[]): T => items[Math.floor(random() * items.length)] as T;
  const text = (): string => (random() < 0.6 ? pick(hazardStrings) : pick(otherStrings));
  const cases: YamlCase[] = [];
  for (let index = 0; index < 200; index += 1) {
    const block = index < 100 ? "front-matter" : index < 150 ? "chart" : "dataset";
    let expected: { [key: string]: TavolaValue };
    if (block === "front-matter") {
      expected = {
        tavola: pick(["1.0", "1.10", "1.2"]),
        id: `urn:uuid:${index.toString(16).padStart(8, "0")}-9d41-4a7e-b5c3-0e2f7a91d6c4`,
        title: text(),
        description: text(),
        topics: [text(), text()],
        audience: [text()],
        authors: [{ name: text(), kind: pick(["person", "agent"]) }],
        date: pick(["2026-12-11", "2026-01-05", "2026-12-11T09:30:00+10:00"]),
        updated: text(),
        lang: pick(["en-AU", "no", "ja", "de-CH"]),
        theme: pick(["tavola", "off", "null"]),
        deck: { "slide-level": pick([1, 2, 3]) },
      };
    } else if (block === "chart") {
      expected = {
        id: `chart-${index}`,
        type: pick(["bar", "line", "pie"]),
        title: text(),
        description: text(),
        data: `sales-${index}`,
        x: text(),
        y: [text(), text()],
        series: text(),
        horizontal: random() < 0.5,
        "x-title": text(),
        "y-title": text(),
        labels: random() < 0.5,
        zero: random() < 0.5,
      };
    } else {
      expected = {
        id: `dataset-${index}`,
        title: text(),
        description: text(),
        display: pick(["table", "none"]),
        fields: { quarter: "string", region: "string", sales: "number" },
        csv: `quarter,region,sales\n${text().replaceAll(",", " ")},${pick(["APAC", "NO", "EMEA"])},${index}\n`,
      };
    }
    cases.push({ id: `case-${String(index + 1).padStart(3, "0")}`, block, canonical: true, yaml: renderCanonicalYaml(expected, shapes[block]), expected });
  }
  return cases;
}

// Twenty inputs in other forms: flow collections, other quotes, other key orders and indents.
export function buildNonCanonicalInputs(): { block: YamlCase["block"]; yaml: string }[] {
  const inputs: { block: YamlCase["block"]; yaml: string }[] = [];
  for (let index = 0; index < 20; index += 1) {
    const number = index + 1;
    const forms = [
      `title: 'Revenue ${number}'\ndescription: "Q${number}"\ntavola: '1.10'\ndate: "2026-12-11"\n`,
      `topics: [revenue, 'yes', "No"]\ntitle: Flow list ${number}\n`,
      `authors:\n- {name: Mia ${number}, kind: person}\ntitle: Flow map\n`,
      `title:    Extra   spaces ${number}\ndescription:   ok\n`,
      `csv: "quarter,sales\\nQ1,${number}\\n"\ntitle: Quoted block\nid: dataset-${number}\n`,
    ];
    inputs.push({ block: index % forms.length === 4 ? "dataset" : "front-matter", yaml: forms[index % forms.length] ?? "" });
  }
  return inputs;
}
