import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { getContrastRatio } from "../../src/theme/contrast.ts";
import { validateTheme } from "../../src/theme/validate-theme.ts";

const SCHEMA = join(import.meta.dirname, "../../../../docs/spec/schemas/theme.schema.json");

/** Parsed JSON that a test changes in place. */
// oxlint-disable-next-line typescript/no-explicit-any -- a test edits the example at known paths
type Json = any;

/** A fresh copy of the theme example of the schema. */
function readExample(): Json {
  return JSON.parse(readFileSync(SCHEMA, "utf8")).examples[0];
}

function run(theme: unknown): ReturnType<typeof validateTheme> {
  return validateTheme(new TextEncoder().encode(JSON.stringify(theme)));
}

/** The base set source that holds the `diagram` group. */
function getBase(theme: Json): Json {
  return theme.sets.base.sources[0];
}

describe("getContrastRatio", () => {
  test("gives the WCAG 2.2 ratio, the same in either order", () => {
    expect(getContrastRatio("#000000", "#ffffff")).toBe(21);
    expect(getContrastRatio("#ffffff", "#ffffff")).toBe(1);
    expect(getContrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(getContrastRatio("#ffffff", "#767676")).toBeCloseTo(4.54, 2);
  });
});

describe("validateTheme", () => {
  test("resolves the example, and an alias takes the value of its target", () => {
    const result = run(readExample());
    expect(result.diagnostics).toEqual([]);
    const light = result.contexts?.light ?? {};
    expect(light["diagram.node-text"]).toEqual(light["color.text"]);
  });

  test("a loop of aliases is a theme.value fault", () => {
    const theme = readExample();
    getBase(theme).diagram["node-fill"].$value = "{diagram.group-fill}";
    getBase(theme).diagram["group-fill"].$value = "{diagram.node-fill}";
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(run(theme).contexts).toBeUndefined();
  });

  test("an alias to a token of another type is a theme.value fault", () => {
    const theme = readExample();
    getBase(theme).diagram["node-fill"].$value = "{size.doc-base}";
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("a chain of 17 aliases is a theme.value fault, with each alias after its target", () => {
    const theme = readExample();
    const light = theme.modifiers.mode.contexts.light[0];
    // `color.text` keeps its value; each later token names the one before it, in file order.
    const chain = ["color", "chart"].flatMap((group) =>
      Object.keys(light[group])
        .filter((name) => name !== "$type")
        .map((name) => [group, name]),
    );
    const reordered: Json = { color: { $type: "color" }, chart: { $type: "color" } };
    chain.forEach(([group = "", name = ""], at) => {
      const [previousGroup, previousName] = chain[at - 1] ?? [];
      reordered[group][name] =
        at === 0 ? light.color.text : { $value: `{${previousGroup}.${previousName}}` };
    });
    theme.modifiers.mode.contexts.light[0] = reordered;
    expect(chain.length - 1).toBe(17);
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("an alias can name the default highlight when the theme has none", () => {
    const theme = readExample();
    for (const context of Object.values<Json>(theme.modifiers.mode.contexts))
      delete context[0].color.highlight;
    getBase(theme).diagram["group-fill"].$value = "{color.highlight}";
    const result = run(theme);
    expect(result.diagnostics).toEqual([]);
    expect(result.contexts?.light["diagram.group-fill"]).toEqual(
      result.contexts?.light["color.highlight"],
    );
  });

  test("an alias to a value outside the range of its token is a theme.value fault", () => {
    const theme = readExample();
    getBase(theme).size["doc-base"].$value = "{size.deck-title}";
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(problem?.pointer).toBe("/sets/base/sources/0/size/doc-base");
  });

  test("an alias below the range of its token is a theme.value fault", () => {
    const theme = readExample();
    getBase(theme).size.radius = { $value: { value: 0, unit: "px" } };
    getBase(theme).size["doc-base"].$value = "{size.radius}";
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("a schema message names no key of the file", () => {
    const theme = readExample();
    getBase(theme)["\u202ex\n".repeat(40)] = {};
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(problem?.message).toBe("A value of the theme file is not allowed by the theme schema.");
  });

  test("a colour in another space keeps its components, and `none` stays", () => {
    const theme = readExample();
    theme.modifiers.mode.contexts.light[0].color.accent.$value = {
      colorSpace: "oklch",
      components: [0.5, 0.2, "none"],
      hex: "#2457c5",
    };
    const result = run(theme);
    expect(result.diagnostics).toEqual([]);
    expect(result.contexts?.light["color.accent"]).toMatchObject({
      colorSpace: "oklch",
      components: [0.5, 0.2, "none"],
    });
  });

  test("an srgb colour whose hex does not match its components is a theme.value fault", () => {
    const theme = readExample();
    theme.modifiers.mode.contexts.light[0].color.text.$value.hex = "#ff0000";
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("text below 4.5:1 on its background is a theme.contrast fault", () => {
    const theme = readExample();
    theme.modifiers.mode.contexts.light[0].color.text.$value = {
      colorSpace: "srgb",
      components: [0.8, 0.8, 0.8],
      hex: "#cccccc",
    };
    const result = run(theme);
    expect(result.diagnostics.map((diagnostic) => diagnostic.rule)).toContain("theme.contrast");
    expect(result.contexts).toBeUndefined();
  });

  test("bytes that are not UTF-8 or not JSON are a theme.value fault", () => {
    expect(validateTheme(new Uint8Array([0xff, 0xfe])).diagnostics[0]?.rule).toBe("theme.value");
    expect(validateTheme(new TextEncoder().encode("{")).diagnostics[0]?.rule).toBe("theme.value");
  });
});
