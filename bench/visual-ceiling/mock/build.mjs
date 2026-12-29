// Builds the EXP-23 T1 and T2 pages: one generic renderer bundle, run on each brief's Tavola file.
// Usage: node build.mjs   (writes builds/Bn/T1/index.html and builds/Bn/T2/index.html)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";

const MOCK = fileURLToPath(new URL(".", import.meta.url));
const BENCH = join(MOCK, "..");
const TAVOLA = "/home/user/tavola/packages";

const result = await build({
  entryPoints: [join(MOCK, "src/mock/main.ts")],
  bundle: true,
  format: "iife",
  platform: "browser",
  target: "es2023",
  minify: true,
  legalComments: "none",
  charset: "utf8",
  write: false,
  alias: {
    "@tavola/core": join(TAVOLA, "core/dist/index.js"),
    "@tavola/assets": join(TAVOLA, "assets/dist/index.js"),
  },
  // As on main: the browser export of a micromark helper sets innerHTML (O43), so core takes the worker conditions.
  conditions: ["worker"],
  nodePaths: [join(MOCK, "node_modules"), join(TAVOLA, "core/node_modules"), join(TAVOLA, "view/node_modules")],
  logLevel: "warning",
});
const script = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
const css = (await transform(readFileSync(join(MOCK, "src/mock/view.css"), "utf8"), { loader: "css", minify: true, target: "chrome120" })).code;
const injections = JSON.parse(readFileSync(join(MOCK, "t2-blocks.json"), "utf8"));

// No network at run time: every resource is inline, and the policy refuses all fetches.
const policy = ["default-src 'none'", "script-src 'unsafe-inline'", "style-src 'unsafe-inline'", "img-src blob: data:", "font-src data:", "connect-src 'none'", "worker-src blob:", "base-uri 'none'", "form-action 'none'"].join("; ");

for (const brief of ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"]) {
  const source = readFileSync(join(BENCH, "builds", brief, "T", "doc.tavola.md"));
  for (const tier of ["T1", "T2"]) {
    const input = {
      source: source.toString("base64"),
      // renderer-api §3: the host page passes view "deck" for the deck brief (spec edge case: B4 uses the deck view).
      view: brief === "B4" ? "deck" : "doc",
      tier,
      inject: tier === "T2" ? (injections[brief] ?? []) : [],
    };
    const html = [
      '<!doctype html>\n<html><head><meta charset="utf-8">',
      `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
      '<meta name="referrer" content="no-referrer">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      "<title>Document</title>",
      `<style>${css}</style>`,
      `<script type="application/json" id="tav-input">${JSON.stringify(input)}</script>`,
      `</head><body><script>${script}</script></body></html>\n`,
    ].join("");
    const out = join(BENCH, "builds", brief, tier);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "index.html"), html);
    console.log(`${brief}/${tier}: ${(html.length / 1024).toFixed(0)} KiB`);
  }
}
