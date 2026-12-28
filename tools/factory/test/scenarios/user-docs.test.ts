import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { Fixture } from "../fixture.ts";
import { REPO_ROOT } from "./names-fixture.ts";

const CLI = join(REPO_ROOT, "tools/factory/src/cli.ts");

const CHART_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Tavola chart block body, version 1.0",
  description: "Body of a chart block.",
  type: "object",
  required: ["id", "type"],
  properties: {
    id: { $ref: "#/$defs/id" },
    type: { type: "string", enum: ["bar", "line"], default: "bar", description: "The chart type." },
    hints: {
      type: "object",
      description: "Layout hints for <viewer> & print.",
      properties: {
        wide: { type: "boolean", default: false, description: "Use the full width." },
      },
    },
    "x-title": { type: "string", description: "The title of the x axis." },
  },
  $defs: { id: { type: "string", description: "The block id." } },
};

const RULES = `# Diagnostic rule registry

**Status:** current. **Purpose:** the rule ids. **Owner:** validator.

## Rule ids

| Category | Problems | In the conformance set |
|---|---|---|
| [\`syntax\`](#syntax-rules) | Encoding and block names | Yes |
| [\`schema\`](#schema-rules) | Block bodies against their JSON Schema | Yes |

## Registry

### Syntax rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| \`syntax.encoding\` | error | Parse | The file is not valid UTF-8. | Save the file as UTF-8. | [tavola-grammar](tavola-grammar.md#2-file-regions) |

### Schema rules

| Rule id | Severity | Stage | Trigger | Fix | Home |
|---|---|---|---|---|---|
| \`schema.chart-axis\` | error | Schema | A \`chart\` block has no \`x\` field. | — | [components](../architecture/components.md#4-the-chart-block) |
`;

const GRAMMAR = `# Tavola grammar

**Status:** current. **Purpose:** the grammar. **Owner:** format.

## 2. File regions

| Id | Requirement |
|---|---|
| R-SYN-201 | A file that is not valid UTF-8 MUST give \`syntax.encoding\`. |

## 4. Rich blocks

| Id | Requirement |
|---|---|
| R-SYN-401 | A fence named \`chart\` MUST become a rich block. |
| R-SYN-499 | A rule with no case MUST wait in the gap list. |
`;

const CHART_INPUT = '---\ntavola: "1.0"\n---\n\n```chart\nid: a\ntype: bar\n```\n';

function chartCase(): string {
  return JSON.stringify({
    id: "syn-rich-chart-001",
    requirement: "R-SYN-401",
    classes: ["parser"],
    since: "1.0",
    input: { text: CHART_INPUT, fileName: "case.md" },
    expect: {
      treeMatch: "subset",
      tree: {
        type: "root",
        children: [{ type: "richBlock", name: "chart", status: "ok" }],
      },
    },
  });
}

function encodingCase(): string {
  return JSON.stringify({
    id: "syn-encoding-001",
    requirement: "R-SYN-201",
    classes: ["parser"],
    since: "1.0",
    input: { text: "x\n", fileName: "case.md" },
    expect: { diagnostics: [{ rule: "syntax.encoding", severity: "error" }] },
  });
}

/** A fixture repository with every source of the user docs. */
function docsRepo(files: Record<string, string> = {}): Fixture {
  return new Fixture({
    "docs/spec/schemas/chart.schema.json": JSON.stringify(CHART_SCHEMA, null, 2),
    "schemas/examples/chart/valid-bar.json": '{ "id": "a", "type": "bar" }\n',
    "schemas/examples/chart/invalid-type.json": '{ "id": "a", "type": "pie" }\n',
    "docs/spec/rules.md": RULES,
    "docs/spec/tavola-grammar.md": GRAMMAR,
    "conformance/cases/syn/syn-rich-chart-001.json": chartCase(),
    "conformance/cases/syn/syn-encoding-001.json": encodingCase(),
    "conformance/requirement-gaps.json": '["R-SYN-499"]\n',
    "calm/model.json": JSON.stringify({ nodes: [] }),
    "docs/register.md": "Decisions\n",
    ...files,
  });
}

