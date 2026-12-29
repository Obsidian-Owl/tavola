import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkUserDocs, loadUserDocsInputs, renderUserDocs } from "../src/user-docs.ts";

type Inputs = Parameters<typeof renderUserDocs>[0];
type Schema = Inputs["schemas"][number];

function schemaOf(
  name: string,
  body: Record<string, unknown>,
  examples: Schema["examples"] = [],
): Schema {
  return { name, path: `docs/spec/schemas/${name}.schema.json`, body, examples };
}

function inputsOf(overrides: Partial<Inputs>): Inputs {
  return { schemas: [], specs: [], categories: [], cases: [], ...overrides };
}

function caseOf(id: string, requirement: string, text: string): Inputs["cases"][number] {
  return {
    id,
    path: `conformance/cases/syn/${id}.json`,
    requirement,
    text,
    blocks: [],
    rules: new Set<string>(),
    isValidator: false,
  };
}

const RULES_FILE = {
  "docs/spec/rules.md":
    "# Rules\n\n### Theme rules\n\n| Rule id | Severity | Stage | Trigger | Fix | Home |\n|---|---|---|---|---|---|\n| `theme.unknown` | warning | Theme | A name is unknown. | — | [x](x.md) |\n",
};

function tempRoot(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "user-docs-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(root, path, ".."), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  return root;
}

