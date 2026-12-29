// Generator for the B5 R2 and R3 single-file builds.
// Usage: node build.mjs R2|R3 <outfile>
// Fonts and KaTeX are read from ../../R4/node_modules at build time and inlined,
// so the output loads nothing from the network.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const NM = path.resolve(here, '../../R4/node_modules');
const require = createRequire(path.join(NM, 'x.js'));
const RUNG = process.argv[2] || 'R3';
const OUTFILE = process.argv[3] || path.resolve(here, '../index.html');
const R3 = RUNG === 'R3';

const b64 = (p) => fs.readFileSync(path.join(NM, p)).toString('base64');
const face = (family, file, extra = '') =>
  `@font-face{font-family:"${family}";src:url(data:font/woff2;base64,${b64(file)}) format("woff2");font-display:swap;${extra}}`;

// ---------------------------------------------------------------- data
const BUCKETS = ['1–2', '3–4', '5–8', '9+'];
const SERIES = [
  { key: 'bm25', name: 'BM25', vals: [0.641, 0.588, 0.522, 0.471], all: 0.561, shape: 'circle' },
  { key: 'densea', name: 'Dense A', vals: [0.583, 0.566, 0.579, 0.590], all: 0.578, shape: 'square' },
  { key: 'denseb', name: 'Dense B', vals: [0.569, 0.551, 0.584, 0.603], all: 0.575, shape: 'diamond' },
  { key: 'hybrid', name: 'Hybrid', vals: [0.668, 0.627, 0.611, 0.617], all: 0.633, shape: 'circle' },
];
const ALPHA = [
  [0, 0.578], [0.1, 0.604], [0.2, 0.621], [0.3, 0.631], [0.35, 0.633],
  [0.4, 0.632], [0.5, 0.624], [0.7, 0.601], [1.0, 0.561],
];
const f3 = (v) => v.toFixed(3);
const ord = (n) => ['1st', '2nd', '3rd', '4th'][n];

// ---------------------------------------------------------------- maths
let mathDisplay, mathInline, mathAlpha, mathKappa, mathCSS;
if (R3) {
  const katex = require('katex');
  const opt = { throwOnError: true, output: 'htmlAndMathml' };
  mathDisplay = katex.renderToString(String.raw`\mathrm{nDCG@10} = \frac{1}{Z}\sum_{i=1}^{10} \frac{2^{rel_i}-1}{\log_2(i+1)}`, { ...opt, displayMode: true });
  mathInline = katex.renderToString(String.raw`s = \alpha\, s_{\text{bm25}} + (1-\alpha)\, s_{\text{dense}}`, opt);
  mathAlpha = katex.renderToString(String.raw`\alpha = 0.35`, opt);
  mathKappa = katex.renderToString(String.raw`\kappa = 0.71`, opt);
  let css = fs.readFileSync(path.join(NM, 'katex/dist/katex.min.css'), 'utf8');
  css = css.replace(/@font-face\{[^}]*\}/g, '');
  const kf = (fam, file, w = 400, s = 'normal') =>
    face(fam, `katex/dist/fonts/${file}.woff2`, `font-weight:${w};font-style:${s};font-display:block;`);
  mathCSS = [
    kf('KaTeX_Main', 'KaTeX_Main-Regular'),
    kf('KaTeX_Main', 'KaTeX_Main-Italic', 400, 'italic'),
    kf('KaTeX_Math', 'KaTeX_Math-Italic', 400, 'italic'),
    kf('KaTeX_Size1', 'KaTeX_Size1-Regular'),
    kf('KaTeX_Size2', 'KaTeX_Size2-Regular'),
    css,
  ].join('\n');
} else {
  // R2: hand-written MathML, typeset by an inlined OpenType MATH font.
  mathDisplay = `<math display="block" class="eq-math"><mrow><mtext>nDCG@10</mtext><mo>=</mo><mfrac><mn>1</mn><mi>Z</mi></mfrac><munderover><mo>∑</mo><mrow><mi>i</mi><mo>=</mo><mn>1</mn></mrow><mn>10</mn></munderover><mfrac><mrow><msup><mn>2</mn><msub><mi>rel</mi><mi>i</mi></msub></msup><mo>−</mo><mn>1</mn></mrow><mrow><msub><mi>log</mi><mn>2</mn></msub><mo>⁡</mo><mo stretchy="false">(</mo><mi>i</mi><mo>+</mo><mn>1</mn><mo stretchy="false">)</mo></mrow></mfrac></mrow></math>`;
  mathInline = `<math><mrow><mi>s</mi><mo>=</mo><mi>α</mi><mspace width="0.1667em"/><msub><mi>s</mi><mtext>bm25</mtext></msub><mo>+</mo><mo stretchy="false">(</mo><mn>1</mn><mo>−</mo><mi>α</mi><mo stretchy="false">)</mo><mspace width="0.1667em"/><msub><mi>s</mi><mtext>dense</mtext></msub></mrow></math>`;
  mathAlpha = `<math><mi>α</mi><mo>=</mo><mn>0.35</mn></math>`;
  mathKappa = `<math><mi>κ</mi><mo>=</mo><mn>0.71</mn></math>`;
  mathCSS = face('STIX Two Math', '@fontsource/stix-two-math/files/stix-two-math-math-400-normal.woff2') +
    `math{font-family:"STIX Two Math",math;font-size:1.08em}math[display=block]{font-size:1.28em}`;
}

