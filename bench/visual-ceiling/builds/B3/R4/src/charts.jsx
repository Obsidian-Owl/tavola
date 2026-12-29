import { useMemo, useState } from 'react';
import { motion, useInView } from 'motion/react';
import { useRef } from 'react';
import { annual, coastPath, decades, mapLabels, mapPath, monthsK, suburbs, trend, visits } from './data.js';
import { useMark, useStore, useWidth } from './store.jsx';

const ease = [0.2, 0.75, 0.2, 1];
const f1 = n => Math.round(n * 10) / 10;

function useReveal(amount = 0.25) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount });
  return [ref, inView];
}

/* ---------------- scrollytelling chart ---------------- */
export function ScrollyChart({ step }) {
  const [ref, W] = useWidth(760);
  const { heat } = useStore();
  const mark = useMark();
  const D = W > 520;
  const H = D ? Math.min(500, W * 0.66) : Math.max(300, W * 0.86);
  const m = D ? { l: 40, r: 20, t: 30, b: 54 } : { l: 28, r: 10, t: 24, b: 44 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const y = v => m.t + ih - (v / 32) * ih;
  const bw = iw / decades.length;
  const ax = yr => m.l + ((yr - 2016) / 10) * (iw - (D ? 40 : 20)) + (D ? 20 : 10);
  const fs = D ? 14 : 11;
  const showAnnual = step >= 4;
  const pts = annual.map(d => `${f1(ax(d.y))},${f1(y(d.v))}`).join(' L');
  const x1 = m.l + bw * 0.5;
  return (
    <div ref={ref} className="chart-box">
      <svg className="chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label="Hot nights per year: decade means from 1976 to 2026, then each year from 2016 to 2026 with a trend line.">
        <g className="grid">
          {[0, 10, 20, 30].map(g => (
            <g key={g}>
              <line x1={m.l} x2={W - m.r} y1={y(g)} y2={y(g)} className={g === 0 ? 'base' : ''} />
              <text x={m.l - 8} y={y(g) + 4} textAnchor="end" fontSize={fs - 1}>{g}</text>
            </g>
          ))}
        </g>
        <motion.g animate={{ opacity: showAnnual ? 0 : 1, y: showAnnual ? 28 : 0 }} transition={{ duration: 0.7, ease }}
          style={{ pointerEvents: showAnnual ? 'none' : 'auto' }}>
          {decades.map((d, i) => {
            const shown = i === 0 ? step >= 0 : i < 5 ? step >= 2 : step >= 3;
            const x = m.l + i * bw + bw * 0.14, w = bw * 0.72;
            const h = shown ? y(0) - y(d.v) : 0;
            return (
              <g key={d.k} className="mk" {...mark(d.k, [`${d.v} hot nights a year${i < 5 ? ' (mean)' : ''}`])}>
                <rect x={x} y={m.t} width={w} height={ih} fill="transparent" />
                <motion.rect x={x} width={w} rx={3} fill={heat(d.v)}
                  initial={false} animate={{ y: y(0) - h, height: h }}
                  transition={{ duration: 0.9, ease, delay: i < 5 && i > 0 ? (i - 1) * 0.12 : 0 }} />
                <motion.text className="val" x={x + w / 2} y={y(d.v) - 8} textAnchor="middle" fontSize={D ? 17 : 12}
                  initial={false} animate={{ opacity: shown ? 1 : 0 }} transition={{ duration: 0.4, delay: shown ? 0.4 + (i > 0 && i < 5 ? (i - 1) * 0.12 : 0) : 0 }}>{d.v}</motion.text>
                <text className="xl" x={x + w / 2} y={H - m.b + (D ? 24 : 18)} textAnchor="middle" fontSize={D ? fs - 1 : 9.5}>
                  {D ? d.k : d.k.replace('1996–2005', '1996–05')}
                </text>
              </g>
            );
          })}
          <motion.g className="annot" initial={false} animate={{ opacity: step >= 1 ? 1 : 0 }} transition={{ duration: 0.5 }}>
            <path d={`M${x1} ${y(3.1) - (D ? 30 : 22)} V${y(13)} H${x1 + (D ? 26 : 12)}`} />
            <text x={x1 + (D ? 32 : 16)} y={y(13) - (D ? 4 : 2)} fontSize={fs}>
              <tspan className="b">1976–85: 3.1</tspan>
              <tspan x={x1 + (D ? 32 : 16)} dy={fs + 3}>hot nights a year</tspan>
            </text>
          </motion.g>
          <motion.g className="annot" initial={false} animate={{ opacity: step >= 3 ? 1 : 0 }} transition={{ duration: 0.5, delay: step >= 3 ? 0.6 : 0 }}>
            <text x={m.l + 5 * bw - 6} y={y(29) + (D ? 6 : 4)} textAnchor="end" fontSize={fs}>
              <tspan className="b">2026: 29</tspan>
              <tspan x={m.l + 5 * bw - 6} dy={fs + 3}>hot nights</tspan>
            </text>
          </motion.g>
        </motion.g>
        <motion.g initial={false} animate={{ opacity: showAnnual ? 1 : 0 }} transition={{ duration: 0.6 }}
          style={{ pointerEvents: showAnnual ? 'auto' : 'none' }}>
          {annual.map(d => (D || d.y % 2 === 0) && (
            <text key={d.y} className="xl" x={ax(d.y)} y={H - m.b + (D ? 24 : 18)} textAnchor="middle" fontSize={D ? fs - 1 : 9.5}>{d.y}</text>
          ))}
          <motion.path className="area" d={`M${f1(ax(2016))},${y(0)} L${pts} L${f1(ax(2026))},${y(0)} Z`}
            initial={false} animate={{ opacity: showAnnual ? 0.14 : 0 }} transition={{ duration: 0.8, delay: showAnnual ? 1 : 0 }} />
          <motion.path className="line" d={`M${pts}`} initial={false}
            animate={{ pathLength: showAnnual ? 1 : 0 }} transition={{ duration: 1.5, ease: [0.45, 0, 0.2, 1] }} />
          <motion.line className="trend" x1={ax(2016)} y1={y(trend.at(2016))} x2={ax(2026)} y2={y(trend.at(2026))}
            initial={false} animate={{ pathLength: step >= 5 ? 1 : 0, opacity: step >= 5 ? 1 : 0 }} transition={{ duration: 1.1, ease: [0.45, 0, 0.2, 1] }} />
          <motion.text className="trend-l" x={ax(2026) - 4} y={y(trend.at(2026)) + (D ? 26 : 20)} textAnchor="end" fontSize={fs - 1}
            initial={false} animate={{ opacity: step >= 5 ? 1 : 0 }} transition={{ delay: step >= 5 ? 0.8 : 0 }}>Trend</motion.text>
          {annual.map((d, i) => {
            const lab = [16, 28, 29].includes(d.v) || d.y === 2016;
            return (
              <g key={d.y} className="mk pt" {...mark(String(d.y), [`${d.v} hot nights`])}>
                <circle cx={ax(d.y)} cy={y(d.v)} r={D ? 18 : 12} fill="transparent" />
                <motion.circle className="dot" cx={ax(d.y)} cy={y(d.v)} fill={heat(d.v)} initial={false}
                  animate={{ r: showAnnual ? (D ? 6 : 4.5) : 0 }} transition={{ delay: showAnnual ? 0.1 + i * 0.12 : 0, duration: 0.35 }} />
                {lab && <text className="val" x={ax(d.y)} y={y(d.v) + (d.v === 16 ? (D ? 26 : 20) : -(D ? 14 : 10))} textAnchor="middle" fontSize={D ? 15 : 11}>{d.v}</text>}
              </g>
            );
          })}
        </motion.g>
      </svg>
    </div>
  );
}

/* ---------------- stripes ---------------- */
export function Stripes() {
  const { heat } = useStore();
  const mark = useMark();
  const ys = useMemo(() => {
    const out = [];
    for (let yr = 1976; yr <= 2026; yr++) {
      const v = yr >= 2016 ? annual.find(d => d.y === yr).v : decades[Math.floor((yr - 1976) / 10)].v;
      out.push({ y: yr, v });
    }
    return out;
  }, []);
  return (
    <svg className="stripes" viewBox="0 0 1020 100" preserveAspectRatio="none" role="img"
      aria-label="Fifty-one stripes, one for each year from 1976 to 2026, coloured by hot nights. They run from pale to deep red.">
      {ys.map((d, i) => (
        <motion.rect key={d.y} x={i * 20} width={20.6} y={0} height={100} fill={heat(d.v)}
          style={{ transformOrigin: 'bottom', transformBox: 'fill-box' }}
          initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.2 + i * 0.012, duration: 0.7, ease }}
          {...mark(String(d.y), [d.y >= 2016 ? `${d.v} hot nights` : `decade mean, ${d.v} hot nights a year`])} />
      ))}
    </svg>
  );
}

