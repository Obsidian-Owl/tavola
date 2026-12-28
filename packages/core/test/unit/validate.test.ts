import { describe, expect, test } from "vitest";
import { type ValidateOptions, validate } from "../../src/index.ts";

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

  test("a value in a JSON body keeps its JSON type and gives no warning", () => {
    const body =
      '{"id": "sales", "title": "Sales", "fields": {"quarter": "string"}, "csv": "quarter\\nQ1\\n"}';
    expect(validateText(`${FRONT_MATTER}\`\`\`dataset\n${body}\n\`\`\`\n`)).toEqual([]);
  });
});

describe("versions and configuration", () => {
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

describe("locations", () => {
  test("CRLF line ends give the same lines and columns", () => {
    const text = `${FRONT_MATTER}## Sales {#sales}\n`.replaceAll("\n", "\r\n");
    expect(validateText(text)).toEqual(["id.heading-legacy warning 14:10"]);
  });

  test("a block in a block quote places its problems at the body start", () => {
    const text = `${FRONT_MATTER}> \`\`\`dataset\n> id: Sales\n> title: Sales\n> fields:\n>   q: string\n> csv: |\n>   q\n>   x\n> \`\`\`\n`;
    expect(validateText(text)).toEqual(["id.invalid error 15:1"]);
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
    expect(validateText(`${theme}Text.\n\n${section}`)).toEqual([]);
    expect(validateText(`${FRONT_MATTER}Text.\n\n${section}`)).toEqual(["asset.unused error 17:1"]);
  });

  test("a heading id and a container id share one namespace", () => {
    const text = `${FRONT_MATTER}## Plan<!-- id: plan -->\n\n:::details[More]{#plan}\nText.\n:::\n`;
    expect(validateText(text)).toEqual(["id.duplicate error 16:19"]);
  });
});