// ---------------------------------------------------------------- charts
function shapePath(shape, x, y, r) {
  if (shape === 'square') return `<rect x="${x - r * 0.9}" y="${y - r * 0.9}" width="${r * 1.8}" height="${r * 1.8}" rx="1"/>`;
  if (shape === 'diamond') return `<path d="M${x} ${y - r * 1.25}L${x + r * 1.25} ${y}L${x} ${y + r * 1.25}L${x - r * 1.25} ${y}Z"/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}"/>`;
}
const pct = (v, d) => ((v / d) * 100).toFixed(3) + '%';

function fig1(variant) {
  const wide = variant === 'wide';
  const W = wide ? 960 : 360, H = wide ? 500 : 400;
  const m = wide ? { l: 62, r: 132, t: 36, b: 64 } : { l: 44, r: 20, t: 26, b: 58 };
  const y0 = 0.45, y1 = 0.68;
  const sx = (i) => m.l + ((W - m.l - m.r) * (i + 0.5)) / BUCKETS.length;
  const sy = (v) => m.t + ((H - m.t - m.b) * (y1 - v)) / (y1 - y0);
  const fs1 = wide ? 13 : 11.5;
  let g = '';
  // grid
  for (let v = 0.45; v <= 0.6801; v += 0.05) {
    const y = sy(v);
    g += `<line class="grid" x1="${m.l}" x2="${W - m.r + (wide ? 8 : 0)}" y1="${y}" y2="${y}"/>`;
    g += `<text class="tick" x="${m.l - 10}" y="${y + 4}" text-anchor="end" font-size="${fs1}">${v.toFixed(2)}</text>`;
  }
  BUCKETS.forEach((b, i) => {
    g += `<line class="xtick" x1="${sx(i)}" x2="${sx(i)}" y1="${H - m.b}" y2="${H - m.b + 6}"/>`;
    g += `<text class="tick tick-x" x="${sx(i)}" y="${H - m.b + 24}" text-anchor="middle" font-size="${fs1 + 1}">${b}</text>`;
  });
  g += `<text class="axis-label" x="${(m.l + W - m.r) / 2}" y="${H - 12}" text-anchor="middle" font-size="${fs1}">Query length (words)</text>`;
  g += `<text class="axis-label" x="${m.l - (wide ? 52 : 36)}" y="${m.t - 14}" font-size="${fs1}">nDCG@10</text>`;
  // crossover band and annotation
  const a = SERIES[0].vals, d = SERIES[1].vals;
  const t = (a[1] - d[1]) / (a[1] - d[1] - (a[2] - d[2]));
  const cx = sx(1) + (sx(2) - sx(1)) * t;
  const cy = sy(a[1] + (a[2] - a[1]) * t);
  let cross = `<g class="cross">`;
  cross += `<rect class="cross-band" x="${sx(1) + 8}" y="${m.t}" width="${sx(2) - sx(1) - 16}" height="${H - m.t - m.b}" rx="6"/>`;
  cross += `<line class="cross-rule" x1="${cx}" x2="${cx}" y1="${m.t + 4}" y2="${H - m.b}"/>`;
  cross += `<circle class="cross-ring" cx="${cx}" cy="${cy}" r="${wide ? 11 : 8}"/>`;
  const ly = wide ? m.t + 20 : m.t + 12;
  if (wide) {
    cross += `<text class="cross-label" x="${cx + 12}" y="${ly}" font-size="13.5"><tspan font-weight="650">Crossover</tspan><tspan x="${cx + 12}" dy="18">BM25 and Dense A cross</tspan><tspan x="${cx + 12}" dy="18">between 4 and 5 words</tspan></text>`;
    cross += `<line class="cross-lead" x1="${cx}" x2="${cx}" y1="${ly + 44}" y2="${cy - 13}"/>`;
  } else {
    cross += `<text class="cross-label" x="${cx}" y="${ly}" text-anchor="middle" font-size="11.5"><tspan font-weight="650">Lines cross</tspan><tspan x="${cx}" dy="14">between 4 and 5 words</tspan></text>`;
  }
  cross += `</g>`;
  g += cross;
  // lines
  let pts = '';
  SERIES.forEach((s) => {
    const dpath = s.vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join('');
    g += `<g class="series s-${s.key}">`;
    g += `<path class="line" d="${dpath}" pathLength="1"/>`;
    s.vals.forEach((v, i) => (g += `<g class="mark">${shapePath(s.shape, sx(i), sy(v), s.key === 'hybrid' ? 5.5 : 4.5)}</g>`));
    if (wide) {
      const endY = { hybrid: -4, denseb: 2, densea: 8, bm25: 0 }[s.key];
      g += `<text class="end-label" x="${sx(3) + 16}" y="${sy(s.vals[3]) + 4.5 + endY}" font-size="13.5"><tspan font-weight="650">${s.name}</tspan> <tspan class="end-val">${f3(s.vals[3])}</tspan></text>`;
    }
    g += `</g>`;
    s.vals.forEach((v, i) => {
      const ranked = SERIES.map((q) => q.vals[i]).sort((p, q) => q - p);
      const rank = ranked.indexOf(v);
      const singles = SERIES.filter((q) => q.key !== 'hybrid').map((q) => q.vals[i]);
      const bestSingle = s.key !== 'hybrid' && v === Math.max(...singles);
      const id = `f1-${s.key}-${i}${wide ? '' : '-m'}`;
      const flip = sx(i) / W > 0.72 ? ' tip-l' : sx(i) / W < 0.2 ? ' tip-r' : '';
      pts += `<span class="pt s-${s.key}${flip}" id="${id}" tabindex="0" role="img" data-series="${s.key}" data-bucket="${BUCKETS[i]}" data-value="${f3(v)}" aria-label="${s.name}, ${BUCKETS[i]} words: nDCG@10 ${f3(v)}" style="left:${pct(sx(i), W)};top:${pct(sy(v), H)}"><span class="tip" aria-hidden="true"><span class="tip-k"><i class="sw"></i>${s.name}</span><span class="tip-v">${f3(v)}</span><span class="tip-m">nDCG@10 · ${BUCKETS[i]} words</span><span class="tip-m">${ord(rank)} of 4 at this length${bestSingle ? ' · best single model' : ''}</span></span></span>`;
    });
  });
  return `<div class="chart chart-${variant}" data-fig="1"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of nDCG@10 by query length for BM25, Dense A, Dense B and Hybrid. BM25 falls from 0.641 to 0.471 as queries get longer; the dense models rise; the BM25 and Dense A lines cross between 4 and 5 words. Hybrid is highest at every length.">${g}</svg><div class="pts">${pts}</div></div>`;
}

