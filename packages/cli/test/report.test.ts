import type { Diagnostic } from "@tavola/core";
import { describe, expect, it } from "vitest";
import { toShownText } from "../src/report.ts";
import { writeAgent } from "../src/write-agent.ts";
import { writeJson, writeJsonLines } from "../src/write-json.ts";
import { writeSarif } from "../src/write-sarif.ts";
import { writeText } from "../src/write-text.ts";

const HOSTILE = "key\n::error::forged\u001b[31m\u202Eevil";
const SHOWN = "key⟦U+000A⟧::error::forged⟦U+001B⟧[31m⟦U+202E⟧evil";

function hostileFile(): { uri: string; sha256: string; diagnostics: Diagnostic[] } {
  const diagnostic: Diagnostic = {
    rule: "meta.unknown-key",
    severity: "warning",
    message: `The front matter key \`${HOSTILE}\` is not part of the specification.`,
    help: HOSTILE,
    location: {
      byteStart: 0,
      byteEnd: 1,
      startLine: 2,
      startColumn: 1,
      endLine: 2,
      endColumn: 2,
      pointer: `/${HOSTILE}`,
      snippet: "",
    },
  };
  return { uri: `a${HOSTILE}.tavola.md`, sha256: "0", diagnostics: [diagnostic] };
}

describe("toShownText", () => {
  it("shows controls, bidi controls and line separators as markers", () => {
    expect(toShownText(HOSTILE)).toBe(SHOWN);
    expect(toShownText("tab\there\u2028\u007f")).toBe("tab⟦U+0009⟧here⟦U+2028⟧⟦U+007F⟧");
    expect(toShownText("plain é 日本")).toBe("plain é 日本");
    expect(toShownText("ti\u3164tle z\u034F\uFE0F \u{E0100}k \u2800")).toBe(
      "ti⟦U+3164⟧tle z⟦U+034F⟧⟦U+FE0F⟧ ⟦U+E0100⟧k ⟦U+2800⟧",
    );
  });

  it("keeps file text from writing control characters into the text and agent reports", () => {
    for (const report of [writeText([hostileFile()]), writeAgent([hostileFile()])]) {
      const lines = report.trimEnd().split("\n");
      expect(report.includes("\u001b") || report.includes("\u202e")).toBe(false);
      expect(lines.some((line) => line.startsWith("::error::"))).toBe(false);
      expect(report).toContain(SHOWN);
    }
  });
});

/** The hostile file under another path. */
function withUri(uri: string): ReturnType<typeof hostileFile> {
  return { ...hostileFile(), uri };
}

describe("a file named like a workflow command", () => {
  it("never starts a text or agent line with `::`, even after white space", () => {
    for (const uri of [
      "::error::a.tavola.md",
      " ::error::b.tavola.md",
      "\u00A0::error::c.tavola.md",
      "\u3000::notice::d.tavola.md",
    ]) {
      for (const report of [writeText([withUri(uri)]), writeAgent([withUri(uri)])]) {
        const lines = report.trimEnd().split("\n");
        expect(lines.some((line) => /^[\s\u0085]*::/u.test(line))).toBe(false);
        expect(report).toContain(`./${uri}:2:1`);
      }
    }
  });

  it("never writes the legacy `##[` form, in a path or in file text, in any format", () => {
    const file = withUri("x##[error]e.tavola.md");
    const [diagnostic] = file.diagnostics;
    if (diagnostic === undefined) throw new Error("no diagnostic");
    diagnostic.message = "The front matter key `##[warning]forged key` is not known.";
    const reports = [
      writeText([file]),
      writeAgent([file]),
      writeJson([file]),
      writeJsonLines([file]),
      writeSarif([file], "0.0.0"),
    ];
    for (const report of reports) expect(report).not.toContain("##[");
    expect(reports[0]).toContain("x##⟦U+005B⟧error]e.tavola.md:2:1");
    const json: unknown = JSON.parse(reports[2] ?? "");
    expect(json).toMatchObject({ files: [{ uri: "x##[error]e.tavola.md" }] });
  });
});

describe("writeSarif", () => {
  it("puts the block of a diagnostic in the logical locations of its location", () => {
    const file = hostileFile();
    const [diagnostic] = file.diagnostics;
    if (diagnostic === undefined) throw new Error("no diagnostic");
    diagnostic.location.block = "sales";
    diagnostic.location.pointer = "/title";
    const log: unknown = JSON.parse(writeSarif([file], "0.0.0"));
    const logical = [{ name: "sales", fullyQualifiedName: "sales/title" }];
    expect(log).toMatchObject({
      runs: [{ results: [{ locations: [{ logicalLocations: logical }] }] }],
    });
    expect(log).not.toMatchObject({ runs: [{ results: [{ logicalLocations: logical }] }] });
    expect(log).toMatchObject({
      runs: [{ results: [{ message: { text: expect.stringContaining(SHOWN) } }] }],
    });
  });
});
