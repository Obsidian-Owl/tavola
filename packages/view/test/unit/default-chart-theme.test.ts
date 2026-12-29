import { DEFAULT_CHART_THEME } from "@tavola/chart";
import { validateTheme } from "@tavola/core";
import { expect, test } from "vitest";
import { compileTheme } from "../../src/theme/compile-theme.ts";
import { BUILT_IN_FILES } from "../../src/theme/pick-theme.ts";

test("the default chart theme holds the colours of the built-in tavola theme", () => {
  const bytes = new TextEncoder().encode(JSON.stringify(BUILT_IN_FILES.get("tavola")));
  const { contexts } = validateTheme(bytes);
  if (contexts === undefined) throw new Error("The built-in tavola theme fails its checks.");
  const { vegaLite } = compileTheme(contexts);
  for (const mode of ["light", "dark"] as const) {
    const compiled = vegaLite[mode];
    const fallback = DEFAULT_CHART_THEME[mode];
    expect({ ...fallback, font: "", title: { ...fallback.title, font: "" } }).toEqual({
      ...compiled,
      font: "",
      title: { ...compiled?.title, font: "" },
    });
  }
});