function fig2(variant) {
  const wide = variant === 'wide';
  const W = wide ? 960 : 360, H = wide ? 420 : 330;
  const m = wide ? { l: 62, r: 40, t: 40, b: 64 } : { l: 44, r: 18, t: 30, b: 58 };
  const y0 = 0.55, y1 = 0.652;
  const sx = (a) => m.l + (W - m.l - m.r) * a;
  const sy = (v) => m.t + ((H - m.t - m.b) * (y1 - v)) / (y1 - y0);
  const fs1 = wide ? 13 : 11.5;
  let g = `<defs><linearGradient id="f2fill-${variant}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" class="stop-a"/><stop offset="1" class="stop-b"/></linearGradient></defs>`;
  for (let v = 0.56; v <= 0.6401; v += 0.02) {
    const y = sy(v);
    g += `<line class="grid" x1="${m.l}" x2="${W - m.r}" y1="${y}" y2="${y}"/>`;
    g += `<text class="tick" x="${m.l - 10}" y="${y + 4}" text-anchor="end" font-size="${fs1}">${v.toFixed(2)}</text>`;
  }
  const xt = wide ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
  xt.forEach((a) => {
    g += `<line class="xtick" x1="${sx(a)}" x2="${sx(a)}" y1="${H - m.b}" y2="${H - m.b + 6}"/>`;
    g += `<text class="tick" x="${sx(a)}" y="${H - m.b + 22}" text-anchor="middle" font-size="${fs1}">${a.toFixed(1)}</text>`;
  });
  g += `<text class="axis-label" x="${(m.l + W - m.r) / 2}" y="${H - 14}" text-anchor="middle" font-size="${fs1}">α, the weight on BM25</text>`;
  g += `<text class="axis-hint" x="${m.l}" y="${H - 14}" font-size="${fs1 - 1}">← all dense</text>`;
  g += `<text class="axis-hint" x="${W - m.r}" y="${H - 14}" text-anchor="end" font-size="${fs1 - 1}">all BM25 →</text>`;
  g += `<text class="axis-label" x="${m.l - (wide ? 52 : 36)}" y="${m.t - 16}" font-size="${fs1}">nDCG@10</text>`;
  const line = ALPHA.map(([a, v], i) => `${i ? 'L' : 'M'}${sx(a).toFixed(1)} ${sy(v).toFixed(1)}`).join('');
  const area = `${line}L${sx(1)} ${H - m.b}L${sx(0)} ${H - m.b}Z`;
  g += `<path class="area" d="${area}" fill="url(#f2fill-${variant})"/>`;
  const [pa, pv] = ALPHA[4];
  g += `<line class="peak-rule" x1="${sx(pa)}" x2="${sx(pa)}" y1="${sy(pv) + 10}" y2="${H - m.b}"/>`;
  g += `<g class="series s-hybrid"><path class="line" d="${line}" pathLength="1"/>`;
  ALPHA.forEach(([a, v]) => (g += `<g class="mark">${shapePath('circle', sx(a), sy(v), a === pa ? 6 : 4)}</g>`));
  g += `</g>`;
  g += `<circle class="peak-ring" cx="${sx(pa)}" cy="${sy(pv)}" r="${wide ? 13 : 10}"/>`;
  if (wide) {
    g += `<text class="peak-label" x="${sx(pa) + 24}" y="${sy(pv) - 22}" font-size="14"><tspan font-weight="650">Peak 0.633</tspan><tspan class="peak-sub"> at α = 0.35</tspan></text>`;
  } else {
    g += `<text class="peak-label" x="${sx(pa) + 14}" y="${sy(pv) - 14}" font-size="12"><tspan font-weight="650">Peak 0.633</tspan><tspan class="peak-sub"> at α = 0.35</tspan></text>`;
  }
  let pts = '';
  ALPHA.forEach(([a, v], i) => {
    const peak = a === pa;
    const id = peak ? (wide ? 'f2-peak' : 'f2-peak-m') : `f2-a${i}${wide ? '' : '-m'}`;
    const flip = sx(a) / W > 0.72 ? ' tip-l' : sx(a) / W < 0.2 ? ' tip-r' : '';
    pts += `<span class="pt s-hybrid${peak ? ' is-peak' : ''}${flip}" id="${id}" tabindex="0" role="img" data-alpha="${a}" data-value="${f3(v)}" aria-label="α ${a}: hybrid nDCG@10 ${f3(v)}${peak ? ', the peak' : ''}" style="left:${pct(sx(a), W)};top:${pct(sy(v), H)}"><span class="tip" aria-hidden="true"><span class="tip-k"><i class="sw"></i>Hybrid · α = ${a}</span><span class="tip-v">${f3(v)}</span><span class="tip-m">${peak ? 'Peak nDCG@10' : 'nDCG@10'}${peak ? '' : ` · ${(v - pv).toFixed(3).replace('-', '−')} from peak`}</span></span></span>`;
  });
  return `<div class="chart chart-${variant}" data-fig="2"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart of hybrid nDCG@10 against alpha from 0 to 1. The curve rises from 0.578 at alpha 0 to a peak of 0.633 at alpha 0.35, then falls to 0.561 at alpha 1.">${g}</svg><div class="pts">${pts}</div></div>`;
}

