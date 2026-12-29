// Builds the EXP-23 T1 and T2 pages: one generic renderer bundle, run on each brief's Tavola file.
// Usage: node build.mjs   (writes builds/Bn/T1/index.html and builds/Bn/T2/index.html)
//        TIERS=X1,X2 node build.mjs   (EXP-23 exploratory rungs: writes builds/Bn/X1/ and builds/Bn/X2/ only, for B1 to B6)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build, transform } from "esbuild";
import { writeAssets } from "./x/assets.mjs";
import { fontFaces } from "./x/fonts.mjs";

const MOCK = fileURLToPath(new URL(".", import.meta.url));
const BENCH = join(MOCK, "..");
const TAVOLA = "/home/user/tavola/packages";

const TIERS = (process.env.TIERS ?? "T1,T2").split(",");
const X_TIERS = TIERS.some((t) => t.startsWith("X"));

async function bundle(x) {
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
    // EXP-23 exploratory rungs: X code is dead in the T bundle.
    define: { EXP_X: x ? "true" : "false" },
  });
  return result.outputFiles[0].text.replaceAll("</script", "<\\/script");
}
const script = TIERS.some((t) => t.startsWith("T")) ? await bundle(false) : "";
const scriptX = X_TIERS ? await bundle(true) : "";
const css = (await transform(readFileSync(join(MOCK, "src/mock/view.css"), "utf8"), { loader: "css", minify: true, target: "chrome120" })).code;
// EXP-23 exploratory item 1: the shipped font set (fixed for all documents), then the X rules.
const fonts = X_TIERS ? fontFaces() : { css: "", bytes: 0 };
const cssX = X_TIERS ? (await transform(fonts.css + readFileSync(join(MOCK, "src/mock/view-x.css"), "utf8"), { loader: "css", minify: true, target: "chrome120" })).code : "";
if (X_TIERS) console.log(`fonts: ${fonts.bytes} bytes woff2 (${(fonts.bytes / 1024).toFixed(1)} KiB), ${(fonts.css.length / 1024).toFixed(1)} KiB as CSS`);
const injections = JSON.parse(readFileSync(join(MOCK, "t2-blocks.json"), "utf8"));

// No network at run time: every resource is inline, and the policy refuses all fetches.
const policy = ["default-src 'none'", "script-src 'unsafe-inline'", "style-src 'unsafe-inline'", "img-src blob: data:", "font-src data:", "connect-src 'none'", "worker-src blob:", "base-uri 'none'", "form-action 'none'"].join("; ");

for (const brief of ["B1", "B2", "B3", "B4", "B5", "B6", "B7", "B8"]) {
  const original = readFileSync(join(BENCH, "builds", brief, "T", "doc.tavola.md"));
  for (const tier of TIERS) {
    const x = tier.startsWith("X");
    if (x && !["B1", "B2", "B3", "B4", "B5", "B6"].includes(brief)) continue;
    let source = original;
    if (x) {
      // EXP-23 exploratory rungs: X2 reads its own copy (the cover key and asset); both take the X1 theme
      // (the T theme plus the new tokens) in place of the file's theme asset.
      const text = (tier === "X2" ? readFileSync(join(BENCH, "builds", brief, "X2", "doc.tavola.md")) : original).toString("utf8");
      const themeName = /^theme:\s*(x-[A-Za-z0-9-]+)\s*$/m.exec(text)?.[1];
      const themeBytes = readFileSync(join(BENCH, "builds", brief, "X1", "theme.resolver.json"));
      source = Buffer.from(writeAssets(text, new Map([[`assets/${themeName}.resolver.json`, { mediaType: "application/json", bytes: themeBytes }]])), "utf8");
    }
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
      `<style>${css}${x ? cssX : ""}</style>`,
      `<script type="application/json" id="tav-input">${JSON.stringify(input)}</script>`,
      `</head><body><script>${x ? scriptX : script}</script></body></html>\n`,
    ].join("");
    const out = join(BENCH, "builds", brief, tier);
    mkdirSync(out, { recursive: true });
    writeFileSync(join(out, "index.html"), html);
    console.log(`${brief}/${tier}: ${(html.length / 1024).toFixed(0)} KiB`);
  }
}
