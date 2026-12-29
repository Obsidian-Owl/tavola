import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { findSettingFault, type ValidateOptions, validate } from "../../src/index.ts";

const FRONT_MATTER =
  '---\ntavola: "1.0"\ntitle: Note\ndescription: A short note for the case.\ndate: 2026-12-29\n' +
  "topics:\n  - cases\naudience:\n  - testers\n---\n\n# Note\n\n";
const DATASET =
  "```dataset\nid: sales\ntitle: Sales\nfields:\n  quarter: string\ncsv: |\n  quarter\n  Q1\n```\n";

/** The rule, line and column of each diagnostic of a text. */
function validateText(text: string, options: ValidateOptions = {}): string[] {
  const bytes = new TextEncoder().encode(text);
  const { diagnostics } = validate(bytes, { fileName: "case.tavola.md", ...options });
  return diagnostics.map(
    ({ rule, severity, location }) =>
      `${rule} ${severity} ${location.startLine}:${location.startColumn}`,
  );
}

describe("syntax.yaml-implicit-type", () => {
  test.each(["yes", "Off", "01234", "12:30", "0x1F", "0o17", "0b101", ".inf", "~", "+61", "1.10"])(
    "the hazard form %s in a string field gives the warning",
    (form) => {
      const text = FRONT_MATTER + DATASET.replace("title: Sales", `title: ${form}`);
      expect(validateText(text)).toEqual(["syntax.yaml-implicit-type warning 16:8"]);
    },
  );

  test.each(["1.5", "2026", "Sales 2026", "'yes'"])("the form %s gives no warning", (form) => {
    const text = FRONT_MATTER + DATASET.replace("title: Sales", `title: ${form}`);
    expect(validateText(text)).toEqual([]);
  });

  test("a hazard form over the length limit also gives schema.value", () => {
    const text = FRONT_MATTER + DATASET.replace("title: Sales", `title: 0x${"1".repeat(120)}`);
    expect(validateText(text)).toEqual([
      "schema.value error 16:8",
      "syntax.yaml-implicit-type warning 16:8",
    ]);
  });

  test("a hazard form of a block id over 64 characters also gives id.invalid", () => {
    const text = FRONT_MATTER + DATASET.replace("id: sales", `id: 0x${"1".repeat(80)}`);
    expect(validateText(text)).toEqual([
      "id.invalid error 15:5",
      "syntax.yaml-implicit-type warning 15:5",
    ]);
  });

  test("a hazard form that breaks an enum also gives schema.enum", () => {
    const text = FRONT_MATTER + DATASET.replace("title: Sales", "title: Sales\ndisplay: on");
    expect(validateText(text)).toEqual([
      "schema.enum error 17:10",
      "syntax.yaml-implicit-type warning 17:10",
    ]);
  });

  test("a value in a JSON body keeps its JSON type and gives no warning", () => {
    const body =
      '{"id": "sales", "title": "Sales", "fields": {"quarter": "string"}, "csv": "quarter\\nQ1\\n"}';
    expect(validateText(`${FRONT_MATTER}\`\`\`dataset\n${body}\n\`\`\`\n`)).toEqual([]);
  });
});

/** One csv source of a front matter `sources` list. */
const source = (index: number, extra = ""): string =>
  `  s${index}:\n    format: csv\n    url: https://data.example/s${index}.csv\n` +
  `    purpose: Sales by each quarter.\n${extra}    blocks:\n      - d${index}\n`;
/** The front matter with these `sources` entries. */
const withSources = (body: string): string =>
  FRONT_MATTER.replace("---\n\n# Note", `sources:\n${body}---\n\n# Note`);

