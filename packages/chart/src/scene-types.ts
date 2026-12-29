/* oxlint-disable id-length -- scene format §2 names the coordinates x and y */
/**
 * The types of Tavola scene 1.0 (scene format §2). The frame bundle writes a scene, and the view
 * checks it with its scene check before it draws anything.
 */

/** A colour role of scene format §2. */
export type ColorRole =
  | "color.text"
  | "color.text-muted"
  | "color.background"
  | "color.surface"
  | "color.border"
  | "color.accent"
  | `chart.category-${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}`;

/** Every colour role, for the scene check. */
export const COLOR_ROLES: readonly ColorRole[] = [
  "color.text",
  "color.text-muted",
  "color.background",
  "color.surface",
  "color.border",
  "color.accent",
  "chart.category-1",
  "chart.category-2",
  "chart.category-3",
  "chart.category-4",
  "chart.category-5",
  "chart.category-6",
  "chart.category-7",
  "chart.category-8",
];

/** The eight category roles, in order. */
export const CATEGORY_ROLES: readonly ColorRole[] = COLOR_ROLES.slice(6);

/** The scene limits of pins §10, for the frame that writes a scene and the check that reads it. */
export const SCENE_LIMITS: Readonly<
  Record<"bytes" | "nodes" | "depth" | "commands" | "text" | "content" | "coordinate", number>
> = {
  bytes: 1024 * 1024,
  nodes: 10_000,
  depth: 32,
  commands: 200_000,
  text: 100_000,
  content: 500,
  coordinate: 100_000,
};

export type Paint =
  | { kind: "none" }
  | { kind: "role"; role: ColorRole }
  | { kind: "color"; rgba: [number, number, number, number] };

export interface ScenePoint {
  x: number;
  y: number;
}

export interface SceneRect extends ScenePoint {
  width: number;
  height: number;
  radius: number;
}

export type PathCommand =
  | { op: "moveTo"; to: ScenePoint }
  | { op: "lineTo"; to: ScenePoint }
  | { op: "cubicTo"; c1: ScenePoint; c2: ScenePoint; to: ScenePoint }
  | { op: "quadTo"; c: ScenePoint; to: ScenePoint }
  // The radius keys are the SVG names that scene format §2 gives.
  | ({ op: "arcTo"; large: boolean; sweep: boolean; to: ScenePoint } & Record<
      "rx" | "ry" | "rotation",
      number
    >)
  | { op: "close" };

export interface TextShape extends ScenePoint {
  content: string;
  font: "body" | "heading" | "mono";
  size: number;
  weight: "regular" | "semibold" | "bold";
  anchor: "start" | "middle" | "end";
  baseline: "top" | "middle" | "alphabetic" | "bottom";
  angle: number;
  maxWidth?: number;
}

export type Shape =
  | { kind: "group" }
  | ({ kind: "rect" } & SceneRect)
  | ({ kind: "circle" } & Record<"cx" | "cy" | "r", number>)
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number }
  | { kind: "path"; commands: PathCommand[] }
  | ({ kind: "text" } & TextShape);

export interface Stroke {
  paint: Paint;
  width: number;
  dash: number[];
}

export interface SceneNode {
  parent?: number;
  shape: Shape;
  fill: Paint;
  stroke?: Stroke;
  opacity: number;
  translate?: ScenePoint;
  clip?: SceneRect;
  role: "none" | "object" | "symbol";
  key?: string;
  detail?: number;
  focusOrder?: number;
}

export interface SceneDetail {
  title: string;
  lines: { label: string; value: string }[];
}

export interface Scene {
  width: number;
  height: number;
  nodes: SceneNode[];
  details: SceneDetail[];
}
