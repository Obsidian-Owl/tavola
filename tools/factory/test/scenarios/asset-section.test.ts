import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";
import { assertCasesPass, CORE_ENTRY } from "./parser-cases.ts";

interface AssetEntry {
  path: string;
  status: string;
}

interface ParseResult {
  tree: { type: string; assets?: AssetEntry[]; children: { type: string }[] };
  diagnostics: { rule: string }[];
  assetBytes?: ReadonlyMap<string, Uint8Array>;
}

type Parse = (bytes: Uint8Array, options: { fileName: string }) => ParseResult;

const MIB = 1024 * 1024;
const PKG_CASES = join(REPO_ROOT, "conformance/cases/pkg");
const BODY = "# Report\n\n![Logo](assets/logo.png)\n\n";
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0]);

async function loadParse(): Promise<Parse> {
  const core: { parse?: Parse } = await import(CORE_ENTRY);
  assert.ok(core.parse !== undefined, "@tavola/core exports parse");
  return core.parse;
}

/** One asset of a built section. `size` overrides the true size. */
interface BuiltAsset {
  path: string;
  mediaType: string;
  bytes: Uint8Array;
  size?: number;
}

/** The base64 of `bytes` in lines of 64 characters. */
function toBase64Lines(bytes: Uint8Array): string {
  const text = Buffer.from(bytes).toString("base64");
  const lines: string[] = [];
  for (let start = 0; start < text.length; start += 64) lines.push(text.slice(start, start + 64));
  return lines.map((line) => `${line}\n`).join("");
}

/** A file with `BODY` and an asset section in the writer form of R-PKG-005. */
function buildFile(assets: BuiltAsset[]): string {
  const entries = assets.map((asset) => {
    const hash = createHash("sha256").update(asset.bytes).digest("hex");
    const size = asset.size ?? asset.bytes.length;
    return `asset ${asset.path} ${asset.mediaType} ${size} sha256:${hash}\n${toBase64Lines(asset.bytes)}`;
  });
  return `${BODY}<!-- tavola-assets\n${entries.join("\n")}-->\n`;
}

/** `count` text assets of `bytes` random bytes each. */
function buildTextAssets(count: number, bytes: number): BuiltAsset[] {
  return Array.from({ length: count }, (_slot, index) => ({
    path: `assets/part-${String(index).padStart(3, "0")}.txt`,
    mediaType: "text/plain",
    bytes: randomBytes(bytes),
  }));
}

/** The result of `parse` on a text, and the time it took. */
function timeParse(parse: Parse, text: string): { result: ParseResult; millis: number } {
  const bytes = new TextEncoder().encode(text);
  const started = performance.now();
  const result = parse(bytes, { fileName: "case.md" });
  return { result, millis: performance.now() - started };
}

/** Assert that no case with one of the prefixes gives `Root.assets`, since its section is invalid. */
async function assertNoAssets(prefixes: string[]): Promise<void> {
  const parse = await loadParse();
  const files = readdirSync(PKG_CASES).filter((file) =>
    prefixes.some((prefix) => file.startsWith(prefix)),
  );
  assert.ok(files.length > 0, "the prefixes match cases");
  for (const file of files) {
    const input: { text: string; fileName: string } = JSON.parse(
      readFileSync(join(PKG_CASES, file), "utf8"),
    ).input;
    const { tree } = parse(new TextEncoder().encode(input.text), { fileName: input.fileName });
    assert.equal(tree.assets, undefined, `${file} gives no Root.assets`);
    assert.equal(tree.children.at(-1)?.type, "html", `${file} keeps the section as html`);
  }
}

function getStatuses(result: ParseResult): string[] {
  return (result.tree.assets ?? []).map((asset) => asset.status);
}

