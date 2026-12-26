// Prototype check of the Tavola Mermaid subset (docs/spec/mermaid-subset.md). Throw-away.
// FR-003: the "fit" reading ignores an absent id header, accTitle and accDescr; "strict" counts them.

export type Reading = "fit" | "strict";
export type Reason =
  | "type" | "front-matter" | "directive" | "style" | "link" | "feature" | "markup"
  | "syntax" | "limit" | "no-header" | "no-accessibility";

export interface CheckResult {
  passes: boolean;
  reasons: Reason[];
  details: string[]; // the first line of each reason, for the report
  counts: { nodes: number; edges: number; groups: number; depth: number; participants: number; messages: number };
}

// The mermaid block row of pins §10.
const LIMITS = { characters: 20000, nodes: 150, edges: 300, groups: 30, depth: 3, participants: 20, messages: 300, label: 200 };

const CSS_COLOURS = new Set(
  ("aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent").split(" "),
);

const SHAPE_NAMES = new Set(["rect", "rounded", "stadium", "subproc", "cyl", "circle", "diam", "hex", "doc", "docs", "das", "lin-cyl"]);
const SHAPES: [string, string][] = [
  ["([", "])"], ["[[", "]]"], ["[(", ")]"], ["((", "))"], ["{{", "}}"], ["[/", "/]"], ["[\\", "\\]"],
  ["[", "]"], ["(", ")"], [">", "]"], ["{", "}"],
];
const EDGES = ["<-->", "-.->", "-->", "---", "-.-", "==>", "===", "--o", "--x"];
const ARROWS = ["<<->>", "-->>", "->>", "--x", "--)", "-->", "-x", "-)", "->"];
const KEYWORDS = new Set(["end", "subgraph", "graph", "flowchart", "direction", "style", "classDef", "class", "click", "linkStyle"]);

class SyntaxFault extends Error {}

class Line {
  pos = 0;
  readonly s: string;
  constructor(s: string) { this.s = s; }
  get done() { return this.pos >= this.s.length; }
  peek(n = 1) { return this.s.slice(this.pos, this.pos + n); }
  skipSpace() { while (this.s[this.pos] === " " || this.s[this.pos] === "\t") this.pos++; }
  eat(t: string) { if (this.s.startsWith(t, this.pos)) { this.pos += t.length; return true; } return false; }
  expect(t: string) { if (!this.eat(t)) throw new SyntaxFault(`expected ${t}`); }
}

function isIdChar(c: string | undefined) { return !!c && /[A-Za-z0-9_]/.test(c); }

