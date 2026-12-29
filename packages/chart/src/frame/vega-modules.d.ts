// The Vega modules of the frame bundle ship no types. These are the parts that the frame uses.
declare module "vega-dataflow" {
  export const transforms: Record<string, unknown>;
}
declare module "vega-encode";
declare module "vega-transforms";
declare module "vega-view-transforms";
declare module "vega-parser" {
  export function parse(spec: unknown, config?: unknown, options?: { ast?: boolean }): unknown;
}
declare module "vega-scenegraph" {
  export const Marks: Record<string, { draw: unknown }>;
}
declare module "vega-view" {
  export interface SceneItem {
    [key: string]: unknown;
    items?: SceneRoot[];
    datum?: unknown;
  }
  export interface SceneRoot {
    marktype: string;
    role?: string;
    items: SceneItem[];
  }
  export class View {
    constructor(runtime: unknown, options: { expr: unknown; loader: unknown; renderer: "none" });
    runAsync(): Promise<View>;
    scenegraph(): { root: SceneRoot };
    origin(): [number, number];
    finalize(): View;
  }
}
