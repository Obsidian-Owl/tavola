// Lists every style rule of src/mock/view.css with the comment that cites its spec line (FR-009).
import { readFileSync } from "node:fs";
const css = readFileSync(new URL("./src/mock/view.css", import.meta.url), "utf8");
const rows = [];
let comment = "";
let missing = 0;
const re = /\/\*([\s\S]*?)\*\/|([^{}\/]+)\{|\}/g;
let m;
const stack = [];
while ((m = re.exec(css)) !== null) {
  if (m[1] !== undefined) { comment = m[1].trim().replace(/\s+/g, " "); continue; }
  if (m[2] !== undefined) {
    const sel = m[2].trim();
    if (sel.startsWith("@media") || sel.startsWith("@page")) { stack.push(sel); if (sel.startsWith("@page")) { rows.push([sel, comment]); } comment = sel.startsWith("@page") ? "" : comment; continue; }
    if (sel.startsWith("@")) { stack.push(sel); continue; }
    stack.push(sel);
    const media = stack.slice(0, -1).filter((s) => s.startsWith("@media")).join(" ");
    if (sel.includes("@bottom-center")) { comment = ""; continue; } // part of the @page rule above
    if (comment === "") missing++;
    rows.push([`${media ? media + " " : ""}${sel}`, comment]);
    comment = "";
    continue;
  }
  stack.pop();
}
console.log(`| # | Rule (selector) | Citation |\n|---|---|---|`);
rows.forEach(([s, c], i) => console.log(`| ${i + 1} | \`${s.replace(/\|/g, "\\|")}\` | ${c.replace(/\|/g, "\\|")} |`));
console.error(`rules: ${rows.length}, without a citation: ${missing}`);
