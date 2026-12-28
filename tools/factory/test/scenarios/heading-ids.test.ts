import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { assertCasesPass, CORE_ENTRY } from "./parser-cases.ts";

/** The parts of `@tavola/core` that these tests call (plan §3 of feature 024). */
interface TreeNode {
  type: string;
  id?: string;
  slug?: string;
  idSource?: string;
  value?: string;
  children?: TreeNode[];
}

type Parse = (bytes: Uint8Array, options: { fileName: string }) => { tree: TreeNode };

/** The time budget of one core parse in pins §9. */
const PARSE_BUDGET_MS = 2000;
const HEADING_COUNT = 5000;

async function loadParse(): Promise<Parse> {
  const core: { parse?: Parse } = await import(pathToFileURL(CORE_ENTRY).href);
  assert.ok(core.parse !== undefined, "@tavola/core exports parse");
  return core.parse;
}

/** The headings of a tree, in document order. */
function findHeadings(node: TreeNode): TreeNode[] {
  const own = node.type === "heading" ? [node] : [];
  return [...own, ...(node.children ?? []).flatMap(findHeadings)];
}

describe("heading ids and slugs", () => {
  it("024/S-001 parse reads id comments and legacy endings, and leaves other comments", async () => {
    assertCasesPass(["syn-id-explicit-", "syn-id-legacy-", "syn-id-not-"]);
    const parse = await loadParse();
    const text = "## A<!-- id: a -->\n\n## B {#b}\n\nC<!-- id: c -->\n===\n";
    const headings = findHeadings(parse(new TextEncoder().encode(text), { fileName: "x.md" }).tree);
    assert.deepEqual(
      headings.map(({ id, idSource }) => [id, idSource]),
      [
        ["a", "explicit"],
        ["b", "legacy"],
        ["c", "slug"],
      ],
    );
    assert.deepEqual(
      headings.map((heading) => (heading.children ?? []).map((child) => child.type)),
      [["text"], ["text"], ["text", "comment"]],
      "only the setext heading keeps its comment",
    );
  });

  it("024/S-002 parse gives each heading the slug that GitHub gives it", () => {
    assertCasesPass(["syn-id-slug-"]);
  });

  it("024/S-003 parse adds slug suffixes after explicit ids, in linear time", async () => {
    assertCasesPass(["syn-id-namespace-"]);
    const parse = await loadParse();
    const timeParse = (text: string): { headings: TreeNode[]; millis: number } => {
      const started = performance.now();
      const { tree } = parse(new TextEncoder().encode(text), { fileName: "x.md" });
      return { headings: findHeadings(tree), millis: performance.now() - started };
    };
    const small = timeParse("## Dup\n\n".repeat(HEADING_COUNT));
    const large = timeParse("## Dup\n\n".repeat(4 * HEADING_COUNT));
    assert.equal(large.headings.length, 4 * HEADING_COUNT);
    assert.equal(large.headings.at(-1)?.slug, `dup-${4 * HEADING_COUNT - 1}`);
    assert.ok(large.millis < PARSE_BUDGET_MS, `parse took ${Math.round(large.millis)} ms`);
    assert.ok(
      large.millis < 10 * Math.max(small.millis, 10),
      `4 times the headings took ${Math.round(large.millis)} ms against ${Math.round(small.millis)} ms`,
    );
    const hostile = [
      `## x${" ".repeat(200_000)}x {#a}\n`,
      "#\r".repeat(50_000),
      `## x${" ".repeat(200_000)}x<!-- id: a -->\n`,
      `## x<!-- id:${" ".repeat(200_000)}x${" ".repeat(200_000)}y -->\n`,
      `x <!--${" ".repeat(400_000)}x -->\n`,
    ];
    for (const text of hostile) {
      const { millis } = timeParse(text);
      assert.ok(millis < PARSE_BUDGET_MS, `a hostile input took ${Math.round(millis)} ms`);
    }
  });
});
