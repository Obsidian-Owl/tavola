// The converter environment for a Worker: a small CSS cascade over Mermaid's <style>, attribute
// transforms, and text boxes from the shim's canvas measurement (part 6). Throw-away.
import { localMatrix, type Environment, type Style, type TextLine } from "../page/convert.ts";
import { parseColour } from "../page/env-dom.ts";
import { textRows } from "./shim.ts";

const PROPS = ["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-opacity", "fill-opacity", "opacity", "display", "visibility", "marker-start", "marker-end", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline"];
const INHERITED = new Set(["fill", "stroke", "stroke-width", "stroke-dasharray", "stroke-opacity", "fill-opacity", "visibility", "marker-start", "marker-end", "font-family", "font-size", "font-weight", "text-anchor", "dominant-baseline"]);
const DEFAULTS: Record<string, string> = { fill: "black", stroke: "none", "stroke-width": "1", opacity: "1", display: "inline", visibility: "visible", "font-size": "16px", "font-family": "Arial, sans-serif", "font-weight": "400" };

interface Rule { selectors: string; decls: [string, string, boolean][] }

function parseRules(css: string): Rule[] {
  const rules: Rule[] = [];
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  for (const [, sel, body] of clean.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
    const decls: [string, string, boolean][] = [];
    for (const d of body.split(";")) {
      const i = d.indexOf(":");
      if (i < 0) continue;
      const k = d.slice(0, i).trim().toLowerCase();
      let v = d.slice(i + 1).trim();
      const important = /!important$/.test(v);
      v = v.replace(/\s*!important$/, "");
      if (PROPS.includes(k)) decls.push([k, v, important]);
    }
    if (decls.length) rules.push({ selectors: sel.trim(), decls });
  }
  return rules;
}

export function makeWorkerEnvironment(svg: Element): Environment {
  const rules = parseRules(Array.from(svg.querySelectorAll("style")).map((s) => s.textContent ?? "").join("\n"));
  // Match each rule once, in source order, and keep its declarations for each element it matches.
  const matched = new Map<Element, [string, string, boolean][]>();
  for (const r of rules) {
    let hits: Element[] = [];
    try { hits = Array.from(svg.querySelectorAll(r.selectors)); } catch { hits = []; }
    if (svg.matches?.(r.selectors)) hits.unshift(svg);
    for (const h of hits) { const list = matched.get(h) ?? []; list.push(...r.decls); matched.set(h, list); }
  }
  const own = new Map<Element, Record<string, string>>();
  const ownOf = (el: Element) => {
    let o = own.get(el);
    if (o) return o;
    o = {};
    for (const p of PROPS) { const a = el.getAttribute(p); if (a) o[p] = a; }
    const important: Record<string, string> = {};
    for (const [k, v, imp] of matched.get(el) ?? []) { o[k] = v; if (imp) important[k] = v; }
    for (const d of (el.getAttribute("style") ?? "").split(";")) {
      const i = d.indexOf(":");
      if (i < 0) continue;
      const k = d.slice(0, i).trim().toLowerCase(), v = d.slice(i + 1).trim().replace(/\s*!important$/, "");
      if (PROPS.includes(k) && v) o[k] = v;
    }
    Object.assign(o, important);
    own.set(el, o);
    return o;
  };
  const valueOf = (el: Element, p: string, fallback: string): string => {
    for (let e: Element | null = el; e; e = e.parentElement) {
      const o = ownOf(e);
      if (o[p] && o[p] !== "inherit") return o[p];
      if (!INHERITED.has(p) || e === svg) break;
    }
    return fallback;
  };
  const cache = new Map<Element, Style>();
  const style = (el: Element): Style => {
    const hit = cache.get(el);
    if (hit) return hit;
    const values: Record<string, string> = {};
    for (const p of PROPS) {
      let v: string | undefined;
      for (let e: Element | null = el; e; e = e.parentElement) {
        const o = ownOf(e);
        if (o[p] && o[p] !== "inherit") { v = o[p]; break; }
        if (!INHERITED.has(p) || e === svg) break;
      }
      values[p] = v ?? DEFAULTS[p] ?? "";
    }
    const s = {
      fill: values.fill, stroke: values.stroke, strokeWidth: values["stroke-width"], strokeDasharray: values["stroke-dasharray"],
      strokeOpacity: values["stroke-opacity"], fillOpacity: values["fill-opacity"], opacity: values.opacity, display: values.display,
      visibility: values.visibility, markerStart: values["marker-start"], markerEnd: values["marker-end"],
      fontFamily: values["font-family"], fontSize: values["font-size"], fontWeight: values["font-weight"],
    };
    cache.set(el, s);
    return s;
  };
  const matrix = (el: Element) => {
    let m = new DOMMatrix();
    for (let e: Element | null = el; e && e !== svg; e = e.parentElement) m = localMatrix(e).multiply(m);
    return m;
  };
  return {
    style, matrix, colour: parseColour,
    textLines(text) {
      const m = matrix(text);
      return textRows(text, valueOf).map((r): TextLine => {
        const a = m.transformPoint(new DOMPoint(r.box.x, r.box.y));
        const b = m.transformPoint(new DOMPoint(r.box.x + r.box.width, r.box.y + r.box.height));
        return { content: r.content, x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y), style: style(r.part) };
      });
    },
  };
}
