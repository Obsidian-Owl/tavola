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

  it("020/S-008 the read takes time linear in the section, and passes over assets past the limits", async () => {
    const parse = await loadParse();
    const sections = {
      small: buildFile(buildTextAssets(11, MIB / 8)),
      more: buildFile(buildTextAssets(88, MIB / 8)),
      larger: buildFile(buildTextAssets(11, MIB)),
    };
    const best = { small: Infinity, more: Infinity, larger: Infinity };
    timeParse(parse, sections.small);
    // The best of two runs each, interleaved, so one slow run on a busy machine does not count.
    for (const round of [1, 2]) {
      for (const name of ["small", "more", "larger"] as const) {
        const { result, millis } = timeParse(parse, sections[name]);
        const count = name === "more" ? 88 : 11;
        assert.deepEqual(getStatuses(result), Array(count).fill("ok"), `${name} run ${round}`);
        best[name] = Math.min(best[name], millis);
      }
    }
    // Eight times the bytes, as eight times the assets and as assets eight times larger.
    for (const name of ["more", "larger"] as const) {
      const growth = best[name] / best.small;
      assert.ok(growth < 16, `${name}: 8 times the bytes took ${growth.toFixed(1)} times as long`);
      assert.ok(best[name] < 30_000, `${name}: 11 MiB took ${best[name]} ms, over 30 s`);
    }
    const past = buildFile([
      { path: "assets/past.txt", mediaType: "text/plain", bytes: randomBytes(23 * MIB) },
    ]);
    assert.ok(Buffer.byteLength(past) <= 32 * MIB, "the file is within the file limit");
    const { result, millis } = timeParse(parse, past);
    assert.ok(millis < 30_000, `the file past the limits took ${millis} ms, over 30 s`);
    assert.deepEqual(getStatuses(result), ["limit"]);
    assert.deepEqual(
      result.diagnostics.map((diagnostic) => diagnostic.rule),
      ["limit.exceeded"],
    );
    assert.equal(result.assetBytes?.size, 0, "no bytes of an asset past the limits");
  });
});
