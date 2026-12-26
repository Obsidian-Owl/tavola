// The converter environment for a page with a DOM: computed styles and layout boxes.
import type { Environment, Style, TextLine } from "./convert.ts";

let canvas: CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | undefined;
export function parseColour(value: string): [number, number, number, number] | undefined {
  canvas ??= new OffscreenCanvas(1, 1).getContext("2d") as OffscreenCanvasRenderingContext2D;
  canvas.fillStyle = "#000001";
  canvas.fillStyle = value;
  const v = String(canvas.fillStyle);
  if (v === "#000001" && value.trim() !== "#000001") return undefined;
  if (v.startsWith("#")) return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 255];
  const m = /rgba?\(([^)]+)\)/.exec(v);
  if (!m) return undefined;
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return [p[0], p[1], p[2], Math.round((p.length > 3 ? p[3] : 1) * 255)];
}

export function makeDomEnvironment(svg: SVGSVGElement): Environment {
  const inverse = (svg.getScreenCTM() as DOMMatrix).inverse();
  const vb = svg.viewBox.baseVal;
  const styles = new Map<Element, Style>();
  const style = (el: Element): Style => {
    let s = styles.get(el);
    if (!s) { s = getComputedStyle(el) as unknown as Style; styles.set(el, s); }
    return s;
  };
  return {
    style,
    matrix: (el) => inverse.multiply((el as SVGGraphicsElement).getScreenCTM() as DOMMatrix),
    colour: parseColour,
    textLines(text) {
      const r = svg.getBoundingClientRect();
      const sx = vb.width / r.width, sy = vb.height / r.height;
      const rows = Array.from(text.children).filter((c) => c.tagName === "tspan");
      const out: TextLine[] = [];
      for (const part of rows.length ? rows : [text]) {
        const content = (part.textContent ?? "").replace(/\s+/g, " ").trim();
        const b = part.getBoundingClientRect();
        if (!content || (b.width === 0 && b.height === 0)) continue;
        out.push({ content, x: vb.x + (b.left - r.left) * sx, y: vb.y + (b.top - r.top) * sy, width: b.width * sx, height: b.height * sy, style: style(part) });
      }
      return out;
    },
  };
}