export function checkSubset(source: string, reading: Reading): CheckResult {
  const reasons = new Map<Reason, string>();
  const add = (r: Reason, line: string) => { if (!reasons.has(r)) reasons.set(r, line.trim().slice(0, 120)); };
  const counts = { nodes: 0, edges: 0, groups: 0, depth: 0, participants: 0, messages: 0 };
  const labels: string[] = [];

  if (source.length > LIMITS.characters) add("limit", `${source.length} characters`);
  let lines = source.split(/\r\n|\r|\n/);

  // Header: exactly ---, id: <id>, ---.
  let i = 0;
  while (i < lines.length && lines[i].trim() === "") i++;
  let header = false;
  if (lines[i]?.trim() === "---") {
    const end = lines.findIndex((l, k) => k > i && l.trim() === "---");
    const body = end > 0 ? lines.slice(i + 1, end) : [];
    if (end === i + 2 && /^id: [a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(body[0].trim())) header = true;
    else add("front-matter", body.join(" ") || "---");
    i = end > 0 ? end + 1 : lines.length;
  }
  lines = lines.slice(i);

  // Bans that the spec names, line by line, with their own reasons.
  for (const raw of lines) {
    const t = raw.trim();
    if (/%%\{/.test(t)) add("directive", t);
    if (/^(classDef|class|style|linkStyle)\s/.test(t) || /:::/.test(t) || /^rect\s/.test(t)) add("style", t);
    if (/^(click|href|call|link|links|properties|details)\s/.test(t)) add("link", t);
    if (/\b(img|icon):/.test(t) || /\banimate\b/.test(t) || /\b\w+@-/.test(t) || /^(participant|actor)\s+\S+@\{/.test(t)) add("feature", t);
    if (!t.startsWith("%%")) {
      const tags = t.match(/<\/?[A-Za-z][^>]*>/g) ?? [];
      if (tags.some((g) => !/^<br\s*\/?>$/i.test(g)) || t.includes("$$") || t.includes("`")) add("markup", t);
    }
  }

  // Grammar.
  const body = lines.map((l) => l.trim());
  let k = 0;
  while (k < body.length && (body[k] === "" || body[k].startsWith("%%"))) k++;
  const first = body[k] ?? "";
  let hasTitle = false;
  let hasDescr = false;
  const fault = (line: string) => add("syntax", line);

  const handleAcc = (t: string, at: number): number | undefined => {
    if (/^accTitle\s*:/.test(t)) { hasTitle = true; checkText(t.replace(/^accTitle\s*:/, ""), t); return at; }
    if (/^accDescr\s*:/.test(t)) { hasDescr = true; checkText(t.replace(/^accDescr\s*:/, ""), t); return at; }
    if (/^accDescr\s*\{\s*$/.test(t)) {
      hasDescr = true;
      let j = at + 1;
      while (j < body.length && body[j] !== "}") j++;
      if (j >= body.length) fault(t);
      return j;
    }
    return undefined;
  };
  function checkText(text: string, line: string) {
    if (text.includes("`")) add("markup", line);
  }
  function label(text: string, line: string) {
    const plain = text.replace(/<br\s*\/?>/gi, " ");
    labels.push(plain);
    if (plain.length > LIMITS.label) add("limit", `label of ${plain.length} characters`);
    checkText(text, line);
  }

  if (/^(flowchart|graph)(\s|$)/.test(first)) {
    if (!/^(flowchart|graph)[ \t]+(TB|TD|BT|LR|RL)$/.test(first)) fault(first);
    const nodes = new Set<string>();
    let depth = 0;
    const readLabel = (ln: Line, closer: string): string => {
      if (ln.peek() === '"') {
        ln.pos++;
        const end = ln.s.indexOf('"', ln.pos);
        if (end < 0) throw new SyntaxFault("open quote");
        const text = ln.s.slice(ln.pos, end);
        ln.pos = end + 1;
        return text;
      }
      const start = ln.pos;
      while (!ln.done && !"[](){}|\"".includes(ln.s[ln.pos])) ln.pos++;
      let text = ln.s.slice(start, ln.pos);
      if ((closer[0] === "/" || closer[0] === "\\") && text.endsWith(closer[0])) { text = text.slice(0, -1); ln.pos--; }
      return text;
    };
    const readNode = (ln: Line, line: string) => {
      const start = ln.pos;
      while (isIdChar(ln.s[ln.pos]) || (ln.s[ln.pos] === "-" && isIdChar(ln.s[ln.pos + 1]))) ln.pos++;
      const id = ln.s.slice(start, ln.pos);
      if (!id || KEYWORDS.has(id)) throw new SyntaxFault(`node id at ${start}`);
      nodes.add(id);
      if (ln.eat("@{")) {
        const end = ln.s.indexOf("}", ln.pos);
        const m = /^\s*shape:\s*([a-z-]+)\s*,\s*label:\s*"([^"]*)"\s*$/.exec(ln.s.slice(ln.pos, end));
        if (end < 0 || !m || !SHAPE_NAMES.has(m[1])) throw new SyntaxFault("shape object");
        label(m[2], line);
        ln.pos = end + 1;
        return;
      }
      for (const [open, close] of SHAPES) {
        if (ln.eat(open)) {
          const text = readLabel(ln, close);
          ln.expect(close);
          label(text, line);
          return;
        }
      }
    };
    const groupSize = (ln: Line, line: string) => {
      let n = 1;
      readNode(ln, line);
      for (;;) {
        const save = ln.pos;
        ln.skipSpace();
        if (!ln.eat("&")) { ln.pos = save; return n; }
        ln.skipSpace();
        readNode(ln, line);
        n++;
      }
    };
    for (let j = k + 1; j < body.length; j++) {
      const t = body[j];
      if (t === "" || t.startsWith("%%")) continue;
      const acc = handleAcc(t, j);
      if (acc !== undefined) { j = acc; continue; }
      if (/^(classDef|class|style|linkStyle|click|href|call)\s/.test(t)) continue; // already a ban reason
      if (/^direction[ \t]+(TB|TD|BT|LR|RL)$/.test(t)) continue;
      if (t === "end") { depth--; if (depth < 0) fault(t); continue; }
      if (/^subgraph(\s|$)/.test(t)) {
        const m = /^subgraph[ \t]+([A-Za-z0-9_](?:[A-Za-z0-9_]|-(?=[A-Za-z0-9_]))*)(?:[ \t]*\[(?:"([^"]*)"|([^\[\](){}|"]*))\])?$/.exec(t);
        if (!m) fault(t);
        else if (m[2] ?? m[3]) label(m[2] ?? m[3], t);
        depth++;
        counts.groups++;
        counts.depth = Math.max(counts.depth, depth);
        continue;
      }
      try {
        const ln = new Line(t);
        let left = groupSize(ln, t);
        ln.skipSpace();
        if (ln.done) continue; // a node statement
        let links = 0;
        while (!ln.done) {
          ln.skipSpace();
          const edge = EDGES.find((e) => ln.s.startsWith(e, ln.pos));
          if (!edge) throw new SyntaxFault(`edge at ${ln.pos}`);
          ln.pos += edge.length;
          if (ln.eat("|")) {
            const text = readLabel(ln, "|");
            ln.expect("|");
            label(text, t);
          }
          ln.skipSpace();
          const right = groupSize(ln, t);
          counts.edges += left * right;
          left = right;
          links++;
          ln.skipSpace();
        }
        if (links === 0) fault(t);
      } catch (e) {
        if (e instanceof SyntaxFault) fault(t);
        else throw e;
      }
    }
    if (depth !== 0) fault("subgraph without end");
    counts.nodes = nodes.size;
    if (counts.nodes > LIMITS.nodes) add("limit", `${counts.nodes} nodes`);
    if (counts.edges > LIMITS.edges) add("limit", `${counts.edges} edges`);
    if (counts.groups > LIMITS.groups) add("limit", `${counts.groups} groups`);
    if (counts.depth > LIMITS.depth) add("limit", `groups nested ${counts.depth} deep`);
  } else if (/^sequenceDiagram(\s|$)/.test(first)) {
    if (first !== "sequenceDiagram") fault(first);
    const actors = new Set<string>();
    const blocks: string[] = [];
    const actor = /[A-Za-z0-9_]+/.source;
    for (let j = k + 1; j < body.length; j++) {
      const t = body[j];
      if (t === "" || t.startsWith("%%")) continue;
      const acc = handleAcc(t, j);
      if (acc !== undefined) { j = acc; continue; }
      if (/^(rect|click|link|links|properties|details)\s/.test(t)) { if (/^rect\s/.test(t)) blocks.push("rect"); continue; }
      let m: RegExpExecArray | null;
      if ((m = new RegExp(`^(?:create[ \\t]+)?(?:participant|actor)[ \\t]+(${actor})(?:[ \\t]+as[ \\t]+(.*))?$`).exec(t))) {
        actors.add(m[1]);
        if (m[2] !== undefined) label(m[2], t);
        continue;
      }
      if ((m = new RegExp(`^destroy[ \\t]+(${actor})$`).exec(t))) continue;
      if ((m = /^box(?:[ \t]+(.*))?$/.exec(t))) {
        const first = (m[1] ?? "").trim().split(/\s+/)[0].toLowerCase();
        if (CSS_COLOURS.has(first) || /^(rgb|rgba|hsl|hsla)\(|^#/.test(first)) add("style", t);
        if (m[1]) label(m[1], t);
        blocks.push("box");
        continue;
      }
      if (t === "autonumber") continue;
      if ((m = new RegExp(`^(?:activate|deactivate)[ \\t]+(${actor})$`).exec(t))) { actors.add(m[1]); continue; }
      if ((m = new RegExp(`^Note[ \\t]+(?:(?:left of|right of)[ \\t]+(${actor})|over[ \\t]+(${actor})(?:[ \\t]*,[ \\t]*(${actor}))?)[ \\t]*:(.*)$`).exec(t))) {
        for (const a of [m[1], m[2], m[3]]) if (a) actors.add(a);
        label(m[4], t);
        continue;
      }
      if ((m = /^(loop|alt|opt|par|critical|break)(?:[ \t]+(.*))?$/.exec(t))) { blocks.push(m[1]); if (m[2]) label(m[2], t); continue; }
      if ((m = /^(else|and|option)(?:[ \t]+(.*))?$/.exec(t))) { if (m[2]) label(m[2], t); continue; }
      if (t === "end") { if (!blocks.pop()) fault(t); continue; }
      const msg = new RegExp(`^(${actor})[ \\t]*(${ARROWS.map((a) => a.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})[ \\t]*(?:[+-][ \\t]*)?(${actor})[ \\t]*:(.*)$`).exec(t);
      if (msg) {
        actors.add(msg[1]);
        actors.add(msg[3]);
        counts.messages++;
        label(msg[4], t);
        continue;
      }
      fault(t);
    }
    if (blocks.length) fault("block without end");
    counts.participants = actors.size;
    if (counts.participants > LIMITS.participants) add("limit", `${counts.participants} participants`);
    if (counts.messages > LIMITS.messages) add("limit", `${counts.messages} messages`);
  } else {
    add("type", first);
  }

  if (reading === "strict") {
    if (!header) add("no-header", "no id header");
    if (!hasTitle || !hasDescr) add("no-accessibility", "no accTitle or accDescr");
  }
  return { passes: reasons.size === 0, reasons: [...reasons.keys()], details: [...reasons.values()], counts };
}