describe("renderUserDocs", () => {
  it("gives the type of each form of property", () => {
    const other = schemaOf("other", { $defs: { name: { type: "string", pattern: "^[a-z]+$" } } });
    const block = schemaOf("block", {
      properties: {
        list: { type: "array", items: { $ref: "other.schema.json#/$defs/name" } },
        either: { oneOf: [{ type: "string" }, { type: "number" }, { type: "string" }] },
        pair: { type: ["string", "null"] },
        fixed: { const: 1 },
        when: { format: "date" },
        open: {},
        missing: { $ref: "#/$defs/none" },
      },
    });
    const page =
      renderUserDocs(inputsOf({ schemas: [block, other] })).get("docs/user/schemas/block.md") ?? "";
    assert.match(page, /\| `list` \| array of string \|/);
    assert.match(page, /\| `either` \| string or number \|/);
    assert.match(page, /\| `pair` \| string or null \|/);
    assert.match(page, /\| `fixed` \| const \| no \| `1` \|/);
    assert.match(page, /\| `when` \| string \|/);
    assert.match(page, /\| `open` \| any \|/);
    assert.match(page, /\| `missing` \| any \|/);
    assert.match(page, /^# block$/m, "the schema name is the title when there is no title");
  });

  it("uses the schema examples key when there is no examples folder", () => {
    const theme = schemaOf("theme", { title: "Theme", examples: [{ name: "plain" }] });
    const page =
      renderUserDocs(inputsOf({ schemas: [theme] })).get("docs/user/schemas/theme.md") ?? "";
    assert.match(page, /## Body examples\n\n```json\n\{\n {2}"name": "plain"\n\}\n```/);
  });

  it("links, never shows, an input with any one hidden character", () => {
    const samples = [
      "\u2028",
      "\u2029",
      "\ud800",
      "\r",
      "\ue000",
      "\u{f0000}",
      "\u0378",
      "\u2800",
      "\ufe0f",
    ];
    for (const sample of samples) {
      const spec = {
        path: "docs/spec/grammar.md",
        title: "Grammar",
        requirements: [{ id: "R-SYN-001", text: "One.", heading: "1. Ids" }],
      };
      const cases = [caseOf("syn-a-001", "R-SYN-001", `a${sample}b\n`)];
      const page =
        renderUserDocs(inputsOf({ specs: [spec], cases })).get(
          "docs/user/requirements/grammar.md",
        ) ?? "";
      assert.ok(page.includes("syn-a-001"), page);
      assert.ok(!page.includes("```"), `shows ${JSON.stringify(sample)}`);
    }
  });

  it("fences an input with a fence one longer than its longest run of backticks", () => {
    const spec = {
      path: "docs/spec/grammar.md",
      title: "Grammar",
      requirements: [{ id: "R-SYN-001", text: "One.", heading: "1. Ids" }],
    };
    const cases = [caseOf("syn-a-001", "R-SYN-001", "`````md\nx\n`````\n")];
    const page =
      renderUserDocs(inputsOf({ specs: [spec], cases })).get("docs/user/requirements/grammar.md") ??
      "";
    assert.ok(page.includes("``````markdown\n`````md\nx\n`````\n``````\n"), page);
    assert.ok(!page.includes("```````"), page);
  });

  it("stops on any source text with a hidden character, and names the page and line", () => {
    const spec = {
      path: "docs/spec/grammar.md",
      title: "Grammar",
      requirements: [{ id: "R-SYN-001", text: "A\u202eB.", heading: "1. Ids" }],
    };
    assert.throws(
      () => renderUserDocs(inputsOf({ specs: [spec] })),
      /docs\/user\/requirements\/grammar\.md:\d+: a source text holds a hidden character/,
    );
    const key = schemaOf("theme", { properties: { "a\u202eb": { type: "string" } } });
    assert.throws(
      () => renderUserDocs(inputsOf({ schemas: [key] })),
      /docs\/user\/README\.md:\d+|docs\/user\/schemas\/theme\.md:\d+/,
    );
  });

  it("stops on a schema text with a hidden character, and names the file and property", () => {
    for (const [body, property] of [
      [{ title: "A\u202eB" }, "the title"],
      [{ properties: { name: { description: "A\u200bB." } } }, "the description of name"],
      [{ properties: { kind: { enum: ["a\u3164"] } } }, "the values of kind"],
      [{ examples: [{ name: "a\u{e0100}" }] }, "an example"],
    ] as const) {
      assert.throws(
        () => renderUserDocs(inputsOf({ schemas: [schemaOf("theme", body)] })),
        new RegExp(`docs/spec/schemas/theme\\.schema\\.json: ${property} holds a hidden character`),
      );
    }
  });

  it("shows no case input with hidden characters, or over 1,000 characters", () => {
    const spec = {
      path: "docs/spec/grammar.md",
      title: "Grammar",
      requirements: [
        {
          id: "R-SYN-001",
          text: "See [rules](rules.md#ids), [here](#top) and [web](https://example.com).",
          heading: "1. `Ids`",
        },
        { id: "R-SYN-002", text: "Long.", heading: "1. `Ids`" },
        { id: "R-SYN-003", text: "Mark.", heading: "1. `Ids`" },
        { id: "R-SYN-004", text: "Control.", heading: "1. `Ids`" },
        { id: "R-SYN-005", text: "Ignorable.", heading: "1. `Ids`" },
      ],
    };
    const page =
      renderUserDocs(
        inputsOf({
          specs: [spec],
          cases: [
            caseOf("syn-a-001", "R-SYN-001", "a\u202eb\n"),
            caseOf("syn-b-001", "R-SYN-002", "x".repeat(1001)),
            caseOf("syn-c-001", "R-SYN-003", "a\u061cb\n"),
            caseOf("syn-d-001", "R-SYN-004", "a\u0085b\n"),
            caseOf("syn-e-001", "R-SYN-005", "a\u{e0100}b\u3164\n"),
          ],
        }),
      ).get("docs/user/requirements/grammar.md") ?? "";
    assert.ok(!page.includes("```"), page);
    assert.ok(page.includes("[rules](../../spec/rules.md#ids)"), page);
    assert.ok(page.includes("[here](../../spec/grammar.md#top)"), page);
    assert.ok(page.includes("[web](https://example.com)"), page);
    assert.ok(page.includes("../../spec/grammar.md#1-ids"), page);
  });
});

describe("loadUserDocsInputs", () => {
  it("names a case file that is not a JSON object", () => {
    const root = tempRoot({ ...RULES_FILE, "conformance/cases/syn/bad.json": "[1]" });
    assert.throws(
      () => loadUserDocsInputs(root),
      /conformance\/cases\/syn\/bad\.json: not a JSON object/,
    );
  });

  it("reads requirement rows outside code fences only", () => {
    const root = tempRoot({
      ...RULES_FILE,
      "docs/spec/grammar.md":
        "# Grammar\n\n## 1. Ids\n\n```text\n| R-SYN-009 | Not a row. |\n```\n\n| Id | Rule |\n|---|---|\n| R-SYN-001 | A \\| B. |\n",
    });
    const [spec] = loadUserDocsInputs(root).specs;
    assert.deepEqual(spec?.requirements, [
      { id: "R-SYN-001", text: "A \\| B.", heading: "1. Ids" },
    ]);
  });
});

describe("checkUserDocs", () => {
  it("checks nothing where there are no schemas", () => {
    assert.deepEqual(checkUserDocs(tempRoot({})), []);
  });

  it("reports a source that it cannot read", () => {
    const root = tempRoot({ "docs/spec/schemas/bad.schema.json": "{" });
    assert.deepEqual(checkUserDocs(root), [
      "user docs: docs/spec/schemas/bad.schema.json: not a JSON object",
    ]);
  });

  it("reports a missing page", () => {
    const root = tempRoot({ ...RULES_FILE, "docs/spec/schemas/a.schema.json": "{}" });
    assert.ok(
      checkUserDocs(root).includes("docs/user/schemas/a.md is missing: run mise run docs:user"),
    );
  });

  it("stops on a missing rule registry, or one with no rule rows", () => {
    assert.throws(
      () => loadUserDocsInputs(tempRoot({ "docs/spec/schemas/a.schema.json": "{}" })),
      /docs\/spec\/rules\.md: the rule registry is missing/,
    );
    const empty = tempRoot({ "docs/spec/rules.md": "# Rules\n\n## Rule ids\n" });
    assert.throws(() => loadUserDocsInputs(empty), /docs\/spec\/rules\.md: no rule rows/);
  });
});

function rule(
  id: string,
  trigger: string,
  home: string,
): Inputs["categories"][number]["rules"][number] {
  return {
    id,
    cells: new Map([
      ["Severity", "error"],
      ["Trigger", trigger],
      ["Home", home],
    ]),
  };
}

describe("schema pages", () => {
  it("links rules by word or home, keeps tool notes last, and falls back to the title", () => {
    const theme = schemaOf(
      "theme",
      { title: "Theme file", description: "One file. It names <theme>.json & more." },
      [{ path: "schemas/examples/theme/valid-a.json", text: '{ "name": "a\u202eb" }' }],
    );
    const bare = schemaOf("bare", { description: "" });
    const categories = [
      {
        heading: "Theme rules",
        rules: [
          rule("theme.unknown", "A theme name is unknown.", "[x](x.md)"),
          rule("theme.block", "A body is wrong.", "[c](c.md#9-the-theme-block)"),
          rule("theme.other", "A themed word.", "[x](x.md)"),
        ],
      },
    ];
    const pages = renderUserDocs(inputsOf({ schemas: [theme, bare], categories }));
    const page = pages.get("docs/user/schemas/theme.md") ?? "";
    assert.match(page, /\*\*Purpose:\*\* One file\. /);
    assert.match(page, /## Notes for tools\n\nIt names &lt;theme&gt;\.json &amp; more\.\n$/);
    assert.ok(page.includes("[`theme.unknown`](../rules/theme.unknown.md)"), page);
    assert.ok(page.includes("[`theme.block`](../rules/theme.block.md)"), page);
    assert.ok(!page.includes("theme.other"), page);
    assert.ok(page.includes("[valid-a.json](../../../schemas/examples/theme/valid-a.json)."), page);
    assert.ok(!page.includes("```json"), "shows no example with hidden text");
    const plain = pages.get("docs/user/schemas/bare.md") ?? "";
    assert.match(plain, /\*\*Purpose:\*\* bare\. /);
    assert.ok(plain.includes("Specified, not built: no case yet."), plain);
    const rulePage = pages.get("docs/user/rules/theme.unknown.md") ?? "";
    assert.match(rulePage, /\*\*Purpose:\*\* what `theme\.unknown` reports, and how to fix it\. /);
  });
});