function hero() {
  // Data-true motif: the BM25 and Dense A lines of Figure 1.
  const W = 420, H = 300, m = 34;
  const sx = (i) => m + ((W - 2 * m) * i) / 3;
  const sy = (v) => 40 + ((H - 80) * (0.66 - v)) / (0.66 - 0.46);
  const p = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i)} ${sy(v)}`).join('');
  const a = SERIES[0].vals, d = SERIES[1].vals;
  const t = (a[1] - d[1]) / (a[1] - d[1] - (a[2] - d[2]));
  const cx = sx(1) + (sx(2) - sx(1)) * t, cy = sy(a[1] + (a[2] - a[1]) * t);
  let s = `<svg class="hero-art" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
  for (let i = 0; i < 4; i++) s += `<line class="h-grid" x1="${sx(i)}" x2="${sx(i)}" y1="24" y2="${H - 30}"/><text class="h-tick" x="${sx(i)}" y="${H - 6}" text-anchor="middle">${BUCKETS[i]}</text>`;
  s += `<path class="h-line h-bm25" d="${p(a)}" pathLength="1"/><path class="h-line h-dense" d="${p(d)}" pathLength="1"/>`;
  s += `<circle class="h-x" cx="${cx}" cy="${cy}" r="16"/><circle class="h-dot" cx="${cx}" cy="${cy}" r="4"/>`;
  s += `<text class="h-lab h-lab-bm25" x="${sx(0) - 4}" y="${sy(a[0]) - 14}">BM25</text><text class="h-lab h-lab-dense" x="${sx(0) - 4}" y="${sy(d[0]) + 26}">Dense A</text>`;
  s += `</svg>`;
  return s;
}

