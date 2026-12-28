// SL-64 FR-011: parse the Tavola files of the "v1 now" pages with @tavola/core from main.
// Usage: node parse-check.ts <path to packages/core/src/index.ts>. Never merges.
import { readdirSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const core = await import(pathToFileURL(process.argv[2]).href);
const want: Record<string, string[]> = {
  H03: ["heading", "list", "listItem", "code", "strong"],
  H17: ["heading", "table", "code", "alert", "strong"],
};
function collectTypes(node: any, out: Set<string>) {
  out.add(node.type);
  for (const c of node.children ?? []) collectTypes(c, out);
}
let failed = 0;
for (const f of readdirSync("tavola").sort()) {
  const id = f.split(".")[0];
  const { tree, diagnostics } = core.parse(readFileSync(`tavola/${f}`), { fileName: f });
  const types = new Set<string>();
  collectTypes(tree, types);
  const errors = diagnostics.filter((d: any) => d.severity === "error");
  const missing = (want[id] ?? []).filter((t) => !types.has(t));
  if (errors.length || missing.length) failed++;
  console.log(JSON.stringify({ file: f, errors: errors.map((d: any) => d.code), diagnostics: diagnostics.map((d: any) => `${d.severity}:${d.code}`), missing, types: [...types].sort() }));
}
process.exit(failed ? 1 : 0);
