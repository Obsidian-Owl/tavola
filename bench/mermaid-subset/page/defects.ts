// Counts the layout defects of FR-006 in a drawn flowchart SVG.
interface Box { left: number; top: number; right: number; bottom: number }
interface P { x: number; y: number }

export interface Defects { crossings: number; throughNode: number; throughGroup: number; total: number; edges: number; nodes: number; groups: number }

const rootBox = (el: Element, svg: SVGSVGElement): Box => {
  const r = el.getBoundingClientRect(), o = svg.getBoundingClientRect();
  return { left: r.left - o.left, top: r.top - o.top, right: r.right - o.left, bottom: r.bottom - o.top };
};
const grow = (b: Box, t: number): Box => ({ left: b.left - t, top: b.top - t, right: b.right + t, bottom: b.bottom + t });
const has = (b: Box, p: P) => p.x > b.left && p.x < b.right && p.y > b.top && p.y < b.bottom;
const centre = (b: Box): P => ({ x: (b.left + b.right) / 2, y: (b.top + b.bottom) / 2 });
const contains = (outer: Box, inner: Box) => inner.left >= outer.left && inner.right <= outer.right && inner.top >= outer.top && inner.bottom <= outer.bottom;

function samples(path: SVGGeometryElement, svg: SVGSVGElement, step = 4): P[] {
  const m = path.getScreenCTM() as DOMMatrix, o = svg.getBoundingClientRect();
  const len = path.getTotalLength();
  const out: P[] = [];
  for (let s = 0; s < len; s += step) { const p = path.getPointAtLength(s).matrixTransform(m); out.push({ x: p.x - o.left, y: p.y - o.top }); }
  const e = path.getPointAtLength(len).matrixTransform(m);
  out.push({ x: e.x - o.left, y: e.y - o.top });
  return out;
}

function intersect(a: P, b: P, c: P, d: P): P | undefined {
  const den = (b.x - a.x) * (d.y - c.y) - (b.y - a.y) * (d.x - c.x);
  if (den === 0) return undefined;
  const t = ((c.x - a.x) * (d.y - c.y) - (c.y - a.y) * (d.x - c.x)) / den;
  const u = ((c.x - a.x) * (b.y - a.y) - (c.y - a.y) * (b.x - a.x)) / den;
  if (t <= 0 || t >= 1 || u <= 0 || u >= 1) return undefined;
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}

export function countDefects(svg: SVGSVGElement): Defects {
  const nodes = Array.from(svg.querySelectorAll("g.node")).map((n) => rootBox(n, svg));
  const groups = Array.from(svg.querySelectorAll("g.cluster > rect")).map((r) => rootBox(r, svg));
  const edges = Array.from(svg.querySelectorAll("path.flowchart-link")).filter((e) => getComputedStyle(e).display !== "none")
    .map((e) => {
      const pts = samples(e as SVGGeometryElement, svg);
      const endOf = (p: P) => {
        let best = -1, dist = 8;
        nodes.forEach((b, i) => {
          const dx = Math.max(b.left - p.x, 0, p.x - b.right), dy = Math.max(b.top - p.y, 0, p.y - b.bottom);
          const d = Math.hypot(dx, dy);
          if (d <= dist) { dist = d; best = i; }
        });
        return best;
      };
      const ends = [endOf(pts[0]), endOf(pts[pts.length - 1])];
      const groupEnds = groups.map((g, i) => (ends.some((n) => n >= 0) ? -1 : i)).filter((i) => i >= 0 && [pts[0], pts[pts.length - 1]].some((p) => has(grow(groups[i], 8), p)));
      const box = pts.reduce((b, p) => ({ left: Math.min(b.left, p.x), top: Math.min(b.top, p.y), right: Math.max(b.right, p.x), bottom: Math.max(b.bottom, p.y) }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
      return { pts, ends, groupEnds, box };
    });

  let throughNode = 0, throughGroup = 0, crossings = 0;
  for (const e of edges) {
    nodes.forEach((n, i) => {
      if (e.ends.includes(i)) return;
      if (e.pts.some((p) => has(grow(n, -2), p))) throughNode++;
    });
    groups.forEach((g, i) => {
      if (e.groupEnds.includes(i)) return;
      const endInside = e.ends.some((n) => n >= 0 && contains(grow(g, 1), nodes[n]));
      if (endInside) return;
      if (e.pts.some((p) => has(grow(g, -2), p))) throughGroup++;
    });
  }
  const nodeZones = nodes.map((n) => grow(n, 2));
  // A grid of segments, so each segment meets only its neighbours.
  const CELL = 32;
  const grid = new Map<string, [number, number][]>(); // cell -> [edge, segment]
  edges.forEach((e, ei) => {
    for (let s = 1; s < e.pts.length; s++) {
      const a = e.pts[s - 1], b = e.pts[s];
      const seen = new Set<string>();
      for (const p of [a, b]) {
        const k = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`;
        if (seen.has(k)) continue;
        seen.add(k);
        const list = grid.get(k) ?? [];
        list.push([ei, s]);
        grid.set(k, list);
      }
    }
  });
  const found = new Map<string, P[]>();
  for (const list of grid.values()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        let [ea, sa] = list[i], [eb, sb] = list[j];
        if (ea === eb) continue;
        if (ea > eb) { [ea, eb] = [eb, ea]; [sa, sb] = [sb, sa]; }
        const a = edges[ea].pts, b = edges[eb].pts;
        const x = intersect(a[sa - 1], a[sa], b[sb - 1], b[sb]);
        if (!x || nodeZones.some((z) => has(z, x))) continue;
        const key = `${ea},${eb}`;
        const pts = found.get(key) ?? [];
        if (pts.some((f) => Math.hypot(f.x - x.x, f.y - x.y) < 4)) continue;
        pts.push(x);
        found.set(key, pts);
      }
    }
  }
  for (const pts of found.values()) crossings += pts.length;
  return { crossings, throughNode, throughGroup, total: crossings + throughNode + throughGroup, edges: edges.length, nodes: nodes.length, groups: groups.length };
}
void centre;
