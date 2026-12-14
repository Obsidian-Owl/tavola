import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { namesRepo, runNames } from "./names-fixture.ts";

describe("term search", () => {
  it("001/S-008 a term lists each symbol that uses it, with its kind, file and line", () => {
    const repo = namesRepo({
      "src/document-parser.ts": [
        "export interface Deck {",
        "  readonly title: string;",
        "}",
        "",
        "export function parseDocument(source: string): Deck {",
        "  return { title: source };",
        "}",
        "",
        "export function parseDeck(source: string): Deck {",
        "  return { title: source };",
        "}",
        "",
      ].join("\n"),
      "src/document-view.ts": "export class DocumentView {}\n",
    });
    const run = runNames(repo, ["document"]);
    assert.equal(run.code, 0, run.output);
    assert.match(run.output, /function\s+parseDocument\s+src\/document-parser\.ts:5\b/);
    assert.match(run.output, /class\s+DocumentView\s+src\/document-view\.ts:1\b/);
    assert.ok(!run.output.includes("parseDeck"), run.output);
  });
});
