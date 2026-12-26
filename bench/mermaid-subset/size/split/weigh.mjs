// Weighs the scripts that Chromium loads to draw one grouped flowchart and one sequence diagram (review of PR 28).
// It builds each entry with esbuild code splitting, draws with dagre and ELK, and sums the gzip size of each loaded script.
import { chromium } from "playwright";
import { build } from "esbuild";
import http from "node:http"; import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
const here = path.dirname(new URL(import.meta.url).pathname), out = path.join(here, "out");
fs.rmSync(out, { recursive: true, force: true });
for (const name of ["layout-elk", "own-elk"]) {
  await build({ entryPoints: [path.join(here, `${name}.ts`)], bundle: true, splitting: true, format: "esm", minify: true, outdir: path.join(out, name), logLevel: "error" });
  fs.writeFileSync(path.join(out, name, "index.html"), `<script type=module src=./${name}.js></script>`);
}
const srv = http.createServer((q, r) => { const f = path.join(out, decodeURIComponent(q.url)); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader("content-type", f.endsWith(".js") ? "text/javascript" : "text/html"); r.end(fs.readFileSync(f)); }).listen(8765);
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
for (const [name, layout] of [["own-elk", "dagre"], ["own-elk", "elk"], ["layout-elk", "elk"]]) {
  const page = await browser.newPage(); const got = new Set();
  page.on("request", (q) => { if (q.url().endsWith(".js")) got.add(new URL(q.url()).pathname); });
  await page.goto(`http://localhost:8765/${name}/index.html`); await page.waitForFunction(() => globalThis.go);
  await page.evaluate((l) => globalThis.go(l), layout);
  let gz = 0; for (const u of got) gz += zlib.gzipSync(fs.readFileSync(path.join(out, u)), { level: 9 }).length;
  console.log(name, layout, got.size, "scripts", (gz / 1024).toFixed(1), "KiB gzip");
  await page.close();
}
await browser.close(); srv.close();
