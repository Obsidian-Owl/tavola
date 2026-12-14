import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { faultLines, namesRepo, runNames } from "./names-fixture.ts";

/** A source file that obeys every rule of names §2 to §5. */
const CLEAN_SOURCE = `export interface Deck {
  readonly slides: readonly string[];
}

const SLIDE_LIMIT = 50;

export function parseDeck(source: string): Deck {
  const slides = source.split("---").slice(0, SLIDE_LIMIT);
  return { slides };
}
`;

function schema(key: string): string {
  return JSON.stringify({ type: "object", properties: { [key]: { type: "integer" } } }, null, 2);
}

function faultFor(lines: readonly string[], name: string): string {
  const line = lines.find((text) => text.includes(name));
  assert.ok(line, `no fault names ${name}:\n${lines.join("\n")}`);
  return line;
}

describe("name checks on code, paths and format keys", () => {
  it("001/S-001 a file that obeys every rule gives no fault", () => {
    const repo = namesRepo({ "src/deck-parser.ts": CLEAN_SOURCE });
    const run = runNames(repo, []);
    assert.equal(run.code, 0, run.output);
    assert.deepEqual(faultLines(run.output), []);
  });

  it("001/S-002 a name in the wrong case gives a case fault with the right case", () => {
    const repo = namesRepo({
      "src/tree-limit.ts": [
        "export type parse_tree = { readonly id: string };",
        "export const maxBytes = 1024;",
        "",
      ].join("\n"),
    });
    const run = runNames(repo, []);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 2, lines.join("\n"));
    const typeFault = faultFor(lines, "parse_tree");
    assert.match(typeFault, /src\/tree-limit\.ts:1\b/);
    assert.match(typeFault, /names §5\.1/);
    assert.match(typeFault, /ParseTree/);
    const constantFault = faultFor(lines, "maxBytes");
    assert.match(constantFault, /src\/tree-limit\.ts:2\b/);
    assert.match(constantFault, /names §5\.1/);
    assert.match(constantFault, /MAX_BYTES/);
  });

  it("001/S-003 a vague verb and check outside tools/factory give verb faults", () => {
    const repo = namesRepo({
      "src/block-reader.ts": [
        "export function handleBlock(source: string): string {",
        "  return source;",
        "}",
        "",
        "export function checkSlides(source: string): boolean {",
        "  return source.length > 0;",
        "}",
        "",
      ].join("\n"),
    });
    const run = runNames(repo, []);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 2, lines.join("\n"));
    for (const name of ["handleBlock", "checkSlides"]) {
      const fault = faultFor(lines, name);
      assert.match(fault, /names §3/);
      assert.match(fault, /verb/);
    }
  });

  it("001/S-004 a banned word, a short form, a generic name and a synonym give word faults", () => {
    const repo = namesRepo({
      "src/deck-builder.ts": [
        "export function buildDeck(cfg: number, data: number): number {",
        "  const docView = cfg + data;",
        "  return docView;",
        "}",
        "",
        "export function loadPresentation(): string {",
        '  return "";',
        "}",
        "",
      ].join("\n"),
    });
    const run = runNames(repo, []);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 4, lines.join("\n"));
    assert.match(faultFor(lines, "docView"), /names §4.*documentView/);
    assert.match(faultFor(lines, "cfg"), /names §4/);
    assert.match(faultFor(lines, "data"), /names §4/);
    assert.match(faultFor(lines, "loadPresentation"), /names §2.*deck/i);
  });

  it("001/S-005 a doc and a folder that break the glob table give path faults", () => {
    const repo = namesRepo({
      "docs/DeliveryRoadmap.md": "# Delivery roadmap\n",
      "tools/review_runner/run.ts": "export const RUN_LIMIT = 1;\n",
    });
    const run = runNames(repo, []);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 2, lines.join("\n"));
    const documentFault = faultFor(lines, "DeliveryRoadmap");
    assert.match(documentFault, /names §5\.3/);
    assert.ok(documentFault.includes("docs/**/*.md"), documentFault);
    const folderFault = faultFor(lines, "review_runner");
    assert.match(folderFault, /names §5\.3/);
    assert.ok(folderFault.includes("tools/*/"), folderFault);
  });

  it("001/S-006 a camelCase front matter key gives a format key fault, a contract key does not", () => {
    const repo = namesRepo({
      "docs/spec/schemas/front-matter.schema.json": schema("slideLevel"),
      "docs/spec/schemas/search-records.schema.json": schema("byteStart"),
    });
    const run = runNames(repo, []);
    assert.equal(run.code, 1, run.output);
    const lines = faultLines(run.output);
    assert.equal(lines.length, 1, lines.join("\n"));
    const fault = faultFor(lines, "slideLevel");
    assert.match(fault, /front-matter\.schema\.json/);
    assert.match(fault, /names §5\.2/);
    assert.match(fault, /slide-level/);
    assert.ok(!run.output.includes("byteStart"), run.output);
  });
});
