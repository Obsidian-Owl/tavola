import { join } from "node:path";
import { REPO_ROOT } from "./names-fixture.ts";

/** The page entry of `@tavola/chart`: the chart compiler and the profile check (feature 033 plan §1). */
export const CHART_ENTRY: string = join(REPO_ROOT, "packages/chart/src/index.ts");

/** The Vega-Lite to Vega step of the frame bundle (feature 033 plan §1). */
export const VEGA_SPEC_ENTRY: string = join(
  REPO_ROOT,
  "packages/chart/src/frame/build-vega-spec.ts",
);

/** The scene check of `@tavola/view` (feature 033 FR-008). */
export const SCENE_CHECK_ENTRY: string = join(REPO_ROOT, "packages/view/src/chart/parse-scene.ts");

/** The chart fixtures of the browser tests, which the compiler tests read too. */
export const CHART_FIXTURES: string = join(REPO_ROOT, "packages/view/test/browser/fixtures/charts");
