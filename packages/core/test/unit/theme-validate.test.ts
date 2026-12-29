import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { getContrastRatio } from "../../src/theme/contrast.ts";
import { RANGES } from "../../src/theme/resolve-theme.ts";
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

/**
 * The example with `aliases` aliases in a row across the light `color` and `chart` tokens, in
 * file order: the first token keeps its value, and each next one names the one before it. The
 * chain ends at `last` when it is given; the tokens after the chain keep their values.
 */
function buildChain(aliases: number, last?: string): Json {
  const theme = readExample();
  const light = theme.modifiers.mode.contexts.light[0];
  const tokens = ["color", "chart"]
    .flatMap((group) =>
      Object.keys(light[group])
        .filter((name) => name !== "$type")
        .map((name) => `${group}.${name}`),
    )
    .filter((path) => path !== last);
  const chain = [
    ...tokens.slice(0, last === undefined ? aliases + 1 : aliases),
    ...(last === undefined ? [] : [last]),
  ];
  const reordered: Json = { color: { $type: "color" }, chart: { $type: "color" } };
  const read = (path: string): Json => {
    const [group = "", name = ""] = path.split(".");
    return light[group][name];
  };
  const write = (path: string, token: Json): void => {
    const [group = "", name = ""] = path.split(".");
    reordered[group][name] = token;
  };
  chain.forEach((path, at) =>
    write(path, at === 0 ? read(path) : { $value: `{${chain[at - 1]}}` }),
  );
  for (const path of tokens.filter((step) => !chain.includes(step))) write(path, read(path));
  theme.modifiers.mode.contexts.light[0] = reordered;
  expect(chain.length - 1).toBe(aliases);
  return theme;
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
    const theme = buildChain(17);
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("a chain of exactly 16 aliases resolves", () => {
    const result = run(buildChain(16));
    expect(result.diagnostics.filter((problem) => problem.rule === "theme.value")).toEqual([]);
  });

  test("a chain fault reached through a default points at a token that the theme writes", () => {
    // `diagram.edge` has the default `{color.text-muted}`: make `text-muted` end a 16-alias chain.
    const theme = buildChain(16, "color.text-muted");
    delete getBase(theme).diagram.edge;
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(problem?.pointer).not.toBe("");
  });

  test("a base colour with a wrong hex is a fault even when each context replaces it", () => {
    const theme = readExample();
    const base = getBase(theme);
    base.color ??= { $type: "color" };
    base.color.text = { $value: { colorSpace: "srgb", components: [0, 0, 0], hex: "#ffffff" } };
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(problem?.pointer).toBe("/sets/base/sources/0/color/text");
  });

  test("the alias ranges match the ranges of the theme schema", () => {
    const schema = JSON.parse(readFileSync(SCHEMA, "utf8")).$defs;
    const groups: Record<string, string> = {
      size: "sizeGroup",
      weight: "weightGroup",
      layout: "layoutGroup",
    };
    for (const [path, low, high] of RANGES) {
      const [group = "", name = ""] = path.split(".");
      const literal = schema[groups[group] ?? ""].properties[name].properties.$value.anyOf[1];
      const bounds = literal.properties?.value ?? literal;
      expect([
        path,
        bounds.minimum ?? bounds.exclusiveMinimum,
        bounds.maximum ?? Number.POSITIVE_INFINITY,
      ]).toEqual([path, low, high]);
    }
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

  test("an alias fault message does not quote the alias target", () => {
    const theme = readExample();
    const target = `color.${"a".repeat(300)}`;
    getBase(theme).diagram["node-fill"].$value = `{${target}}`;
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(problem?.message).not.toContain("aaaa");
    expect(problem?.message.length).toBeLessThan(120);
  });

  test("an alias at the asset size limit gives theme.value, not a throw", () => {
    const theme = readExample();
    // Many dots: the old pattern's repeated group ran out of stack on this input.
    getBase(theme).diagram["node-fill"].$value = `{color${".b".repeat(4_000_000)}}`;
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("a theme name at the asset size limit gives theme.value, not a throw", () => {
    const theme = readExample();
    theme.name = `a${"-a".repeat(4_000_000)}`;
    expect(run(theme).diagnostics[0]?.rule).toBe("theme.value");
  });

  test("a string of 4,096 characters passes the length check, and one more does not", () => {
    const theme = readExample();
    theme.description = "a".repeat(4096);
    expect(run(theme).diagnostics.map((problem) => problem.message)).not.toContain(
      "A string of the theme file is longer than 4,096 characters.",
    );
    theme.description = "a".repeat(4097);
    expect(run(theme).diagnostics[0]?.message).toBe(
      "A string of the theme file is longer than 4,096 characters.",
    );
  });

  test("a key longer than 4,096 characters gives the length fault", () => {
    const theme = readExample();
    getBase(theme)["k".repeat(4097)] = {};
    expect(run(theme).diagnostics[0]?.message).toBe(
      "A string of the theme file is longer than 4,096 characters.",
    );
  });

  test("band text below 4.5:1 near a quarter of the gradient is a theme.contrast fault", () => {
    const theme = readExample();
    const { color } = theme.modifiers.mode.contexts.light[0];
    // The stops give 4.81:1 and 11.28:1, the midpoint 4.95:1, and a quarter of the way 4.21:1.
    color["title-band"] = {
      $value: { colorSpace: "srgb", components: [0.8431, 0.0471, 0.8], hex: "#d70ccc" },
    };
    color["title-band-end"] = {
      $value: { colorSpace: "srgb", components: [0.2824, 0.851, 0.2549], hex: "#48d941" },
    };
    color["title-band-text"] = {
      $value: { colorSpace: "srgb", components: [0, 0, 0], hex: "#000000" },
    };
    const problems = run(theme).diagnostics;
    expect(problems.map((problem) => problem.rule)).toEqual(["theme.contrast"]);
    expect(problems[0]?.message).toMatch(/4\.[0-4]\d:1/);
  });

  test("band text below 4.5:1 inside the gradient is a theme.contrast fault", () => {
    const theme = readExample();
    const { color } = theme.modifiers.mode.contexts.light[0];
    // Each stop passes with black text, at 5.25:1 and 7.21:1; the sRGB midpoint is 3.31:1.
    color["title-band"] = { $value: { colorSpace: "srgb", components: [1, 0, 0], hex: "#ff0000" } };
    color["title-band-end"] = {
      $value: { colorSpace: "srgb", components: [0, 0.6902, 0], hex: "#00b000" },
    };
    color["title-band-text"] = {
      $value: { colorSpace: "srgb", components: [0, 0, 0], hex: "#000000" },
    };
    const problems = run(theme).diagnostics;
    expect(problems.map((problem) => problem.rule)).toEqual(["theme.contrast"]);
    expect(problems[0]?.message).toContain("`color.title-band to color.title-band-end`");
    expect(problems[0]?.message).toMatch(/3\.\d\d:1/);
  });

  test("a schema message names no key of the file", () => {
    const theme = readExample();
    getBase(theme)["\u202ex\n".repeat(40)] = {};
    const [problem] = run(theme).diagnostics;
    expect(problem?.rule).toBe("theme.value");
    expect(problem?.message).toBe("A value of the theme file is not allowed by the theme schema.");
  });

  test("a colour in another space resolves to its checked hex", () => {
    const theme = readExample();
    theme.modifiers.mode.contexts.light[0].color.accent.$value = {
      colorSpace: "oklch",
      components: [0.5, 0.2, "none"],
      hex: "#2457c5",
    };
    const result = run(theme);
    expect(result.diagnostics).toEqual([]);
    expect(result.contexts?.light["color.accent"]).toEqual({ type: "color", hex: "#2457c5" });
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
