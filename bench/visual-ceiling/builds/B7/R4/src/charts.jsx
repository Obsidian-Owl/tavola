import { motion } from 'motion/react';
import { HOURS, fmt, clock } from './data.js';
import { useSize } from './hooks.js';

const Y0 = 3600, Y1 = 8000;

export function TrendChart({ range, live, regionNote }) {
  const [ref, [W, H]] = useSize();
  const small = W < 500, PL = 40, PR = 70, PT = 22, PB = 26;
  const yv = (v) => PT + (H - PT - PB) * (1 - (v - Y0) / (Y1 - Y0));
  let x0, x1, ticks, lab, pts = HOURS.map((h) => [h[0], h[1]]);
  if (range === '6h') { x0 = 12; x1 = 18; ticks = [12, 13, 14, 15, 16, 17, 18]; lab = (t) => `${t}:00`; pts = pts.filter((p) => p[0] >= 12); }
  else if (range === '24h') { x0 = 0; x1 = 24; ticks = [0, 3, 6, 9, 12, 15, 18, 21, 24].filter((t, i) => !small || i % 2 === 0); lab = (t) => `${t < 10 ? '0' : ''}${t}:00`; }
  else { x0 = -144; x1 = 24; ticks = [-144, -120, -96, -72, -48, -24, 0]; lab = (t) => (t === 0 ? 'Today' : `${t / 24}d`); }
  const xv = (t) => PL + (W - PL - PR) * (t - x0) / (x1 - x0);
  const all = [...pts, ...live.map((l) => [18 + l.t / 3600, l.v])];
  const line = all.map((p, i) => `${i ? 'L' : 'M'}${xv(p[0]).toFixed(1)} ${yv(p[1]).toFixed(1)}`).join('');
  const last = all[all.length - 1];
  const area = `${line}L${xv(last[0]).toFixed(1)} ${H - PB}L${xv(all[0][0]).toFixed(1)} ${H - PB}Z`;
  const grid = [];
  for (let g = 4000; g <= Y1; g += H < 200 ? 2000 : 1000) grid.push(g);
  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Network load by hour today${range === '7d' ? ', 7 days; earlier days have no data' : ''}. 00:00 4,820, 03:00 4,210, 06:00 5,390, 09:00 6,640, 12:00 6,980, 15:00 7,120, 18:00 7,320 MW. Now ${fmt(last[1])} MW.${regionNote ? ' Whole network.' : ''}`}>
        <defs>
          <linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart)" stopOpacity=".28" /><stop offset="1" stopColor="var(--chart)" stopOpacity="0" /></linearGradient>
          <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="var(--line2)" strokeWidth="1.5" /></pattern>
        </defs>
        {grid.map((g) => (<g key={g}><line className="gl" x1={PL} x2={W - PR + 8} y1={yv(g)} y2={yv(g)} /><text className="ax" x={PL - 8} y={yv(g) + 3.5} textAnchor="end">{g / 1000}k</text></g>))}
        {ticks.map((t) => <text key={t} className="ax" x={xv(t)} y={H - 8} textAnchor="middle">{lab(t)}</text>)}
        {range === '7d' && (<g><rect fill="url(#hatch)" x={xv(-144)} y={PT} width={xv(0) - xv(-144)} height={H - PT - PB} rx="4" /><text className="nd-t" x={(xv(-144) + xv(0)) / 2} y={(PT + H - PB) / 2} textAnchor="middle">No data in feed for earlier days</text></g>)}
        {range !== '6h' && <rect x={xv(18)} y={PT} width={xv(24) - xv(18)} height={H - PT - PB} fill="var(--panel2)" opacity=".7" />}
        <motion.path key={`a-${range}`} d={area} fill="url(#ag)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.6 }} />
        <motion.path key={`l-${range}`} className="ln" d={line} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: [0.4, 0, 0.2, 1] }} />
        <line x1={xv(18)} x2={xv(18)} y1={PT} y2={H - PB} stroke="var(--accent)" strokeDasharray="2 3" />
        {range !== '7d' && pts.map((p, i) => {
          if (p[0] === 18) return null;
          const pr = pts[i - 1], nx = pts[i + 1];
          const below = (!pr || p[1] < pr[1]) && nx && p[1] < nx[1];
          const first = i === 0 && range !== '6h';
          return (<g key={p[0]}><circle className="pt" cx={xv(p[0])} cy={yv(p[1])} r="3.2" />
            {(!small || i % 2 === 0) && <text className="vl" x={xv(p[0]) + (first ? 4 : 0)} y={yv(p[1]) + (below ? 19 : -11)} textAnchor={first ? 'start' : 'middle'}>{fmt(p[1])}</text>}</g>);
        })}
        <motion.g animate={{ x: xv(last[0]), y: yv(last[1]) }} initial={false} transition={{ type: 'spring', stiffness: 120, damping: 18 }}>
          <circle className="pt-last" r="5" /><circle r="10" fill="none" stroke="var(--chart)" strokeOpacity=".35" />
          <text className="vl" x="12" y="-2" style={{ fontSize: 13 }}>{fmt(last[1])}</text><text className="ax" x="12" y="12">MW · now</text>
        </motion.g>
      </svg>
    </div>
  );
}

export function LiveChart({ series, cap, label }) {
  const [ref, [W, H]] = useSize();
  const PL = 44, PR = 72, PT = 10, PB = 20;
  const tNow = series[series.length - 1].t;
  const x0 = Math.max(0, tNow - 120), x1 = Math.max(60, tNow);
  const vis = series.filter((p) => p.t >= x0);
  const alertV = cap ? cap * 0.9 : null;
  const vals = vis.map((p) => p.v).concat(alertV ? [alertV] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  const pad = Math.max((hi - lo) * 0.2, cap ? 12 : 40); lo -= pad; hi += pad;
  const xv = (t) => PL + (W - PL - PR) * (t - x0) / (x1 - x0);
  const yv = (v) => PT + (H - PT - PB) * (1 - (v - lo) / (hi - lo));
  const stepV = hi - lo > 400 ? 100 : hi - lo > 160 ? 50 : hi - lo > 60 ? 20 : 10;
  const grid = []; for (let v = Math.ceil(lo / stepV) * stepV; v <= hi; v += stepV) grid.push(v);
  const xt = []; for (let t = Math.ceil(x0 / 30) * 30; t <= x1; t += 30) xt.push(t);
  const pts = vis.map((p) => `${xv(p.t).toFixed(1)} ${yv(p.v).toFixed(1)}`);
  const last = vis[vis.length - 1], prev = vis[vis.length - 2];
  const hot = cap && Math.round((last.v / cap) * 100) > 90;
  const area = `M${pts.join('L')}L${xv(last.t).toFixed(1)} ${H - PB}L${xv(vis[0].t).toFixed(1)} ${H - PB}Z`;
  return (
    <div className="chart" ref={ref}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Live ${label} load since 18:00:00, now ${fmt(last.v)} MW`}>
        <defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--chart)" stopOpacity=".22" /><stop offset="1" stopColor="var(--chart)" stopOpacity="0" /></linearGradient></defs>
        {grid.map((v) => (<g key={v}><line className="gl" x1={PL} x2={W - PR + 6} y1={yv(v)} y2={yv(v)} /><text className="ax" x={PL - 6} y={yv(v) + 3.5} textAnchor="end">{fmt(v)}</text></g>))}
        {xt.map((t) => <text key={t} className="ax" x={xv(t)} y={H - 5} textAnchor="middle">{clock(t)}</text>)}
        {alertV && (<g><line className="al" x1={PL} x2={W - PR + 6} y1={yv(alertV)} y2={yv(alertV)} /><text className="ax al-t" x={W - PR + 10} y={yv(alertV) + 3.5}>90% line</text></g>)}
        <path d={area} fill="url(#lg)" />
        {pts.length > 2 && <path className="ln" d={`M${pts.slice(0, -1).join('L')}`} />}
        {prev && <motion.path key={last.t + label} className={`ln${hot ? ' hotln' : ''}`} d={`M${xv(prev.t).toFixed(1)} ${yv(prev.v).toFixed(1)}L${xv(last.t).toFixed(1)} ${yv(last.v).toFixed(1)}`} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: 'easeOut' }} />}
        <circle className={`pt-last${hot ? ' hotpt' : ''}`} cx={xv(last.t)} cy={yv(last.v)} r="4.5" />
        <circle className={`ping${hot ? ' hotpt' : ''}`} cx={xv(last.t)} cy={yv(last.v)} r="4.5" />
        <text className="vl" x={xv(last.t) + 10} y={yv(last.v) + 4} style={{ fontSize: 12.5 }}>{fmt(last.v)}</text>
      </svg>
    </div>
  );
}

export function Spark() {
  const p = HOURS.map((h) => `${(h[0] / 18 * 80 + 2).toFixed(1)},${(28 - (h[1] - 4000) / 3500 * 26).toFixed(1)}`).join(' ');
  return (<svg className="spark" viewBox="0 0 84 30" aria-hidden="true"><motion.polyline fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" points={p} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2, delay: 0.3 }} /></svg>);
}