describe("values over a pins limit", () => {
  test("an asset over the count limit gives one limit.exceeded, from parse", () => {
    const path = new URL(
      "../../../../conformance/cases/pkg/pkg-asset-limit-001.json",
      import.meta.url,
    );
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    const text: unknown = Reflect.get(Reflect.get(Object(parsed), "input") ?? {}, "text");
    if (typeof text !== "string") throw new TypeError("the case has no input text");
    const rules = validateText(text).filter((line) => line.startsWith("limit.exceeded"));
    expect(rules).toEqual(["limit.exceeded error 206:1"]);
  });

  test("each mapped limit gives limit.exceeded, not a schema rule", () => {
    const many = Array.from({ length: 11 }, (_value, index) => source(index)).join("");
    expect(validateText(withSources(many))).toEqual(["limit.exceeded error 11:3"]);
    const bytes = source(0, "    max-bytes: 5242881\n");
    expect(validateText(withSources(bytes))).toEqual(["limit.exceeded error 15:16"]);
    const minutes = source(0, "    cache-minutes: 10081\n");
    expect(validateText(withSources(minutes))).toEqual(["limit.exceeded error 15:20"]);
    const fields = Array.from({ length: 65 }, (_value, index) => `  f${index}: string\n`).join("");
    const dataset = DATASET.replace("  quarter: string\n", fields).replace(
      "quarter\n  Q1",
      "f0\n  x",
    );
    expect(validateText(FRONT_MATTER + dataset)).toEqual(["limit.exceeded error 18:3"]);
  });
});

describe("versions and configuration", () => {
  test("a setting never lowers or turns off a conformance rule, and an inherited key is no setting", () => {
    const text = FRONT_MATTER + DATASET.replace("id: sales\n", "");
    expect(validateText(text, { rules: { "id.missing": "off" } })).toEqual([
      "id.missing error 14:1",
    ]);
    expect(validateText(text, { rules: { "id.missing": "note" } })).toEqual([
      "id.missing error 14:1",
    ]);
    const inherited: Record<string, "off"> = Object.create({ "id.missing": "off" });
    expect(validateText(text, { rules: inherited })).toEqual(["id.missing error 14:1"]);
  });

  test("a fault while the diagnostics are placed names the Report stage", () => {
    const rules = {};
    Object.defineProperty(rules, "id.missing", {
      enumerable: true,
      get: () => {
        throw new Error("boom");
      },
    });
    const text = FRONT_MATTER + DATASET.replace("id: sales\n", "");
    expect(() => validateText(text, { rules })).toThrow("the Report stage failed: boom");
  });

  test("a setting fault names an unknown id, a wrong value and a lowered conformance rule", () => {
    expect(findSettingFault("id.nope", "off")).toBe("id.nope is not a rule id");
    expect(findSettingFault("id.missing", "loud")).toContain("is not set to");
    expect(findSettingFault("id.missing", "warning")).toContain("cannot be lowered");
    expect(findSettingFault("id.missing", "error")).toBeUndefined();
    expect(findSettingFault("syntax.mode-undeclared", "off")).toBeUndefined();
  });

  test("a newer major version gives only the parse diagnostics", () => {
    const text = `${FRONT_MATTER.replace('"1.0"', '"2.0"')}<div>x</div>\n`;
    expect(validateText(text)).toEqual(["meta.version-unsupported error 2:1"]);
  });

  test("a newer minor version lowers an unknown property to a note", () => {
    const text =
      FRONT_MATTER.replace('"1.0"', '"1.4"') +
      DATASET.replace("title: Sales", "title: Sales\ntone: x");
    expect(validateText(text)).toEqual(["schema.unknown-property note 17:1"]);
  });

  test("the rules option raises one rule and turns another off", () => {
    const text = `${FRONT_MATTER}Sum\n===\n\n    code\n`;
    const rules = { "syntax.setext-heading": "error", "syntax.indented-code": "off" } as const;
    expect(validateText(text, { rules })).toEqual(["syntax.setext-heading error 14:1"]);
  });

  test("a base gives id.removed for each explicit id that is gone, and none for a slug", () => {
    const base = new TextEncoder().encode(
      `${FRONT_MATTER}## Alpha<!-- id: alpha -->\n\n## Plain\n\n${DATASET}`,
    );
    expect(validateText(`${FRONT_MATTER}Text.\n`, { base })).toEqual([
      "id.removed warning 1:1",
      "id.removed warning 1:1",
    ]);
  });
});

