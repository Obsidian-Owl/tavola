// The scene check of docs/spec/scene-format.md §3, with the scene row of pins §10. Throw-away.
import type { Scene } from "./scene.ts";

const LIMITS = { bytes: 1024 * 1024, nodes: 10000, depth: 32, pathCommands: 200000, textCharacters: 100000 };
const NODE_KEYS = new Set(["parent", "shape", "fill", "stroke", "opacity", "translate", "clip", "role", "key", "detail", "focusOrder"]);
const SHAPE_KEYS: Record<string, string[]> = {
  group: [], rect: ["x", "y", "width", "height", "radius"], circle: ["cx", "cy", "r"], line: ["x1", "y1", "x2", "y2"], path: ["commands"],
  text: ["x", "y", "content", "font", "size", "weight", "anchor", "baseline", "angle", "maxWidth"],
};
const COORD = 100000;

export function checkScene(scene: Scene): string[] {
  const problems: string[] = [];
  const json = JSON.stringify(scene);
  if (new TextEncoder().encode(json).length > LIMITS.bytes) problems.push("bytes");
  if (Object.keys(scene).some((k) => !["width", "height", "nodes", "details"].includes(k))) problems.push("scene key");
  if (scene.nodes.length > LIMITS.nodes) problems.push("nodes");
  const num = (v: unknown, what: string, lo = -COORD, hi = COORD) => {
    if (typeof v !== "number" || !Number.isFinite(v) || v < lo || v > hi) problems.push(`${what} ${String(v)}`);
  };
  num(scene.width, "width", 0); num(scene.height, "height", 0);
  let commands = 0, characters = 0;
  const depth: number[] = [];
  scene.nodes.forEach((n, i) => {
    for (const k of Object.keys(n)) if (!NODE_KEYS.has(k)) problems.push(`node key ${k}`);
    if (i === 0) { if (n.parent !== undefined || n.shape.kind !== "group") problems.push("root"); depth[0] = 1; }
    else {
      if (n.parent === undefined || n.parent >= i || scene.nodes[n.parent].shape.kind !== "group") problems.push(`parent of ${i}`);
      else depth[i] = depth[n.parent] + 1;
      if (depth[i] > LIMITS.depth) problems.push("depth");
    }
    const keys = SHAPE_KEYS[n.shape.kind];
    if (!keys) problems.push(`shape ${n.shape.kind}`);
    else for (const k of Object.keys(n.shape)) if (k !== "kind" && !keys.includes(k)) problems.push(`shape key ${k}`);
    num(n.opacity, "opacity", 0, 1);
    if (n.stroke) { num(n.stroke.width, "stroke width", 0, 20); if (n.stroke.dash.length > 4) problems.push("dash"); }
    for (const p of [n.fill, n.stroke?.paint]) {
      if (p?.kind === "color" && !p.rgba.every((c) => Number.isInteger(c) && c >= 0 && c <= 255)) problems.push("colour");
    }
    const s = n.shape;
    if (s.kind === "rect") { num(s.x, "x"); num(s.y, "y"); num(s.width, "w", 0); num(s.height, "h", 0); num(s.radius, "radius", 0); }
    if (s.kind === "circle") { num(s.cx, "cx"); num(s.cy, "cy"); num(s.r, "r", 0); }
    if (s.kind === "line") { num(s.x1, "x1"); num(s.y1, "y1"); num(s.x2, "x2"); num(s.y2, "y2"); }
    if (s.kind === "path") {
      commands += s.commands.length;
      for (const c of s.commands) {
        if ("to" in c) { num(c.to.x, "to"); num(c.to.y, "to"); }
        if (c.op === "cubicTo") { num(c.c1.x, "c1"); num(c.c1.y, "c1"); num(c.c2.x, "c2"); num(c.c2.y, "c2"); }
        if (c.op === "quadTo") { num(c.c.x, "c"); num(c.c.y, "c"); }
        if (c.op === "arcTo") { num(c.rx, "rx", 0); num(c.ry, "ry", 0); num(c.rotation, "rotation", -360, 360); }
      }
    }
    if (s.kind === "text") {
      characters += s.content.length;
      if (s.content.length > 500) problems.push("text content");
      num(s.size, "text size", 6, 96); num(s.angle, "angle", -90, 90); num(s.x, "tx"); num(s.y, "ty");
    }
  });
  if (commands > LIMITS.pathCommands) problems.push("path commands");
  if (characters > LIMITS.textCharacters) problems.push("text characters");
  return [...new Set(problems)];
}