function runFactory(fixture: Fixture, args: string[]): { code: number; output: string } {
  const result = spawnSync(process.execPath, [CLI, ...args], {
    cwd: fixture.root,
    encoding: "utf8",
  });
  return { code: result.status ?? 1, output: `${result.stdout}\n${result.stderr}` };
}

function readPage(fixture: Fixture, path: string): string {
  return readFileSync(join(fixture.root, "docs/user", path), "utf8");
}

/** The table row whose first cell starts with `label`. */
function findRow(page: string, label: string): string {
  const row = page.split("\n").find((line) => line.startsWith(`| ${label} |`));
  assert.ok(row !== undefined, `the page has no row for ${label}:\n${page}`);
  return row;
}

/** The text from the heading line `heading` to the next heading of the same or a higher level. */
function sectionOf(page: string, heading: string): string {
  const lines = page.split("\n");
  const start = lines.indexOf(heading);
  assert.ok(start !== -1, `the page has no heading "${heading}":\n${page}`);
  const level = heading.indexOf(" ");
  const end = lines.findIndex(
    (line, index) => index > start && /^#+ /.test(line) && line.indexOf(" ") <= level,
  );
  return lines.slice(start, end === -1 ? undefined : end).join("\n");
}

/** Each file under `folder`, with its text. */
function readTree(folder: string): Map<string, string> {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  );
  return new Map(
    files.map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return [path, readFileSync(path, "utf8")];
    }),
  );
}