/* ---------------- map ---------------- */
export function SuburbMap({ inView }) {
  const [ref, W] = useWidth(560);
  const { heat, hl, mode } = useStore();
  const mark = useMark();
  const k = 540 / Math.max(W, 1); // map units per px
  const fs = Math.max(12, Math.min(13, W / 40)) * k;
  return (
    <div ref={ref} className="chart-box">
      <svg className="chart map" viewBox="96 0 540 510" width="100%" role="img"
        aria-label="Map of Port Ferris suburbs shaded by hot nights in 2026. The inner suburbs are darkest; the coast is palest.">
        <defs>
          <pattern id="waves" width="24" height="12" patternUnits="userSpaceOnUse"><path d="M0 8 q6 -5 12 0 t12 0" className="wave" /></pattern>
        </defs>
        <rect className="sea" x="96" y="0" width="540" height="510" />
        <rect x="96" y="0" width="540" height="510" fill="url(#waves)" />
        <path className="coast-glow" d={coastPath} />
        {suburbs.map((s, i) => (
          <motion.path key={s.id} d={mapPath(s.id)} className="sub" data-s={s.id} fill={heat(s.nights)}
            initial={{ opacity: 0 }} animate={{ opacity: inView ? (hl && hl !== s.id ? 0.3 : 1) : 0 }}
            transition={{ duration: hl ? 0.2 : 0.6, delay: inView && !hl ? i * 0.07 : 0 }}
            style={{ stroke: hl === s.id ? 'var(--ink)' : 'var(--paper)', strokeWidth: hl === s.id ? 3 : 2 }}
            {...mark(s.name, [`${s.nights} hot nights`], s.id, { tooltip: false })} />
        ))}
        <text className="water-l" x={100} y={234} fontSize={12 * k}>Harbour</text>
        {suburbs.map(s => {
          const [x, y] = mapLabels[s.id];
          const parts = s.name.split(' ');
          const two = parts.length > 1;
          const light = mode === 'light' ? s.nights >= 27 : s.nights < 22;
          return (
            <g key={s.id} className="ml" style={{ opacity: hl && hl !== s.id ? 0.3 : 1 }} aria-hidden="true">
              <text x={x} y={y - (two ? fs * 0.6 : 0)} textAnchor="middle" fontSize={fs} fill={light ? '#fff8ec' : '#1c1915'}>
                {parts.map((p, i) => <tspan key={p} x={x} dy={i ? fs + 1 : 0}>{p}</tspan>)}
              </text>
              <text className="mlv" x={x} y={y + (two ? fs * 1.55 : fs + 4) + 2} textAnchor="middle" fontSize={fs + 3 * k} fill={light ? '#fff8ec' : '#1c1915'}>{s.nights}</text>
            </g>
          );
        })}
        <g className="compass" transform="translate(600,470)" aria-hidden="true">
          <path d="M0 -16 L5 0 L0 -4 L-5 0 Z" /><text y="16" textAnchor="middle" fontSize={11 * k}>N</text>
        </g>
      </svg>
    </div>
  );
}