function waffle() {
  let s = `<svg class="waffle" viewBox="0 0 240 60" role="img" aria-label="12 of every 100 queries were double-labelled.">`;
  for (let i = 0; i < 100; i++) {
    const c = Math.floor(i / 5), r = i % 5;
    s += `<rect class="${i < 12 ? 'w-on' : 'w-off'}" x="${c * 12 + 1}" y="${r * 12 + 1}" width="10" height="10" rx="2"/>`;
  }
  return s + `</svg>`;
}

// ---------------------------------------------------------------- table
function table() {
  const cols = [0, 1, 2, 3, 'all'];
  const val = (s, c) => (c === 'all' ? s.all : s.vals[c]);
  const best = cols.map((c) => Math.max(...SERIES.map((s) => val(s, c))));
  const bestSingle = cols.map((c) => Math.max(...SERIES.filter((s) => s.key !== 'hybrid').map((s) => val(s, c))));
  let rows = '';
  SERIES.forEach((s) => {
    rows += `<tr class="row-${s.key}"><th scope="row"><i class="sw s-${s.key}"></i>${s.name}</th>`;
    cols.forEach((c, j) => {
      const v = val(s, c);
      const cls = [c === 'all' ? 'col-all' : `col-${c}`];
      let inner = f3(v);
      if (v === best[j]) { cls.push('best'); inner = `<strong>${inner}</strong>`; }
      else if (v === bestSingle[j]) { cls.push('best-single'); }
      rows += `<td class="${cls.join(' ')}" data-col="${c}">${inner}${v === best[j] ? '<span class="vh"> (best in column)</span>' : v === bestSingle[j] ? '<span class="vh"> (best single model)</span>' : ''}</td>`;
    });
    rows += `</tr>`;
  });
  return `<figure class="tbl" id="table-1"><div class="tbl-scroll"><table>
<caption><span class="cap-n">Table 1.</span> nDCG@10 by query length in words. <span class="key"><span class="key-best">Bold</span> marks the best value in each column; <span class="key-single">underline</span> marks the best single model.</span></caption>
<thead><tr><th scope="col" rowspan="2" class="th-model">Model</th><th scope="colgroup" colspan="4" class="th-group">Words</th><th scope="col" rowspan="2" class="col-all th-all">All</th></tr>
<tr>${BUCKETS.map((b, i) => `<th scope="col" class="col-${i}" data-col="${i}">${b}</th>`).join('')}</tr></thead>
<tbody>${rows}</tbody></table></div></figure>`;
}

// ---------------------------------------------------------------- page
const fonts = [
  face('Source Serif', '@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-normal.woff2', 'font-weight:200 900;font-style:normal;'),
  face('Source Serif', '@fontsource-variable/source-serif-4/files/source-serif-4-latin-opsz-italic.woff2', 'font-weight:200 900;font-style:italic;'),
  face('Inter', '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2', 'font-weight:100 900;font-style:normal;'),
].join('\n');

