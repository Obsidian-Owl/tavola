/**
 * Builds the standalone viewer `dist/tavola-viewer.html` (SL-21 FR-009, FR-012). It bundles the
 * parse Worker into a string, bundles the viewer page around it, and writes one HTML file with its
 * script and style inline and the standalone CSP of browser §5.1. Over a budget of pins §8, it fails.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { validateTheme } from "@tavola/core";
import { build, transform } from "esbuild";
import { compileTheme } from "../src/theme/compile-theme.ts";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const OUTPUT = join(PACKAGE, "dist/tavola-viewer.html");
const KIB = 1024;
// Pins §8: the viewer script stands in for `view.js` until SL-26 builds the release folder.
const VIEW_BUDGET = 120 * KIB;
const VIEW_WARNING = 90 * KIB;
const VIEWER_BUDGET = 1_250 * KIB;

/** One esbuild bundle as text. */
async function bundle(entry: string, define: Record<string, string> = {}): Promise<string> {
  const result = await build({
    entryPoints: [join(PACKAGE, entry)],
    bundle: true,
    format: "iife",
    // The default export conditions: the browser export of a micromark helper sets innerHTML (O43).
    platform: "neutral",
    mainFields: ["module", "main"],
    conditions: ["worker"],
    target: "es2023",
    minify: true,
    legalComments: "none",
    // UTF-8 output keeps the entity table and the Worker string at their size, not as \u escapes.
    charset: "utf8",
    define,
    write: false,
  });
  const text = result.outputFiles[0]?.text;
  if (text === undefined) throw new Error(`esbuild wrote no bundle for ${entry}`);
  return text.trimEnd();
}

function hashOf(text: string): string {
  return `'sha256-${createHash("sha256").update(text).digest("base64")}'`;
}

/** The built-in `tavola` theme, compiled, for the page before a file opens (feature 031 FR-006). */
function compileDefaultTheme(): string {
  const result = validateTheme(readFileSync(join(PACKAGE, "src/theme/tavola.resolver.json")));
  if (result.contexts === undefined) throw new Error("The built-in tavola theme fails its checks");
  return JSON.stringify(compileTheme(result.contexts));
}

/**
 * The four bundled fonts (U80): Latin faces of the variable weight axis, as data URLs. Each family
 * name matches the name a theme gives in `font.*`. OFL-1.1 covers them, for the viewer only.
 */
const FONTS: readonly { family: string; folder: string; weights: string }[] = [
  { family: "Inter", folder: "inter", weights: "100 900" },
  { family: "Source Serif 4", folder: "source-serif-4", weights: "200 900" },
  { family: "Fraunces", folder: "fraunces", weights: "100 900" },
  { family: "JetBrains Mono", folder: "jetbrains-mono", weights: "100 800" },
];
const LATIN_RANGE =
  "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";

function buildFontFaces(): string {
  return FONTS.map(({ family, folder, weights }) => {
    const file = join(
      PACKAGE,
      `node_modules/@fontsource-variable/${folder}/files/${folder}-latin-wght-normal.woff2`,
    );
    const base64 = readFileSync(file).toString("base64");
    return `@font-face{font-family:"${family}";font-style:normal;font-display:swap;font-weight:${weights};src:url("data:font/woff2;base64,${base64}") format("woff2");unicode-range:${LATIN_RANGE}}`;
  }).join("\n");
}

const FONT_NOTICE = [
  "<!-- Fonts: Inter (github.com/rsms/inter), Source Serif 4 (github.com/adobe-fonts/source-serif),",
  "Fraunces (github.com/undercasetype/Fraunces) and JetBrains Mono (github.com/JetBrains/JetBrainsMono).",
  "Each is under the SIL Open Font License 1.1 (openfontlicense.org). -->",
].join(" ");

const workerSource = await bundle("src/viewer/parse-worker.ts");
const script = await bundle("src/viewer/viewer.ts", {
  TAVOLA_WORKER_SOURCE: JSON.stringify(workerSource),
  TAVOLA_DEFAULT_THEME: compileDefaultTheme(),
});
const css = [
  buildFontFaces(),
  ...["src/doc/doc-view.css", "src/doc/layout.css", "src/viewer/viewer.css"].map((file) =>
    readFileSync(join(PACKAGE, file), "utf8"),
  ),
].join("\n");
const style = (
  await transform(css, { loader: "css", minify: true, target: "chrome120", charset: "utf8" })
).code.trimEnd();
// The parser of the page ends a script or style at its close tag, wherever it sits.
if (/<\/script/i.test(script) || /<\/style/i.test(style))
  throw new Error("A close tag sits inside the inline script or style");

// Browser §5.1, the standalone column.
const policy = [
  "default-src 'none'",
  `script-src ${hashOf(script)} 'wasm-unsafe-eval'`,
  `style-src ${hashOf(style)}`,
  "img-src blob: data:",
  "font-src data:",
  "worker-src blob:",
  "frame-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "require-trusted-types-for 'script'",
  "trusted-types tavola-frame",
].join("; ");
const html = [
  '<!doctype html>\n<html lang="en"><head><meta charset="utf-8">',
  `<meta http-equiv="Content-Security-Policy" content="${policy}">`,
  '<meta name="referrer" content="no-referrer">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  "<title>Tavola viewer</title>",
  FONT_NOTICE,
  `<style>${style}</style>`,
  `</head><body><script type="module">${script}</script></body></html>\n`,
].join("");

mkdirSync(join(PACKAGE, "dist"), { recursive: true });
writeFileSync(OUTPUT, html);
const viewSize = gzipSync(script).length;
const viewerSize = gzipSync(html).length;
console.log(
  `viewer script ${(viewSize / KIB).toFixed(1)} KiB gzip (budget 120); viewer file ${(viewerSize / KIB).toFixed(1)} KiB gzip (budget 1,250)`,
);
if (viewSize > VIEW_WARNING)
  console.warn("warning: the viewer script is over 90 KiB gzip (pins §8)");
if (viewSize > VIEW_BUDGET || viewerSize > VIEWER_BUDGET) {
  console.error("error: a bundle chunk is over its budget in pins §8");
  process.exit(1);
}
console.log(`built ${OUTPUT}`);