describe("generated user docs", () => {
  it("027/S-001 gives each field of a schema with its parser case, body examples and rules", () => {
    const fixture = docsRepo();
    const run = runFactory(fixture, ["user-docs"]);
    assert.equal(run.code, 0, run.output);
    const page = readPage(fixture, "schemas/chart.md");

    assert.match(page, /^# Tavola chart block body, version 1\.0$/m);
    const id = findRow(page, "`id`");
    assert.match(id, /\| string \| yes \|/);
    assert.match(id, /The block id\./);
    const type = findRow(page, "`type`");
    assert.match(type, /\| yes \|/);
    assert.match(type, /`bar`, `line`, default `bar`/);
    assert.match(type, /The chart type\./);
    const wide = findRow(page, "`hints.wide`");
    assert.match(wide, /\| boolean \| no \|/);
    assert.match(wide, /`false`/);
    assert.match(
      findRow(page, "`hints`"),
      /\| object \| no \| \| Layout hints for &lt;viewer&gt; &amp; print\. \|/,
    );
    assert.match(findRow(page, "`x-title`"), /The title of the x axis\./);

    assert.ok(
      page.includes("../../../conformance/cases/syn/syn-rich-chart-001.json"),
      "links the case",
    );
    assert.ok(page.includes(CHART_INPUT), "shows the case input");
    assert.ok(
      page.includes("Expected parser rules: none."),
      "gives the expected result of the case",
    );
    assert.ok(page.includes("../../../schemas/examples/chart/valid-bar.json"), "links the example");
    assert.ok(page.includes('{ "id": "a", "type": "bar" }'), "shows the valid example");
    assert.ok(!page.includes("pie"), "shows no invalid example");
    assert.ok(
      page.includes("[`schema.chart-axis`](../rules/schema.chart-axis.md)"),
      `links the rule:\n${page}`,
    );
    assert.ok(!page.includes("syntax.encoding"), "links only rules that name the block");
  });

  it("027/S-002 gives each requirement with its home, its first case input or No case yet", () => {
    const fixture = docsRepo();
    const run = runFactory(fixture, ["user-docs"]);
    assert.equal(run.code, 0, run.output);
    const page = readPage(fixture, "requirements/tavola-grammar.md");

    const rich = sectionOf(page, "## 4. Rich blocks");
    const covered = sectionOf(rich, "### R-SYN-401");
    assert.ok(covered.includes("A fence named `chart` MUST become a rich block."), covered);
    assert.ok(covered.includes("../../spec/tavola-grammar.md#4-rich-blocks"), covered);
    assert.ok(covered.includes("../../../conformance/cases/syn/syn-rich-chart-001.json"), covered);
    assert.ok(covered.includes(`\`\`\`\`markdown\n${CHART_INPUT}\`\`\`\`\n`), covered);
    assert.ok(covered.includes("Expected parser rules: none."), covered);

    const encoding = sectionOf(page, "### R-SYN-201");
    assert.ok(encoding.includes("```markdown\nx\n```"), encoding);
    assert.ok(encoding.includes("Expected parser rules: `syntax.encoding`."), encoding);

    const gap = sectionOf(rich, "### R-SYN-499");
    assert.ok(gap.includes("A rule with no case MUST wait in the gap list."), gap);
    assert.ok(gap.includes("Specified, not built: no case yet."), gap);
    assert.ok(!gap.includes("```"), gap);
  });

  it("027/S-003 gives each rule its own page, and the index links every page", () => {
    const fixture = docsRepo();
    const run = runFactory(fixture, ["user-docs"]);
    assert.equal(run.code, 0, run.output);

    const encoding = readPage(fixture, "rules/syntax.encoding.md");
    assert.match(encoding, /^# `syntax\.encoding`$/m);
    assert.match(encoding, /\| error \| Parse \| Save the file as UTF-8\. \|/);
    assert.ok(encoding.includes("The file is not valid UTF-8."), encoding);
    assert.ok(encoding.includes("../../spec/tavola-grammar.md#2-file-regions"), encoding);
    assert.ok(encoding.includes("syn-encoding-001"), encoding);

    const axis = readPage(fixture, "rules/schema.chart-axis.md");
    assert.ok(axis.includes("../../architecture/components.md#4-the-chart-block"), axis);
    assert.ok(!axis.includes("syn-encoding-001"), axis);
    assert.ok(axis.includes("Specified, not built: no case yet."), axis);

    const index = readPage(fixture, "README.md");
    for (const link of [
      "schemas/chart.md",
      "requirements/tavola-grammar.md",
      "rules/syntax.encoding.md",
      "rules/schema.chart-axis.md",
    ]) {
      assert.ok(index.includes(`](${link})`), `the index links ${link}:\n${index}`);
    }
  });

  it("027/S-004 fails the factory check on a stale or extra page until the command runs", () => {
    const fixture = docsRepo();
    assert.equal(runFactory(fixture, ["user-docs"]).code, 0);
    fixture.write({
      "docs/user/schemas/chart.md": `${readPage(fixture, "schemas/chart.md")}\nA hand edit.\n`,
      "docs/user/extra.md": "# Extra\n",
    });

    const stale = runFactory(fixture, ["check"]);
    assert.notEqual(stale.code, 0, stale.output);
    assert.match(stale.output, /docs\/user\/schemas\/chart\.md/);
    assert.match(stale.output, /docs\/user\/extra\.md/);
    assert.match(stale.output, /mise run docs:user/);

    assert.equal(runFactory(fixture, ["user-docs"]).code, 0);
    const fresh = runFactory(fixture, ["check"]);
    assert.ok(!fresh.output.includes("docs/user"), fresh.output);
    assert.ok(!existsSync(join(fixture.root, "docs/user/extra.md")), "removes the extra file");

    const before = readTree(join(fixture.root, "docs/user"));
    assert.equal(runFactory(fixture, ["user-docs"]).code, 0);
    assert.deepEqual(readTree(join(fixture.root, "docs/user")), before);
  });

  it("027/S-005 stops on a description sentence of more than 25 words and writes no page", () => {
    const long =
      "This description of the title of the x axis has one sentence that runs on and on with many words to break the word limit today.";
    assert.equal(long.split(" ").length, 26);
    const schema = structuredClone(CHART_SCHEMA);
    schema.properties["x-title"].description = long;
    const fixture = docsRepo({
      "docs/spec/schemas/chart.schema.json": JSON.stringify(schema, null, 2),
    });

    const run = runFactory(fixture, ["user-docs"]);
    assert.notEqual(run.code, 0, run.output);
    assert.match(run.output, /docs\/spec\/schemas\/chart\.schema\.json/);
    assert.match(run.output, /x-title/);
    assert.ok(!existsSync(join(fixture.root, "docs/user")), "writes no page");
  });
});