const css = fs.readFileSync(path.join(here, 'style.css'), 'utf8');
const js = R3 ? fs.readFileSync(path.join(here, 'app.js'), 'utf8') : '';

const toggles = SERIES.map((s) =>
  `<label class="tog s-${s.key}"><input type="checkbox" id="tog-${s.key}" checked><i class="sw"></i><span>${s.name}</span></label>`).join('');

const html = `<!doctype html>
<html lang="en"${R3 ? ' data-theme="auto"' : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>Sparse retrieval beats dense retrieval on short technical queries · Tern Lab</title>
<meta name="description" content="R. Okafor and M. Lindqvist, Tern Lab. 30 November 2026.">
<style>
${fonts}
${mathCSS}
${css}
</style>
</head>
<body class="rung-${RUNG.toLowerCase()}">
<a class="skip" href="#main">Skip to the paper</a>
${R3 ? '<div class="progress" aria-hidden="true"><span></span></div>' : ''}
<header class="topbar">
  <a class="brand" href="#top" aria-label="Tern Lab, top of page"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 20 C 9 13, 13 12, 16 16 C 19 12, 23 13, 29 9" /><path d="M16 16 L 14 24" /></svg><span>Tern Lab</span></a>
  <span class="topbar-meta">Research paper<span class="tm-date"> · <time datetime="2026-11-30">30 November 2026</time></span></span>
  ${R3 ? '<button class="theme" type="button" aria-label="Colour theme: auto. Click to change." data-mode="auto"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path class="half" d="M12 4a8 8 0 0 1 0 16z"/></svg><span class="theme-label">Auto</span></button>' : ''}
</header>

<div class="page" id="top">
<header class="title-block">
  <div class="title-text">
    <p class="kicker">Research paper</p>
    <h1>Sparse retrieval beats dense retrieval on short technical queries</h1>
    <div class="byline">
      <p class="authors"><span class="au">R. Okafor</span><span class="amp"> and </span><span class="au">M. Lindqvist</span></p>
      <p class="affil">Tern Lab</p>
      <p class="date"><time datetime="2026-11-30">30 November 2026</time></p>
    </div>
  </div>
  <figure class="hero">${hero()}<figcaption>From Figure 1: BM25 falls, Dense A rises, and they cross between 4 and 5 words.</figcaption></figure>
</header>

<nav class="toc" aria-label="Contents">
  <details class="toc-box" open>
    <summary>Contents</summary>
    <ol>
      <li><a href="#abstract"><span class="n"></span>Abstract</a></li>
      <li><a href="#s1"><span class="n">1</span>Introduction</a></li>
      <li><a href="#s2"><span class="n">2</span>Method</a></li>
      <li><a href="#s3"><span class="n">3</span>Results</a>
        <ol class="sub"><li><a href="#table-1">Table 1</a></li><li><a href="#figure-1">Figure 1</a></li><li><a href="#figure-2">Figure 2</a></li></ol></li>
      <li><a href="#s4"><span class="n">4</span>Limits</a></li>
      <li><a href="#s5"><span class="n">5</span>Conclusion</a></li>
      <li><a href="#references"><span class="n"></span>References</a></li>
    </ol>
  </details>
</nav>

<main id="main" class="paper">
<section class="abstract" id="abstract" aria-labelledby="h-abs">
  <h2 id="h-abs">Abstract</h2>
  <p>We compare BM25 with two dense retrievers on 4,800 short technical queries.<sup class="sn-ref" id="snr-1"><a href="#fn-1" aria-label="Note 1">1</a></sup><span class="sidenote" id="sn-1"><sup>1</sup> All numbers are made up for this test.</span> BM25 wins on queries of four words or fewer, with nDCG@10 of 0.612 against 0.574. Dense retrieval wins on longer queries. A hybrid with weight 0.35 on BM25 beats both on every length.</p>
  <dl class="stats">
    <div><dt>Queries</dt><dd>4,800</dd></div>
    <div><dt>BM25 vs dense, ≤ 4 words</dt><dd>0.612 <span>vs</span> 0.574</dd></div>
    <div><dt>BM25 weight in the hybrid</dt><dd>0.35</dd></div>
    <div><dt>Hybrid, all queries</dt><dd>0.633</dd></div>
  </dl>
</section>

<section id="s1" aria-labelledby="h-s1">
  <h2 id="h-s1"><span class="secn">1</span>Introduction</h2>
  <p>Short queries name exact terms, such as error codes and function names. Dense models blur exact terms <a class="cite" id="cite-1" href="#ref-1" aria-label="Reference 1">[1]</a>.<span class="sidenote margin-ref"><span class="mr-n">[1]</span> Thakur et al., <cite>BEIR</cite>, 2021.</span> We ask where the crossover sits.</p>
</section>

<section id="s2" aria-labelledby="h-s2">
  <h2 id="h-s2"><span class="secn">2</span>Method</h2>
  <p>We score with nDCG at rank 10:</p>
  <div class="equation" id="eq-1">${mathDisplay}<span class="eq-n">(1)</span></div>
  <p>The hybrid score is ${mathInline}, with ${mathAlpha} chosen on a held-out set.</p>
</section>

<section id="s3" aria-labelledby="h-s3">
  <h2 id="h-s3"><span class="secn">3</span>Results</h2>
  ${table()}
  <p>Figure 1 plots nDCG@10 by query length for each model. The BM25 and Dense A lines cross between 4 and 5 words.</p>
  <figure class="fig wide" id="figure-1">
    <div class="fig-head">
      <p class="fig-title">nDCG@10 by query length</p>
      <fieldset class="toggles"><legend>Show series</legend>${toggles}</fieldset>
    </div>
    ${fig1('wide')}${fig1('narrow')}
    <figcaption><span class="cap-n">Figure 1.</span> nDCG@10 by query length for each model. The BM25 and Dense A lines cross between 4 and 5 words. Dense B scores best of the single models on 9+ words, at 0.603. Hover or focus a point for its value; use the switches to hide a series.</figcaption>
  </figure>
  <p>Figure 2 plots hybrid nDCG@10 against α from 0 to 1 in steps of 0.05. The peak is 0.633 at ${mathAlpha}. Values: 0 0.578, 0.1 0.604, 0.2 0.621, 0.3 0.631, 0.35 0.633, 0.4 0.632, 0.5 0.624, 0.7 0.601, 1.0 0.561.</p>
  <figure class="fig wide" id="figure-2">
    <div class="fig-head"><p class="fig-title">Hybrid nDCG@10 against α</p><p class="fig-note">Points are the reported values</p></div>
    ${fig2('wide')}${fig2('narrow')}
    <figcaption><span class="cap-n">Figure 2.</span> Hybrid nDCG@10 against α from 0 to 1. The peak is 0.633 at α = 0.35.</figcaption>
  </figure>
</section>

<section id="s4" aria-labelledby="h-s4">
  <h2 id="h-s4"><span class="secn">4</span>Limits</h2>
  <p>All queries are English. Relevance labels come from one annotator per query, with 12% double-labelled (${mathKappa}).<span class="sidenote waffle-note">${waffle()}<span class="w-cap"><b>12 in 100</b> queries double-labelled; agreement ${mathKappa}.</span></span></p>
</section>

<section id="s5" aria-labelledby="h-s5" class="conclusion">
  <h2 id="h-s5"><span class="secn">5</span>Conclusion</h2>
  <p class="pull">Keep BM25 in the loop.</p>
  <p>A hybrid at ${mathAlpha} is a safe default.</p>
</section>

<section id="references" class="refs" aria-labelledby="h-refs">
  <h2 id="h-refs">References</h2>
  <ol>
    <li id="ref-1"><span class="ref-n">[1]</span><span>Thakur et al., <cite>BEIR</cite>, 2021.</span> <a class="back" href="#cite-1" aria-label="Back to citation 1 in the text">↩ cited in §1</a></li>
    <li id="ref-2"><span class="ref-n">[2]</span><span>Robertson and Zaragoza, <cite>The Probabilistic Relevance Framework</cite>, 2009.</span></li>
  </ol>
  <p class="endnote" id="fn-1"><sup>1</sup> All numbers are made up for this test. <a class="back" href="#snr-1" aria-label="Back to note 1">↩</a></p>
</section>
</main>
<footer class="colophon"><p>R. Okafor and M. Lindqvist · Tern Lab · 30 November 2026</p></footer>
</div>
${R3 ? `<script>\n${js}\n</script>` : ''}
</body>
</html>
`;
fs.writeFileSync(OUTFILE, html);
console.log('wrote', OUTFILE, (html.length / 1024).toFixed(0) + ' KB');