describe("asset section", () => {
  it("020/S-001 a valid section fills Root.assets with status ok, and leaves no html node", () => {
    assertCasesPass(["pkg-asset-valid-"], "pkg");
  });

  it("020/S-002 a section that breaks the grammar gives one asset.invalid and stays html", async () => {
    assertCasesPass(["pkg-asset-grammar-"], "pkg");
    await assertNoAssets(["pkg-asset-grammar-"]);
  });

  it("020/S-003 non-canonical base64, a bad path or a repeated path gives asset.invalid", async () => {
    assertCasesPass(["pkg-asset-rule-"], "pkg");
    await assertNoAssets(["pkg-asset-rule-"]);
  });

  it("020/S-004 a size or SHA-256 that does not match gives asset.mismatch and stays html", async () => {
    assertCasesPass(["pkg-asset-mismatch-"], "pkg");
    await assertNoAssets(["pkg-asset-mismatch-"]);
  });

  it("020/S-005 an image without its magic bytes gets status mismatch, and the rest stay ok", () => {
    assertCasesPass(["pkg-asset-magic-"], "pkg");
  });

  it("020/S-006 the first asset over a limit and each later one get status limit", async () => {
    assertCasesPass(["pkg-asset-limit-"], "pkg");
    const parse = await loadParse();
    const total = [
      ...buildTextAssets(2, 8 * MIB),
      { path: "assets/third.txt", mediaType: "text/plain", bytes: randomBytes(7 * MIB) },
      { path: "assets/fourth.txt", mediaType: "text/plain", bytes: randomBytes(10) },
    ];
    const { result } = timeParse(parse, buildFile(total));
    assert.deepEqual(getStatuses(result), ["ok", "ok", "limit", "limit"]);
    const limits = result.diagnostics.filter((diagnostic) => diagnostic.rule === "limit.exceeded");
    assert.equal(limits.length, 1);
  });

  it("020/S-007 assetBytes holds the decoded bytes of each ok asset, and no other", async () => {
    const parse = await loadParse();
    const text = randomBytes(1000);
    const assets: BuiltAsset[] = [
      { path: "assets/a.txt", mediaType: "text/plain", bytes: text },
      { path: "assets/b.png", mediaType: "image/png", bytes: PNG },
      { path: "assets/c.png", mediaType: "image/png", bytes: JPEG },
      { path: "assets/d.csv", mediaType: "text/csv", bytes: Buffer.from("a\n"), size: 9 * MIB },
    ];
    const { result } = timeParse(parse, buildFile(assets));
    assert.deepEqual(getStatuses(result), ["ok", "ok", "mismatch", "limit"]);
    const bytes = result.assetBytes;
    assert.ok(bytes !== undefined, "parse gives assetBytes");
    assert.deepEqual([...bytes.keys()].toSorted(), ["assets/a.txt", "assets/b.png"]);
    assert.deepEqual(Buffer.from(bytes.get("assets/a.txt") ?? []), text);
    assert.deepEqual(Buffer.from(bytes.get("assets/b.png") ?? []), PNG);
    const none = timeParse(parse, BODY).result.assetBytes;
    assert.equal(none?.size, 0, "a file with no section gives an empty map");
  });

  it("020/S-008 the read takes time linear in the section", async () => {
    const parse = await loadParse();
    const small = buildFile(buildTextAssets(11, MIB / 4));
    const large = buildFile(buildTextAssets(11, 2 * MIB));
    timeParse(parse, small);
    // The best of two runs each, interleaved, so one slow run on a busy machine does not count.
    const smallRuns: number[] = [];
    const largeRuns: number[] = [];
    while (largeRuns.length < 2) {
      smallRuns.push(timeParse(parse, small).millis);
      const { result, millis } = timeParse(parse, large);
      assert.ok(
        getStatuses(result).every((status) => status === "ok"),
        "22 MiB stays ok",
      );
      largeRuns.push(millis);
    }
    const best = Math.min(...largeRuns);
    const growth = best / Math.min(...smallRuns);
    // Eight times the bytes: a linear read grows about 8 times, a quadratic one about 64 times.
    assert.ok(growth < 16, `8 times the bytes took ${growth.toFixed(1)} times as long`);
    assert.ok(best < 60_000, `22 MiB took ${best} ms, over the 60 s backstop`);
  });
});
