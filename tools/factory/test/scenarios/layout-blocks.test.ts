import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { assertCasesPass, CORE_ENTRY } from "./parser-cases.ts";

/** The parts of the tree that these tests read (plan §3 of feature 026). */
interface TreeNode {
  type: string;
  name?: string;
  children?: TreeNode[];
  [field: string]: unknown;
}

type Parse = (bytes: Uint8Array, options: { fileName: string }) => { tree: TreeNode };

/** The time budget of one core parse in pins §9. */
const PARSE_BUDGET_MS = 2000;

async function loadParse(): Promise<Parse> {
  const core: { parse?: Parse } = await import(CORE_ENTRY);
  assert.ok(core.parse !== undefined, "@tavola/core exports parse");
  return core.parse;
}

function parseText(parse: Parse, text: string, fileName = "case.tavola.md"): TreeNode {
  return parse(new TextEncoder().encode(text), { fileName }).tree;
}

/** The nodes of a tree of one type, in document order. */
function findNodes(tree: TreeNode, type: string): TreeNode[] {
  const found: TreeNode[] = [];
  const stack = [tree];
  while (stack.length > 0) {
    const node = stack.pop();
    if (node === undefined) break;
    if (node.type === type) found.push(node);
    stack.push(...(node.children ?? []).toReversed());
  }
  return found;
}

/** The tree of a text, and the time that `parse` took. */
function timeParse(parse: Parse, text: string): { tree: TreeNode; millis: number } {
  const bytes = new TextEncoder().encode(text);
  const started = performance.now();
  const { tree } = parse(bytes, { fileName: "case.tavola.md" });
  return { tree, millis: performance.now() - started };
}

describe("layout block rules", () => {
  it("026/S-001 grids with cards, a lead, cells and columns are valid layout containers", () => {
    assertCasesPass(["lay-grid-"], "lay");
  });

  it("026/S-002 details sections have status ok with a label, and invalid without one", () => {
    assertCasesPass(["lay-details-"], "lay");
  });

  it("026/S-003 an empty toc is valid, and a toc with content keeps it as children", () => {
    assertCasesPass(["lay-toc-"], "lay");
  });

  it("026/S-004 kpi fences are mapping rich blocks with string tile values", () => {
    assertCasesPass(["lay-kpi-001", "lay-kpi-002", "lay-kpi-003"], "lay");
  });

  it("026/S-005 an alert with an all-bold first line gets a title, and no other alert does", async () => {
    assertCasesPass(["lay-alert-"], "lay");
    const parse = await loadParse();
    const untitled = [
      "> [!NOTE]\n> **Scope** for Q1.\n",
      "> [!NOTE]\n> **Scope** **again**\n",
      "> [!CAUTION]\n> - **Not a title**\n",
      "> [!NOTE]\n> **Two\n> lines**\n",
      "> [!NOTE]\n> **Hard\\\n> break**\n> Body.\n",
      "> [!NOTE]\n> *Only emphasis*\n",
    ];
    for (const text of untitled) {
      const [alert] = findNodes(parseText(parse, text), "alert");
      assert.ok(alert !== undefined, `an alert for:\n${text}`);
      assert.equal(Object.hasOwn(alert, "title"), false, `no title for:\n${text}`);
    }
    const linked = parseText(parse, "> [!NOTE]\n> **See [the plan](https://example.com/plan)**\n");
    const linkTitle = findNodes(linked, "alert")[0]?.title;
    assert.ok(Array.isArray(linkTitle), "a bold line with a link is a title");
    const [link] = findNodes({ type: "root", children: linkTitle }, "link");
    assert.equal(link?.url, "https://example.com/plan", "the link stays inside title");
    const crlf = parseText(parse, "> [!TIP]\r\n> **Hint**\r\n> Body.\r\n");
    const [tip] = findNodes(crlf, "alert");
    assert.ok(Array.isArray(tip?.title), "a CRLF title line still gives a title");
    const [paragraph] = findNodes(crlf, "paragraph");
    assert.deepEqual(
      paragraph?.children?.map((child) => child.value),
      ["Body."],
      "the paragraph keeps only the text after the title line",
    );
  });

  it("026/S-006 plain mode, unknown names and broken rules give no status or an invalid one", async () => {
    assertCasesPass(["lay-mode-", "lay-kpi-004"], "lay");
    const parse = await loadParse();
    const text =
      ":::grid\n\nA.\n\n:::\n\n:::details\n\nB.\n\n:::\n\n:::toc\n:::\n\n:::card[X]\n\nC.\n\n:::\n";
    for (const container of findNodes(parseText(parse, text, "case.md"), "container")) {
      assert.equal(Object.hasOwn(container, "status"), false, `plain mode: ${container.name}`);
    }
    const tavola = findNodes(parseText(parse, text), "container");
    assert.deepEqual(
      tavola.map((container) => [container.name, container.status]),
      [
        ["grid", "ok"],
        ["details", "invalid"],
        ["toc", "ok"],
        ["card", undefined],
      ],
    );
  });

  it("026/S-007 layout blocks near the limits parse within the time budget, in linear time", async () => {
    const parse = await loadParse();
    // Many sibling containers are superlinear in micromark itself (O46), so one grid holds the cards.
    const quarter = timeParse(parse, `:::grid\n\n${"### Card\n\nText.\n\n".repeat(2500)}:::\n`);
    const grid = timeParse(parse, `:::grid\n\n${"### Card\n\nText.\n\n".repeat(10_000)}:::\n`);
    assert.ok(grid.millis < PARSE_BUDGET_MS, `one grid of 10,000 cards: ${grid.millis} ms`);
    assert.deepEqual(
      findNodes(grid.tree, "container").map((node) => node.status),
      ["invalid"],
    );
    // Linear time gives about 4 times; quadratic time gives about 16 times.
    const ratio = grid.millis / Math.max(quarter.millis, 1);
    assert.ok(ratio < 9, `four times the cards took ${ratio.toFixed(1)} times as long`);
    const title = timeParse(parse, `> [!NOTE]\n> **${"word ".repeat(40_000)}end**\n> Body.\n`);
    assert.ok(title.millis < PARSE_BUDGET_MS, `a 200 KB title: ${title.millis} ms`);
    assert.ok(Array.isArray(findNodes(title.tree, "alert")[0]?.title), "the long line is a title");
    const alerts = timeParse(parse, "> [!WARNING]\n> **Risk**\n> Body.\n\n".repeat(1000));
    assert.ok(alerts.millis < PARSE_BUDGET_MS, `1,000 titled alerts: ${alerts.millis} ms`);
    assert.ok(findNodes(alerts.tree, "alert").every((alert) => Array.isArray(alert.title)));
    const depth = 32;
    const opens = Array.from(
      { length: depth },
      (_slot, index) => `${":".repeat(3 + depth - index)}details[d]\n\n`,
    );
    const closes = Array.from({ length: depth }, (_slot, index) => `${":".repeat(4 + index)}\n\n`);
    const nested = timeParse(parse, `${opens.join("")}Deep.\n\n${closes.join("")}`);
    assert.ok(nested.millis < PARSE_BUDGET_MS, `32 nested details: ${nested.millis} ms`);
    assert.deepEqual(
      findNodes(nested.tree, "container").map((node) => [node.name, node.status]),
      Array.from({ length: depth }, () => ["details", "ok"]),
      "32 nested details sections, each with status ok",
    );
  });
});
