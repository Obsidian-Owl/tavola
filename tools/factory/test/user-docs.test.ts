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
  return { name, path: `docs/spec/schemas/${name}.schema.json`, text: "", body, examples };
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
  };
}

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
      renderUserDocs(inputsOf({ schemas: [block, other] })).get("docs/user/blocks/block.md") ?? "";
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
      renderUserDocs(inputsOf({ schemas: [theme] })).get("docs/user/blocks/theme.md") ?? "";
    assert.match(page, /## Body examples\n\n```json\n\{\n {2}"name": "plain"\n\}\n```/);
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
      ],
    };
    const page =
      renderUserDocs(
        inputsOf({
          specs: [spec],
          cases: [
            caseOf("syn-a-001", "R-SYN-001", "a\u202eb\n"),
            caseOf("syn-b-001", "R-SYN-002", "x".repeat(1001)),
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
    const root = tempRoot({ "conformance/cases/syn/bad.json": "[1]" });
    assert.throws(
      () => loadUserDocsInputs(root),
      /conformance\/cases\/syn\/bad\.json: not a JSON object/,
    );
  });

  it("reads requirement rows outside code fences only", () => {
    const root = tempRoot({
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
    const root = tempRoot({ "docs/spec/schemas/a.schema.json": "{}" });
    assert.ok(
      checkUserDocs(root).includes("docs/user/blocks/a.md is missing: run mise run docs:user"),
    );
  });
});
