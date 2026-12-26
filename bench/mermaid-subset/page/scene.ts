// The scene types of docs/spec/scene-format.md §2, as the harness uses them.
export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; width: number; height: number; radius: number }
export type PathCommand =
  | { op: "moveTo"; to: Point }
  | { op: "lineTo"; to: Point }
  | { op: "cubicTo"; c1: Point; c2: Point; to: Point }
  | { op: "quadTo"; c: Point; to: Point }
  | { op: "arcTo"; rx: number; ry: number; rotation: number; large: boolean; sweep: boolean; to: Point }
  | { op: "close" };
export interface TextShape {
  x: number; y: number; content: string;
  font: "body" | "heading" | "mono"; size: number;
  weight: "regular" | "semibold" | "bold";
  anchor: "start" | "middle" | "end";
  baseline: "top" | "middle" | "alphabetic" | "bottom";
  angle: number; maxWidth?: number;
}
export type Shape =
  | { kind: "group" }
  | ({ kind: "rect" } & Rect)
  | { kind: "circle"; cx: number; cy: number; r: number }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number }
  | { kind: "path"; commands: PathCommand[] }
  | ({ kind: "text" } & TextShape);
export type Paint = { kind: "none" } | { kind: "role"; role: string } | { kind: "color"; rgba: [number, number, number, number] };
export interface Stroke { paint: Paint; width: number; dash: number[] }
export interface SceneNode {
  parent?: number; shape: Shape; fill: Paint; stroke?: Stroke; opacity: number;
  translate?: Point; clip?: Rect; role: "none" | "object" | "symbol";
  key?: string; detail?: number; focusOrder?: number;
}
export interface Detail { title: string; lines: { label: string; value: string }[] }
export interface Scene { width: number; height: number; nodes: SceneNode[]; details: Detail[] }
