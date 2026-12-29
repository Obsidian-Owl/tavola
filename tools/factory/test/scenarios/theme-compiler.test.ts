/** Scenario test of feature 031: the built-in themes and the theme compiler (S-005). */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "./names-fixture.ts";

type Tokens = Record<string, unknown>;

interface ThemeResult {
  contexts?: { light: Tokens; dark?: Tokens };
  diagnostics: { rule: string; message: string }[];
}

interface CompiledTheme {
  colorScheme: string;
  properties: Record<string, string>;
  vegaLite: { light: Record<string, unknown>; dark?: Record<string, unknown> };
  mermaid: { light: Record<string, unknown>; dark?: Record<string, unknown> };
}

const CORE_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/core/src/index.ts")).href;
const VIEW_ENTRY = pathToFileURL(join(REPO_ROOT, "packages/view/src/index.ts")).href;
const THEMES = join(REPO_ROOT, "packages/view/src/theme");
const SCHEMA = join(REPO_ROOT, "docs/spec/schemas/theme.schema.json");

async function loadParts(): Promise<{
  validateTheme: (bytes: Uint8Array) => ThemeResult;
  compileTheme: (contexts: { light: Tokens; dark?: Tokens }) => CompiledTheme;
}> {
  const core: { validateTheme?: (bytes: Uint8Array) => ThemeResult } = await import(CORE_ENTRY);
  const view: { compileTheme?: (contexts: { light: Tokens; dark?: Tokens }) => CompiledTheme } =
    await import(VIEW_ENTRY);
  assert.ok(core.validateTheme !== undefined, "@tavola/core exports validateTheme");
  assert.ok(view.compileTheme !== undefined, "@tavola/view exports compileTheme");
  return { validateTheme: core.validateTheme, compileTheme: view.compileTheme };
}

describe("031 theme compiler", () => {
  it("031/S-005 the built-in themes pass, and the example theme compiles to each output", async () => {
    const { validateTheme, compileTheme } = await loadParts();
    for (const name of ["tavola", "tavola-contrast"]) {
      const bytes = readFileSync(join(THEMES, `${name}.resolver.json`));
      const result = validateTheme(bytes);
      assert.deepEqual(result.diagnostics, [], `${name} gives no diagnostic`);
      assert.ok(result.contexts?.light !== undefined, `${name} has a light context`);
      assert.ok(result.contexts?.dark !== undefined, `${name} has a dark context`);
    }

    const schema: { examples: unknown[] } = JSON.parse(readFileSync(SCHEMA, "utf8"));
    const example = new TextEncoder().encode(JSON.stringify(schema.examples[0]));
    const result = validateTheme(example);
    assert.deepEqual(result.diagnostics, []);
    assert.ok(result.contexts !== undefined);
    const compiled = compileTheme(result.contexts);

    // CSS custom properties: light-dark pairs, fonts and sizes (themes and PDF §4).
    assert.equal(compiled.colorScheme, "light dark");
    const css = compiled.properties;
    assert.equal(css["--tav-color-text"], "light-dark(#1b1f24, #e6eaf0)");
    assert.equal(css["--tav-color-background"], "light-dark(#ffffff, #14171c)");
    assert.equal(css["--tav-color-accent"], "light-dark(#1f5fbf, #6ea8fe)");
    assert.equal(css["--tav-chart-category-1"], "light-dark(#1f5fbf, #6ea8fe)");
    assert.equal(css["--tav-font-body"], '"Inter", "Arial", sans-serif');
    assert.equal(css["--tav-font-display"], '"Inter", "Arial", sans-serif');
    assert.equal(css["--tav-size-deck-body"], "32px");
    assert.equal(css["--tav-size-radius"], "10px");
    assert.equal(css["--tav-weight-display"], "700");
    assert.equal(css["--tav-layout-doc-measure"], "70ch");
    assert.equal(css["--tav-color-positive"], "light-dark(#1f5fbf, #6ea8fe)");
    assert.equal(css["--tav-color-title-band"], undefined, "no band unless the theme sets one");
    for (const [name, value] of Object.entries(css)) {
      assert.match(name, /^--tav-[a-z0-9-]+$/);
      assert.doesNotMatch(value, /[;{}<>\\]/, `${name} holds no CSS punctuation`);
    }

    // The Vega-Lite config of the light context.
    const light = compiled.vegaLite.light;
    assert.equal(light.background, "#ffffff");
    assert.equal(light.font, "Inter, Arial, sans-serif");
    assert.deepEqual(light.title, { color: "#1b1f24", font: "Inter, Arial, sans-serif" });
    assert.deepEqual(light.axis, {
      labelColor: "#4b5563",
      titleColor: "#1b1f24",
      domainColor: "#4b5563",
      tickColor: "#4b5563",
      gridColor: "#8c939d",
    });
    assert.deepEqual(light.legend, { titleColor: "#1b1f24", labelColor: "#4b5563" });
    assert.deepEqual(light.range, {
      category: [
        "#1f5fbf",
        "#c2410c",
        "#2e7d4f",
        "#7e3fa6",
        "#b4233a",
        "#5b6b7f",
        "#0e7c86",
        "#8a6100",
      ],
      ramp: ["#f1f3f6", "#1f5fbf"],
      heatmap: ["#f1f3f6", "#1f5fbf"],
      diverging: ["#c2410c", "#f1f3f6", "#1f5fbf"],
    });
    assert.deepEqual(light.bar, { cornerRadiusEnd: 10 });
    assert.equal(compiled.vegaLite.dark?.background, "#14171c");

    // The Mermaid themeVariables of the light context.
    const mermaid = compiled.mermaid.light;
    assert.equal(mermaid.darkMode, false);
    assert.equal(mermaid.textColor, "#1b1f24");
    assert.equal(mermaid.background, "#ffffff");
    assert.equal(mermaid.primaryColor, "#f1f3f6");
    assert.equal(mermaid.primaryBorderColor, "#1f5fbf");
    assert.equal(mermaid.primaryTextColor, "#1b1f24");
    assert.equal(mermaid.lineColor, "#4b5563");
    assert.equal(mermaid.clusterBkg, "#ffffff");
    assert.equal(mermaid.clusterBorder, "#8c939d");
    assert.equal(mermaid.fontFamily, "Inter, Arial, sans-serif");
    assert.equal(compiled.mermaid.dark?.darkMode, true);
  });
});
