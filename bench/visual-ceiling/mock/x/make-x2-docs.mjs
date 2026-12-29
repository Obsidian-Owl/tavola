// EXP-23 exploratory item 6: builds/Bn/X2/doc.tavola.md = builds/Bn/T/doc.tavola.md plus a `cover:` front matter
// key and the cover asset it names. Nothing else changes. Run: node x/make-x2-docs.mjs <covers dir>
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeAssets } from "./assets.mjs";
const BENCH = join(fileURLToPath(new URL("../..", import.meta.url)));
const covers = process.argv[2];
for (const brief of ["B1", "B2", "B3", "B4", "B5", "B6"]) {
  const text = readFileSync(join(BENCH, "builds", brief, "T", "doc.tavola.md"), "utf8");
  const path = "assets/cover.jpg";
  const withKey = text.replace(/^(theme: .*)$/m, `$1\ncover: ${path}`);
  if (withKey === text) throw new Error(`${brief}: no theme line`);
  const bytes = readFileSync(join(covers, `cover-${brief}.jpg`));
  const out = join(BENCH, "builds", brief, "X2");
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "doc.tavola.md"), writeAssets(withKey, new Map([[path, { mediaType: "image/jpeg", bytes }]])));
  copyFileSync(join(covers, `cover-${brief}.jpg`), join(out, "cover.jpg"));
  console.log(`${brief}: X2 doc written, cover ${bytes.length} bytes`);
}