describe("recovered front matter and parse errors", () => {
  test("a theme asset counts as linked when the version line repeats", () => {
    const front = FRONT_MATTER.replace("title: Note", 'tavola: "1.0"\ntitle: Note\ntheme: x-brand');
    const assets =
      "\n<!-- tavola-assets\nasset assets/x-brand.resolver.json application/json 2 " +
      "sha256:44136fa355b3678a1146ad16f7e8649e94fb4fc21fe77e8310c060f61caaff8a\ne30=\n-->\n";
    const rules = validateText(`${front}Text.\n${assets}`).map((line) => line.split(" ")[0]);
    expect(rules).toContain("meta.version-line");
    expect(rules).not.toContain("asset.unused");
  });

  test("a YAML parse error keeps the pointer of its key", () => {
    const text = FRONT_MATTER + DATASET.replace("title: Sales", 'title: "unclosed');
    const { diagnostics } = validate(new TextEncoder().encode(text));
    expect(diagnostics.map(({ rule, location }) => [rule, location.pointer])).toEqual([
      ["schema.body-parse", "/title"],
    ]);
  });
});

describe("diagnostic text", () => {
  test("a message that quotes a long value stays within the 300 code points of the schema", () => {
    const text =
      FRONT_MATTER + DATASET.replace("title: Sales", `title: Sales\ndisplay: ${"x".repeat(300)}`);
    const { diagnostics } = validate(new TextEncoder().encode(text));
    expect(diagnostics.map(({ rule }) => rule)).toEqual(["schema.enum"]);
    const message = Array.from(diagnostics[0]?.message ?? "");
    expect(message).toHaveLength(300);
    expect(message.at(-1)).toBe("…");
  });
});

describe("locations", () => {
  test("a header in a CRLF file keeps the place of each key", () => {
    const header = "```mermaid\n---\nid: flow\ntitle: [bad]\n---\nflowchart LR\n  A --> B\n```\n";
    const text = (FRONT_MATTER + header).replaceAll("\n", "\r\n");
    expect(validateText(text)).toEqual(["schema.value error 17:8"]);
  });

  test("CRLF line ends give the same lines and columns", () => {
    const text = `${FRONT_MATTER}## Sales {#sales}\n`.replaceAll("\n", "\r\n");
    expect(validateText(text)).toEqual(["id.heading-legacy warning 14:10"]);
  });

  test("a block in a block quote places its problems at the value", () => {
    const text = `${FRONT_MATTER}> \`\`\`dataset\n> id: Sales\n> title: Sales\n> fields:\n>   q: string\n> csv: |\n>   q\n>   x\n> \`\`\`\n`;
    expect(validateText(text)).toEqual(["id.invalid error 15:7"]);
  });

  test("a file that is not UTF-8 gets no Schema or References stage", () => {
    const bytes = new Uint8Array([
      ...new TextEncoder().encode(`${FRONT_MATTER}![a](assets/a.png)\n`),
      0xff,
    ]);
    const { diagnostics } = validate(bytes, { fileName: "case.tavola.md" });
    expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual(["syntax.encoding"]);
  });
});