/* ---------------- ranked bars with a sort switch ---------------- */
export function SuburbBars({ sortBy, inView }) {
  const [ref, W] = useWidth(520);
  const { heat, hl } = useStore();
  const mark = useMark();
  const D = W > 440;
  const rh = D ? 46 : 40, lw = D ? 118 : 100, top = 8;
  const H = top + suburbs.length * rh + 30;
  const max = sortBy === 'trees' ? 40 : 45;
  const x = v => lw + (v / max) * (W - lw - 40);
  const order = [...suburbs].sort((a, b) => (sortBy === 'trees' ? b.trees - a.trees : b.nights - a.nights));
  const ticks = [0, 10, 20, 30, 40];
  return (
    <div ref={ref} className="chart-box">
      <svg className="chart bars" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={sortBy === 'trees' ? 'Tree cover in 2026 by suburb.' : 'Hot nights in 2026 by suburb, ranked from Harbour Flats (41) to Cape Ross (12).'}>
        <g className="grid">
          {ticks.map(g => (
            <g key={g}>
              <motion.line initial={false} animate={{ x1: x(g), x2: x(g) }} y1={top} y2={H - 24} className={g === 0 ? 'base' : ''} />
              <motion.text initial={false} animate={{ x: x(g) }} y={H - 6} textAnchor="middle" fontSize={11.5}>{sortBy === 'trees' ? g + '%' : g}</motion.text>
            </g>
          ))}
        </g>
        {order.map((s, i) => {
          const v = sortBy === 'trees' ? s.trees : s.nights;
          const dim = hl && hl !== s.id;
          return (
            <motion.g key={s.id} className="bar" data-s={s.id} initial={false} animate={{ y: top + i * rh, opacity: dim ? 0.3 : 1 }}
              transition={{ y: { type: 'spring', stiffness: 160, damping: 22 }, opacity: { duration: 0.2 } }}
              {...mark(s.name, [`${s.nights} hot nights`, `${s.trees}% tree cover`], s.id, { tooltip: false })}>
              <rect x={0} y={0} width={W} height={rh} fill="transparent" />
              <text className="bl" x={lw - 12} y={rh / 2 + 5} textAnchor="end" fontSize={D ? 15 : 13.5}>{s.name}</text>
              <motion.rect x={x(0)} y={rh * 0.2} height={rh * 0.6} rx={3}
                fill={sortBy === 'trees' ? 'var(--leaf)' : heat(s.nights)}
                style={{ stroke: hl === s.id ? 'var(--ink)' : 'none', strokeWidth: 2 }}
                initial={{ width: 0 }} animate={{ width: inView ? x(v) - x(0) : 0 }}
                transition={{ duration: 0.8, ease, delay: inView ? i * 0.05 : 0 }} />
              <motion.text className="bv" initial={false} animate={{ x: inView ? x(v) + 8 : x(0) + 8, opacity: inView ? 1 : 0 }}
                transition={{ duration: 0.8, ease, delay: inView ? i * 0.05 : 0 }} y={rh / 2 + 5} fontSize={D ? 15 : 13.5}>
                {sortBy === 'trees' ? v + '%' : v}
              </motion.text>
            </motion.g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------------- scatter ---------------- */
const scLab = {
  'harbour-flats': [14, -8, 'start'], central: [14, 6, 'start'], millbrook: [14, 5, 'start'], eastgate: [14, 5, 'start'],
  northcliff: [14, 5, 'start'], 'sandy-point': [-14, -10, 'end'], 'cape-ross': [12, 22, 'start'],
};
export function Scatter() {
  const [ref, W] = useWidth(900);
  const [vref, inView] = useReveal(0.3);
  const { heat, hl } = useStore();
  const mark = useMark();
  const D = W > 520;
  const H = D ? Math.min(500, W * 0.52) : 340;
  const m = D ? { l: 56, r: 30, t: 30, b: 60 } : { l: 36, r: 16, t: 24, b: 50 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const x = v => m.l + (v / 45) * iw, y = v => m.t + ih - (v / 45) * ih;
  const fs = D ? 13 : 11;
  const act = suburbs.find(s => s.id === hl);
  return (
    <div ref={ref} className="chart-box">
      <svg ref={vref} className="chart scatter" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label="Scatter plot: tree cover against hot nights in 2026 for seven suburbs. Suburbs with more trees have fewer hot nights.">
        <g className="grid">
          {[0, 10, 20, 30, 40].map(g => (
            <g key={g}>
              <line x1={m.l} x2={W - m.r} y1={y(g)} y2={y(g)} className={g === 0 ? 'base' : ''} />
              <text x={m.l - 8} y={y(g) + 4} textAnchor="end" fontSize={fs}>{g}</text>
              <text x={x(g)} y={H - m.b + 20} textAnchor="middle" fontSize={fs}>{g}%</text>
            </g>
          ))}
          <text className="axt" x={W - m.r} y={H - 8} textAnchor="end" fontSize={fs}>Tree cover →</text>
          <text className="axt" x={m.l - (D ? 44 : 28)} y={m.t - 12} fontSize={fs}>↑ Hot nights, 2026</text>
        </g>
        {act && (
          <g className="cross" aria-hidden="true">
            <motion.line initial={{ opacity: 0 }} animate={{ opacity: 1 }} x1={x(act.trees)} x2={x(act.trees)} y1={y(act.nights)} y2={y(0)} />
            <motion.line initial={{ opacity: 0 }} animate={{ opacity: 1 }} x1={m.l} x2={x(act.trees)} y1={y(act.nights)} y2={y(act.nights)} />
            <text className="cross-l" x={x(act.trees)} y={y(0) - 6} textAnchor="middle" fontSize={fs}>{act.trees}%</text>
            <text className="cross-l" x={m.l + 4} y={y(act.nights) - 6} fontSize={fs}>{act.nights}</text>
          </g>
        )}
        {suburbs.map((s, i) => {
          const cx = x(s.trees), cy = y(s.nights);
          let [dx, dy, an] = scLab[s.id];
          if (!D) { dx *= 0.8; dy *= 0.8; }
          const on = hl === s.id;
          return (
            <g key={s.id} className="mk sp" data-s={s.id} {...mark(s.name, [`${s.trees}% tree cover`, `${s.nights} hot nights`], s.id)}>
              <circle cx={cx} cy={cy} r={D ? 22 : 16} fill="transparent" />
              <motion.circle cx={cx} cy={cy} r={D ? 18 : 13} fill="var(--ember2)" initial={false} animate={{ opacity: on ? 0.25 : 0 }} />
              <motion.circle className="dot" cx={cx} cy={cy} fill={heat(s.nights)} style={{ stroke: on ? 'var(--ink)' : 'var(--paper)' }}
                initial={{ r: 0 }} animate={{ r: inView ? (D ? 9 : 7) : 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14, delay: inView ? i * 0.08 : 0 }} />
              <motion.text className="spl" x={cx + dx} y={cy + dy} textAnchor={an} fontSize={D ? 14 : 11.5}
                initial={{ opacity: 0 }} animate={{ opacity: inView ? (hl && !on ? 0.35 : 1) : 0 }}
                transition={{ delay: hl ? 0 : 0.3 + i * 0.08 }}>{s.name}</motion.text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------------- visits ---------------- */
export function VisitsChart() {
  const [ref, W] = useWidth(620);
  const [vref, inView] = useReveal(0.4);
  const mark = useMark();
  const D = W > 480;
  const H = D ? Math.min(400, W * 0.62) : 300;
  const m = D ? { l: 52, r: 16, t: 34, b: 56 } : { l: 38, r: 8, t: 30, b: 50 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const y = v => m.t + ih - (v / 60) * ih;
  const bw = iw / 5;
  const fs = D ? 13 : 11;
  let step = `M${m.l} ${y(0)}`;
  visits.forEach((d, i) => { step += ` V${f1(y(d.v))} H${f1(m.l + (i + 1) * bw)}`; });
  return (
    <div ref={ref} className="chart-box">
      <svg ref={vref} className="chart visits-chart" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label="Hospital visits for heat, percent above normal, by nights in a row: 11, 23, 34, 46 and 55.">
        <g className="grid">
          {[0, 20, 40, 60].map(g => (
            <g key={g}>
              <line x1={m.l} x2={W - m.r} y1={y(g)} y2={y(g)} className={g === 0 ? 'base' : ''} />
              <text x={m.l - 8} y={y(g) + 4} textAnchor="end" fontSize={fs}>{g === 0 ? '0' : '+' + g + '%'}</text>
            </g>
          ))}
        </g>
        {visits.map((d, i) => {
          const x0 = m.l + i * bw + 3, w = bw - 6, hot = d.n === 4;
          const h = inView ? y(0) - y(d.v) : 0;
          return (
            <g key={d.n} className={'mk vb' + (hot ? ' hot' : '')} {...mark(`${d.n} night${d.n > 1 ? 's' : ''} in a row`, [`${d.v}% above normal`])}>
              <rect x={x0} y={m.t} width={w} height={ih} fill="transparent" />
              <motion.rect className="c" x={x0} width={w} rx={3} initial={false}
                animate={{ y: y(0) - h, height: h }} transition={{ duration: 0.7, ease, delay: i * 0.14 }} />
              <motion.text className="val" x={x0 + w / 2} y={y(d.v) - 10} textAnchor="middle" fontSize={D ? 17 : 13}
                initial={false} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: 0.4 + i * 0.14 }}>+{d.v}%</motion.text>
              <text className="xl" x={x0 + w / 2} y={H - m.b + 20} textAnchor="middle" fontSize={fs}>{d.n}</text>
            </g>
          );
        })}
        <motion.path className="stepline" d={step} initial={false} animate={{ pathLength: inView ? 1 : 0 }} transition={{ duration: 1.6, delay: 0.2 }} />
        <text className="axt" x={m.l + iw / 2} y={H - 8} textAnchor="middle" fontSize={fs}>Hot nights in a row</text>
      </svg>
    </div>
  );
}

/* ---------------- small multiples ---------------- */
export function Multiple({ sb }) {
  const [ref, W] = useWidth(300);
  const [vref, inView] = useReveal(0.4);
  const { heat } = useStore();
  const mark = useMark();
  const H = Math.round(Math.max(160, Math.min(210, W * 0.6)));
  const m = { l: 26, r: 6, t: 26, b: 28 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const y = v => m.t + ih - (v / 15) * ih, bw = iw / 4;
  const total = sb.v.reduce((a, b) => a + b, 0);
  return (
    <div ref={ref} className="chart-box">
      <svg ref={vref} className="chart mult" width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`${sb.name}: ${monthsK.map((k, i) => `${k} ${sb.v[i]}`).join(', ')} hot nights.`}>
        <g className="grid">
          {[0, 5, 10, 15].map(g => (
            <g key={g}>
              <line x1={m.l} x2={W - m.r} y1={y(g)} y2={y(g)} className={g === 0 ? 'base' : ''} />
              <text x={m.l - 6} y={y(g) + 4} textAnchor="end" fontSize={11}>{g}</text>
            </g>
          ))}
        </g>
        {sb.v.map((v, i) => {
          const x0 = m.l + i * bw + bw * 0.16, w = bw * 0.68;
          const h = inView ? y(0) - y(v) : 0;
          return (
            <g key={i} className="mk mb" {...mark(`${sb.name}, ${monthsK[i]}`, [`${v} hot nights`], sb.id)}>
              <rect x={m.l + i * bw} y={m.t} width={bw} height={ih} fill="transparent" />
              <motion.rect className="c" x={x0} width={w} rx={2.5} fill={heat(total)} initial={false}
                animate={{ y: y(0) - h, height: h }} transition={{ duration: 0.7, ease, delay: i * 0.1 }} />
              <motion.text className="val" x={x0 + w / 2} y={y(v) - 7} textAnchor="middle" fontSize={12}
                initial={false} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: 0.5 + i * 0.1 }}>{v}</motion.text>
              <text className="xl" x={x0 + w / 2} y={H - 9} textAnchor="middle" fontSize={11.5}>{monthsK[i]}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export { useReveal };
