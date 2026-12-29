/**
 * Builds the standalone viewer `dist/tavola-viewer.html` (SL-21 FR-009, FR-012). It bundles the
 * parse Worker and the chart frame bundle into strings, bundles the viewer page around them, and
 * writes one HTML file with its script and style inline and the standalone CSP of browser §5.1.
 * Over a budget of pins §8, it fails (feature 033 FR-013).
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { validateTheme } from "@tavola/core";
import { build, type Metafile, transform } from "esbuild";
import { BOOT_SCRIPT } from "../src/frames/boot.ts";
import { compileTheme } from "../src/theme/compile-theme.ts";

const PACKAGE = fileURLToPath(new URL("..", import.meta.url));
const OUTPUT = join(PACKAGE, "dist/tavola-viewer.html");
const KIB = 1024;
// Pins §8: the viewer script stands in for `view.js` until SL-26 builds the release folder.
const VIEW_BUDGET = 120 * KIB;
const VIEW_WARNING = 90 * KIB;
const VIEWER_BUDGET = 1_250 * KIB;
const CHART_BUDGET = 300 * KIB;
const CHART_ROOT = join(PACKAGE, "../chart");
/** The packages that the chart frame bundle may hold: the Vega modules and their own dependencies (ENG-05). */
const FRAME_PACKAGES = new Set([
  ...["array", "color", "dsv", "ease", "format", "geo", "interpolate", "path", "scale"].map(
    (name) => `d3-${name}`,
  ),
  ...["scale-chromatic", "shape", "time", "time-format", "timer"].map((name) => `d3-${name}`),
  "internmap",
  "topojson-client",
  ...["canvas", "dataflow", "encode", "event-selector", "expression", "format", "functions"].map(
    (name) => `vega-${name}`,
  ),
  ...["interpreter", "lite", "loader", "parser", "runtime", "scale", "scenegraph"].map(
    (name) => `vega-${name}`,
  ),
  ...["selections", "statistics", "time", "transforms", "util", "view", "view-transforms"].map(
    (name) => `vega-${name}`,
  ),
]);

interface BundleOptions {
  define?: Record<string, string>;
  alias?: Record<string, string>;
  /** Called with the metafile, to check the packages of a bundle. */
  inspect?: (metafile: Metafile) => void;
}

/** One esbuild bundle as text. */
async function bundle(entry: string, options: BundleOptions = {}): Promise<string> {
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
    define: options.define ?? {},
    alias: options.alias ?? {},
    metafile: options.inspect !== undefined,
    write: false,
  });
  if (result.metafile !== undefined) options.inspect?.(result.metafile);
  const text = result.outputFiles[0]?.text;
  if (text === undefined) throw new Error(`esbuild wrote no bundle for ${entry}`);
  return text.trimEnd();
}

function hashOf(text: string): string {
  return `'sha256-${createHash("sha256").update(text).digest("base64")}'`;
}

/** Fails the build when the frame bundle holds a package outside the Vega module build. */
function assertFramePackages(metafile: Metafile): void {
  const outside = new Set<string>();
  for (const input of Object.keys(metafile.inputs)) {
    const match = /node_modules\/((?:@[^/]+\/)?[^/]+)\/(?!.*node_modules)/u.exec(input);
    if (match?.[1] !== undefined && !FRAME_PACKAGES.has(match[1])) outside.add(match[1]);
  }
  if (outside.size > 0)
    throw new Error(
      `The chart frame bundle holds packages outside the module build: ${[...outside].join(", ")}`,
    );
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
// The full `vega` package is a dev dependency only: Vega-Lite gets its helpers from the shim.
const chartSource = await bundle("../chart/src/frame/run-vega.ts", {
  alias: { vega: join(CHART_ROOT, "src/frame/vega-shim.ts") },
  inspect: assertFramePackages,
});
// A close tag ends an inline script wherever it sits, so each one in the code gets its `/` escaped.
// After a comment open, a `<script` text can hide the real close tag, so each `<` of one is escaped too.
// In a string, a template or a pattern, `<\/` reads the same as `</`, and `\x3C` the same as `<`.
function escapeCloseTags(code: string): string {
  return code.replace(/<\/(script)/giu, "<\\/$1").replaceAll("<!--", "\\x3C!--");
}
const script = escapeCloseTags(
  await bundle("src/viewer/viewer.ts", {
    define: {
      TAVOLA_WORKER_SOURCE: JSON.stringify(workerSource),
      TAVOLA_DEFAULT_THEME: compileDefaultTheme(),
    },
  }),
);
// The frame bundle sits in a data block, which the page never runs: the view posts its text to the frame.
const chartBlock = escapeCloseTags(chartSource);
const css = [
  buildFontFaces(),
  ...["src/doc/doc-view.css", "src/viewer/viewer.css"].map((file) =>
    readFileSync(join(PACKAGE, file), "utf8"),
  ),
].join("\n");
const style = (
  await transform(css, { loader: "css", minify: true, target: "chrome120", charset: "utf8" })
).code.trimEnd();
// The parser of the page ends a script or style at its close tag, wherever it sits.
if ([script, chartBlock].some((code) => /<\/script|<!--/i.test(code)) || /<\/style/i.test(style))
  throw new Error("A close tag or a comment open sits inside an inline script or style");

// Browser §5.1, the standalone column.
const policy = [
  "default-src 'none'",
  // A `srcdoc` frame inherits this policy, so it allows the frame boot script too (browser §5.1).
  `script-src ${hashOf(script)} ${hashOf(BOOT_SCRIPT)} 'wasm-unsafe-eval'`,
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
  `</head><body><script type="module">${script}</script>`,
  `<script type="text/plain" id="tavola-chart-js">${chartBlock}</script></body></html>\n`,
].join("");

mkdirSync(join(PACKAGE, "dist"), { recursive: true });
writeFileSync(OUTPUT, html);
const viewSize = gzipSync(script).length;
const viewerSize = gzipSync(html).length;
// In the standalone viewer, `chart.js` is the frame bundle only: the compiler sits in the viewer script.
const chartSize = gzipSync(chartSource).length;
const kib = (size: number): string => (size / KIB).toFixed(1);
console.log(
  `viewer script ${kib(viewSize)} KiB gzip (budget 120); chart.js ${kib(chartSize)} KiB gzip (budget 300); viewer file ${kib(viewerSize)} KiB gzip (budget 1,250)`,
);
if (viewSize > VIEW_WARNING)
  console.warn("warning: the viewer script is over 90 KiB gzip (pins §8)");
if (viewSize > VIEW_BUDGET || chartSize > CHART_BUDGET || viewerSize > VIEWER_BUDGET) {
  console.error("error: a bundle chunk is over its budget in pins §8");
  process.exit(1);
}
console.log(`built ${OUTPUT}`);
