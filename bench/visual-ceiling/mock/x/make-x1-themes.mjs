// EXP-23 exploratory rungs: builds/Bn/X1/theme.resolver.json = builds/Bn/T/theme.resolver.json plus the tokens of tokens.json.
// It never writes builds/Bn/T/. Run: node x/make-x1-themes.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
const BENCH = join(fileURLToPath(new URL("../..", import.meta.url)));
const table = JSON.parse(readFileSync(new URL("./tokens.json", import.meta.url), "utf8"));
const SHIPPED = new Set(["Inter", "Source Serif 4", "Fraunces", "JetBrains Mono"]);
const colour = (hex) => ({ $value: { colorSpace: "srgb", components: [1, 3, 5].map((o) => Number((parseInt(hex.slice(o, o + 2), 16) / 255).toFixed(4))), hex } });
const px = (value) => ({ $value: { value, unit: "px" } });
for (const brief of ["B1", "B2", "B3", "B4", "B5", "B6"]) {
  const t = table[brief];
  const theme = JSON.parse(readFileSync(join(BENCH, "builds", brief, "T", "theme.resolver.json"), "utf8"));
  if (!t["font.display"].some((f) => SHIPPED.has(f))) throw new Error(`${brief}: font.display names no shipped font`);
  const base = theme.sets.base.sources[0];
  base.font.display = { $value: t["font.display"] };
  base.size.display = px(t["size.display"]);
  base.size.radius = px(t["size.radius"]);
  base.weight = { $type: "number", heading: { $value: t["weight.heading"] }, display: { $value: t["weight.display"] } };
  for (const mode of ["light", "dark"]) {
    const group = theme.modifiers.mode.contexts[mode][0].color;
    for (const [role, hex] of Object.entries(t[mode])) group[role] = colour(hex);
  }
  const out = join(BENCH, "builds", brief, "X1");
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "theme.resolver.json"), JSON.stringify(theme, null, 2) + "\n");
  console.log(`${brief}: X1 theme written`);
}