describe("rules of this slice", () => {
  test("a mermaid block with no header has no id", () => {
    const text = `${FRONT_MATTER}\`\`\`mermaid\nflowchart LR\n  a --> b\n\`\`\`\n`;
    expect(validateText(text)).toEqual(["id.missing error 14:1"]);
  });

  test("a mermaid header with no closing line is no header, so the block has no id", () => {
    const text = `${FRONT_MATTER}\`\`\`mermaid\n---\nid: flow\nflowchart LR\n\`\`\`\n`;
    expect(validateText(text)).toEqual(["id.missing error 14:1"]);
  });

  test("a bad front matter id gives schema.value, and an absolute URI gives none", () => {
    const bad = FRONT_MATTER.replace("date: 2026-12-29\n", "date: 2026-12-29\nid: Bad_ID\n");
    expect(validateText(`${bad}Text.\n`)).toEqual(["schema.value error 6:5"]);
    const uri = FRONT_MATTER.replace(
      "date: 2026-12-29\n",
      "date: 2026-12-29\nid: https://example.com/note\n",
    );
    expect(validateText(`${uri}Text.\n`)).toEqual([]);
  });

  test("a reference image links its asset through the definition", () => {
    const section =
      "<!-- tavola-assets\nasset assets/x-brand.resolver.json application/json 20 " +
      "sha256:1094a194b36def7e124d0f34e34049d33c9870eba09e19230dd5007af9d1b717\n" +
      "eyJuYW1lIjogIngtYnJhbmQifQo=\n-->\n";
    const body = "[Brand][brand]\n\n[brand]: assets/x-brand.resolver.json\n\n";
    expect(validateText(`${FRONT_MATTER}${body}${section}`)).toEqual([]);
    const missing = "![Logo][logo]\n\n[logo]: assets/logo.png\n";
    expect(validateText(`${FRONT_MATTER}${missing}`)).toEqual(["asset.missing error 14:1"]);
  });

  test("a toc over the file limit is an invalid layout block, not a limit", () => {
    const text = `${FRONT_MATTER}${":::toc\n:::\n\n".repeat(5)}`;
    expect(validateText(text)).toEqual(["syntax.layout-invalid warning 26:1"]);
  });

  test("a kpi with more tiles than pins allows gives limit.exceeded, not schema.value", () => {
    const tiles = Array.from(
      { length: 9 },
      (_unused, index) => `  - label: T\n    value: "${index}"\n`,
    );
    const text = `${FRONT_MATTER}\`\`\`kpi\nid: totals\ntiles:\n${tiles.join("")}\`\`\`\n`;
    expect(validateText(text)).toEqual(["limit.exceeded error 17:3"]);
  });

  test("a quoted tavola key is no version line, so it gives meta.field-required", () => {
    const text = FRONT_MATTER.replace('tavola: "1.0"', '"tavola": "1.0"');
    expect(validateText(text)).toContain("meta.field-required error 1:1");
  });

  test("TOML front matter in a Tavola file gives meta.field-required for each field", () => {
    const text = '+++\ntitle = "Note"\n+++\n\n# Note\n';
    const rules = validateText(text).filter((line) => line.startsWith("meta.field-required"));
    expect(rules).toHaveLength(4);
  });

  test("a second tavola line still lets the other front matter rules run", () => {
    const text = FRONT_MATTER.replace("title: Note\n", 'tavola: "1.0"\n');
    expect(validateText(text)).toEqual([
      "meta.field-required error 1:1",
      "meta.version-line warning 3:1",
    ]);
  });

  test("the YAML 1.1 words give the hazard warning in their three cases only", () => {
    const words = ["true", "True", "TRUE", "Yes", "off", "NULL", ".Inf"];
    for (const word of words) {
      const text = FRONT_MATTER.replace("title: Note", `title: ${word}`);
      expect(validateText(text), word).toEqual(["syntax.yaml-implicit-type warning 3:8"]);
    }
    for (const word of ["yEs", "tRUE", "nuLL", ".iNF"]) {
      expect(validateText(FRONT_MATTER.replace("title: Note", `title: ${word}`)), word).toEqual([]);
    }
  });

  test("a hazard form at the body byte limit takes linear time", () => {
    const title = `${"1:".repeat(250_000)}x`;
    const text = `${FRONT_MATTER}\`\`\`dataset\nid: sales\ntitle: ${title}\nfields:\n  q: string\ncsv: |\n  q\n  Q1\n\`\`\`\n`;
    const start = performance.now();
    validateText(text);
    expect(performance.now() - start).toBeLessThan(2000);
  });

  test("a declared extension block gets the common id rules without its module", () => {
    const pin = `"2.1.0 sha256:${"a".repeat(64)}"`;
    const head = FRONT_MATTER.replace(
      "date: 2026-12-29\n",
      `date: 2026-12-29\nextensions:\n  acme.chart: ${pin}\n`,
    );
    const block = (body: string): string => `${head}\`\`\`acme.chart\n${body}\`\`\`\n`;
    expect(validateText(block("title: Sales\n"))).toEqual(["id.missing error 16:1"]);
    expect(validateText(block("id: Bad_ID\n"))).toEqual(["id.invalid error 17:5"]);
    expect(validateText(block("---\nid: flow\n---\nA -> B\n"))).toEqual([]);
    expect(validateText(block("A -> B\n"))).toEqual(["id.missing error 16:1"]);
  });

  test("an HTML comment that only starts like the asset section skips no asset rule", () => {
    const text = `${FRONT_MATTER}<!-- tavola-assets-not-a-section --> <div>text</div>\n\n![Logo](assets/logo.png)\n`;
    expect(validateText(text)).toContain("asset.missing error 16:1");
    expect(validateText(text)).toContain("syntax.raw-html warning 14:1");
  });

  test("a mermaid header with an id gives no id.missing", () => {
    const text = `${FRONT_MATTER}\`\`\`mermaid\n---\nid: flow\n---\nflowchart LR\n  a --> b\n\`\`\`\n`;
    expect(validateText(text)).toEqual([]);
  });

  test("an unknown key under deck gives meta.unknown-key, and an x- key gives none", () => {
    const text = FRONT_MATTER.replace(
      "date: 2026-12-29\n",
      "date: 2026-12-29\ndeck:\n  pace: 2\n  x-pace: 2\n",
    );
    expect(validateText(text)).toEqual(["meta.unknown-key warning 7:3"]);
  });

  test("a currency format with no currency gives schema.required", () => {
    const text =
      FRONT_MATTER +
      DATASET.replace(
        "  quarter: string",
        "  quarter:\n    type: number\n    number-format:\n      style: currency",
      );
    expect(validateText(text)).toEqual(["schema.required error 21:7"]);
  });

  test("a grid in a plain file is a reserved container", () => {
    const { diagnostics } = validate(new TextEncoder().encode(":::grid\n## A\n:::\n"), {
      fileName: "case.md",
    });
    expect(diagnostics.map((diagnostic) => diagnostic.rule)).toEqual([
      "meta.front-matter-missing",
      "syntax.container-reserved",
    ]);
  });

  test("the theme asset of an x- theme counts as linked", () => {
    const section =
      "<!-- tavola-assets\nasset assets/x-brand.resolver.json application/json 20 " +
      "sha256:1094a194b36def7e124d0f34e34049d33c9870eba09e19230dd5007af9d1b717\n" +
      "eyJuYW1lIjogIngtYnJhbmQifQo=\n-->\n";
    const theme = FRONT_MATTER.replace("date: 2026-12-29\n", "date: 2026-12-29\ntheme: x-brand\n");
    // The asset is no full theme, so the theme rules report it, but it is not unused.
    expect(validateText(`${theme}Text.\n\n${section}`)).toEqual(["theme.value error 18:1"]);
    expect(validateText(`${FRONT_MATTER}Text.\n\n${section}`)).toEqual(["asset.unused error 17:1"]);
  });

  test("a heading id and a container id share one namespace", () => {
    const text = `${FRONT_MATTER}## Plan<!-- id: plan -->\n\n:::details[More]{#plan}\nText.\n:::\n`;
    expect(validateText(text)).toEqual(["id.duplicate error 16:19"]);
  });
});
