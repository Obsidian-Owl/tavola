// Draws a scene on an OffscreenCanvas and encodes a PNG, in the Worker (O39: the C62 PNG fallback).
import type { Paint, PathCommand, Scene } from "../page/scene.ts";

const css = (p: Paint) => (p.kind === "color" ? `rgba(${p.rgba[0]},${p.rgba[1]},${p.rgba[2]},${p.rgba[3] / 255})` : p.kind === "role" ? "#000" : "");
const d = (cs: PathCommand[]) => cs.map((c) => {
  switch (c.op) {
    case "moveTo": return `M${c.to.x} ${c.to.y}`;
    case "lineTo": return `L${c.to.x} ${c.to.y}`;
    case "cubicTo": return `C${c.c1.x} ${c.c1.y} ${c.c2.x} ${c.c2.y} ${c.to.x} ${c.to.y}`;
    case "quadTo": return `Q${c.c.x} ${c.c.y} ${c.to.x} ${c.to.y}`;
    case "arcTo": return `A${c.rx} ${c.ry} ${c.rotation} ${c.large ? 1 : 0} ${c.sweep ? 1 : 0} ${c.to.x} ${c.to.y}`;
    default: return "Z";
  }
}).join("");

export async function drawPng(scene: Scene, scale = 2): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(Math.ceil(scene.width * scale), Math.ceil(scene.height * scale));
  const ctx = canvas.getContext("2d") as OffscreenCanvasRenderingContext2D;
  ctx.scale(scale, scale);
  for (const n of scene.nodes) {
    const s = n.shape;
    if (s.kind === "group") continue;
    ctx.globalAlpha = n.opacity;
    const fill = css(n.fill), stroke = n.stroke ? css(n.stroke.paint) : "";
    if (n.stroke) { ctx.lineWidth = n.stroke.width; ctx.setLineDash(n.stroke.dash); }
    if (s.kind === "text") {
      ctx.font = `${s.weight === "bold" ? 700 : s.weight === "semibold" ? 600 : 400} ${s.size}px ${s.font === "mono" ? "monospace" : "Arial, sans-serif"}`;
      ctx.textAlign = s.anchor === "middle" ? "center" : s.anchor === "end" ? "right" : "left";
      ctx.textBaseline = s.baseline === "middle" ? "middle" : s.baseline === "top" ? "top" : s.baseline === "bottom" ? "bottom" : "alphabetic";
      if (fill) { ctx.fillStyle = fill; ctx.fillText(s.content, s.x, s.y); }
      continue;
    }
    let path: Path2D;
    if (s.kind === "rect") { path = new Path2D(); path.roundRect(s.x, s.y, s.width, s.height, s.radius); }
    else if (s.kind === "circle") { path = new Path2D(); path.arc(s.cx, s.cy, s.r, 0, 2 * Math.PI); }
    else if (s.kind === "line") { path = new Path2D(`M${s.x1} ${s.y1}L${s.x2} ${s.y2}`); }
    else path = new Path2D(d(s.commands));
    if (fill && s.kind !== "line") { ctx.fillStyle = fill; ctx.fill(path); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(path); }
  }
  const blob = await canvas.convertToBlob({ type: "image/png" });
  return new Uint8Array(await blob.arrayBuffer());
}
