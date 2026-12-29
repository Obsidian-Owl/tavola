// EXP-23 exploratory item 1: the one fixed font set the viewer would ship for every document (O32 option 2).
// Latin subsets, variable weight axis, woff2 (OFL-1.1, from @fontsource-variable). Inlined as data: URLs,
// so font-src data: in the page policy covers them and no file can bring a font (SEC-03 holds).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const NM = join(fileURLToPath(new URL("..", import.meta.url)), "node_modules", "@fontsource-variable");

// [family name a theme can name, package, file stem, style]
const SET = [
  ["Inter", "inter", "inter-latin-wght-normal", "normal"],
  ["Inter", "inter", "inter-latin-wght-italic", "italic"],
  ["Source Serif 4", "source-serif-4", "source-serif-4-latin-wght-normal", "normal"],
  ["Source Serif 4", "source-serif-4", "source-serif-4-latin-wght-italic", "italic"],
  ["Fraunces", "fraunces", "fraunces-latin-wght-normal", "normal"],
  ["JetBrains Mono", "jetbrains-mono", "jetbrains-mono-latin-wght-normal", "normal"],
];

export function fontFaces() {
  let css = "/* EXP-23 exploratory item 1: the shipped font set (Inter, Source Serif 4, Fraunces, JetBrains Mono), Latin, woff2. */\n";
  let bytes = 0;
  const files = [];
  for (const [family, pkg, stem, style] of SET) {
    const index = readFileSync(join(NM, pkg, style === "italic" ? "wght-italic.css" : "wght.css"), "utf8");
    // The weight range and unicode-range of the package's own rule for this file.
    const rule = index.split("@font-face").find((r) => r.includes(`${stem}.woff2`));
    const weight = /font-weight:\s*([^;]+);/.exec(rule)[1];
    const range = /unicode-range:\s*([^;]+);/.exec(rule)[1];
    const data = readFileSync(join(NM, pkg, "files", `${stem}.woff2`));
    bytes += data.length;
    files.push([stem, data.length]);
    css += `@font-face{font-family:"${family}";font-style:${style};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${data.toString("base64")}) format("woff2");unicode-range:${range};}\n`;
  }
  return { css, bytes, files };
}
