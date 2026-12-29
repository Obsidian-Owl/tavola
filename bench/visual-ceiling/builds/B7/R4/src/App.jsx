import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { REGIONS, IDS, MAP, fmt, share, bucket, isAlert, clock, NET_CAP } from './data.js';
import { FEED_SEED, mulberry32, initialFeed, step, openOf, netOf } from './feed.js';
import { TrendChart, LiveChart, Spark } from './charts.jsx';
import Num from './Num.jsx';
import { useReducedMotion } from './hooks.js';

const ease = [0.2, 0.8, 0.2, 1];

/* ---------- feed hook: ticks every 2 s against elapsed time ---------- */
function useFeed() {
  const rng = useRef(mulberry32(FEED_SEED));
  const [paused, setPaused] = useState(false);
  const [feed, setFeed] = useState(() => {
    let f = initialFeed();
    const ff = +(new URLSearchParams(location.search).get('t') || 0); // review fast-forward
    while (f.k * 2 + 2 <= ff) f = step(f, rng.current);
    return f;
  });
  const kRef = useRef(feed.k); kRef.current = feed.k;
  const t0 = useRef(performance.now() - feed.k * 2000);
  useEffect(() => {
    if (paused) return undefined;
    t0.current = performance.now() - kRef.current * 2000;
    const id = setInterval(() => {
      const due = Math.floor((performance.now() - t0.current) / 2000);
      if (due > kRef.current) {
        setFeed((f) => { let g = f; let n = 0; while (g.k < due && n < 50) { g = step(g, rng.current); n++; } return g; });
      }
    }, 100);
    return () => clearInterval(id);
  }, [paused]);
  return [feed, paused, setPaused];
}

/* ---------- small pieces ---------- */
const Brand = () => (
  <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
    <g fill="var(--accent-bg)">{[[17, 6, 4.2], [9, 11, 3.4], [25, 11, 3.4], [6, 19, 2.6], [28, 19, 2.6], [12, 19, 3.8], [22, 19, 3.8], [17, 27, 4.4], [10, 27, 2.4], [24, 27, 2.4]].map(([x, y, r], i) => (
      <motion.circle key={i} cx={x} cy={y} r={r} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.05 * i, type: 'spring', stiffness: 300, damping: 14 }} style={{ transformOrigin: `${x}px ${y}px` }} />))}</g>
    <path d="M17 10 L17 32" stroke="var(--ink)" strokeWidth="1.4" opacity=".5" />
  </svg>
);
const Rich = ({ parts }) => parts.map(([t, b], i) => (b ? <b key={i}>{t}</b> : <span key={i}>{t}</span>));

function Seg({ label, items, value, onChange, className }) {
  return (
    <div className={`seg ${className}`} role="group" aria-label={label}>
      {items.map((it) => (
        <button key={it.id} aria-pressed={value === it.id} onClick={() => onChange(it.id)} className={it.alerting ? 'alerting' : ''}>
          {value === it.id && <motion.span layoutId={`pill-${className}`} className="seg-pill" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
          <span className="seg-t">{it.dot && <i className="dot" style={{ background: `var(--${it.dot})` }} />}{it.label}</span>
        </button>
      ))}
    </div>
  );
}

function Kpi({ title, hot, accent, children, sub, extra }) {
  return (
    <motion.article className={`kpi${hot ? ' hot' : ''}`} layout="position" variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }} transition={{ duration: 0.5, ease }}>
      {accent && <span className="accent" />}
      <h3>{title}</h3>
      <p className="v">{children}</p>
      {extra}
      <p className="sub">{sub}</p>
    </motion.article>
  );
}
function Delta({ now, before }) {
  if (before == null) return null;
  const d = ((now - before) / before) * 100;
  return <span className={`delta ${d >= 0 ? 'up' : 'down'}`}>{d >= 0 ? '▲' : '▼'} {Math.abs(d).toFixed(2)}%</span>;
}

/* ---------- panels ---------- */
function Kpis({ feed, filter, setDrill }) {
  const prev = feed.hist.length > 1 ? feed.hist[feed.hist.length - 2].loads : null;
  const L = feed.loads;
  let tiles;
  if (filter === 'all') {
    const net = netOf(L);
    let pi = 0; L.forEach((v, i) => { if (v > L[pi]) pi = i; });
    const counts = REGIONS.map((r) => [r.name, openOf(feed, r.id).length]);
    const tot = counts.reduce((a, c) => a + c[1], 0);
    const al = IDS.filter((id) => feed.alert[id]);
    tiles = [
      <Kpi key="net" title="Network load" accent extra={<Spark />} sub={<>whole network · <strong>7,320</strong> at 18:00<br />Today from <strong>4,820</strong> at 00:00</>}><b><Num value={Math.round(net)} /></b><small>MW</small><Delta now={net} before={prev && netOf(prev)} /></Kpi>,
      <Kpi key="peak" title="Highest load" sub={<><strong>{share(L[pi], REGIONS[pi].cap).toFixed(1)}%</strong> of {fmt(REGIONS[pi].cap)} MW capacity<br />Central 2,910 MW at 18:00</>}><span className="who">{REGIONS[pi].name}</span><b style={{ fontSize: 22 }}><Num value={Math.round(L[pi])} /></b><small>MW</small></Kpi>,
      <Kpi key="outs" title="Outages" sub={<>{counts.slice(0, 3).map(([n, c], i) => <span key={n}>{i ? ' · ' : ''}{n} <strong>{c}</strong></span>)}<br />{counts.slice(3).map(([n, c], i) => <span key={n}>{i ? ' · ' : ''}{n} <strong>{c}</strong></span>)}</>}><b><Num value={tot} /></b><small>open</small></Kpi>,
      <Kpi key="al" title="Regions on alert" hot={al.length > 0} sub={al.length ? <><strong className="alt">{al.map((id) => { const i = IDS.indexOf(id); return `${REGIONS[i].name} ${Math.round(share(L[i], REGIONS[i].cap))}%`; }).join(' · ')}</strong> above the 90% line<br />Alert line 90% of capacity</> : <>Alert line <strong>90%</strong> of capacity<br />Central reaches 91% at <strong>18:00:14</strong></>}><b><Num value={al.length} /></b><small>of 5</small></Kpi>,
      <Kpi key="ren" title="Top renewables share" sub={<>Coast <strong>63%</strong> · South <strong>52%</strong><br />North <strong>41%</strong> · Central <strong>28%</strong></>}><span className="who">Highlands</span><b style={{ fontSize: 22 }}>74%</b></Kpi>,
    ];
  } else {
    const i = IDS.indexOf(filter), r = REGIONS[i], p = share(L[i], r.cap), hot = isAlert(p);
    tiles = [
      <Kpi key="rl" title={`${r.name} load`} accent sub={<>of <strong>{fmt(r.cap)} MW</strong> capacity<br />{fmt(r.load)} MW at 18:00</>}><b><Num value={Math.round(L[i])} /></b><small>MW</small><Delta now={L[i]} before={prev && prev[i]} /></Kpi>,
      <Kpi key="rp" title="Load against capacity" hot={hot} sub={hot ? <strong className="alt">Alert: above the 90% line</strong> : <>Alert line <strong>90%</strong>{r.id === 'central' && <> · reaches <strong>91%</strong> at 18:00:14</>}</>}><b><Num value={p} dec={1} /></b><small>%</small></Kpi>,
      <Kpi key="rh" title="Headroom to alert line" sub={<>90% of capacity is <strong>{fmt(r.cap * 0.9)} MW</strong></>}><b><Num value={Math.round(r.cap * 0.9 - L[i])} /></b><small>MW</small></Kpi>,
      <Kpi key="ro" title="Outages" sub={<>{r.out} open at 18:00 · <button className="linkish" onClick={() => setDrill(r.id)}>show list</button></>}><b><Num value={openOf(feed, r.id).length} /></b><small>open</small></Kpi>,
      <Kpi key="rr" title="Renewables share" sub={<>Network high: <strong>Highlands 74%</strong></>}><b>{r.ren}</b><small>%</small></Kpi>,
    ];
  }
  return (
    <section className="kpis" aria-label="Key figures">
      <motion.div key={filter} className="kset" initial="hidden" animate="show" transition={{ staggerChildren: 0.05 }}>{tiles}</motion.div>
    </section>
  );
}

const LBL = { north: [-4, 10], central: [-2, 4], south: [0, 6], coast: [-8, 20], highlands: [10, 8] };
const OB = { north: [336, 116], central: [282, 186], south: [96, 318], coast: [358, 306], highlands: [62, 84] };
function MapPanel({ feed, filter, drill, setDrill }) {
  return (
    <section className="panel p-map" aria-labelledby="h-map">
      <div className="ph"><h2 id="h-map">Regions by load</h2><span className="meta">share of capacity · live</span></div>
      <div className="map">
        <svg viewBox="14 20 386 404" role="group" aria-label="Map of the five regions, coloured by load as a share of capacity">
          <defs><filter id="msh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="0" dy="6" stdDeviation="8" floodOpacity=".18" /></filter></defs>
          <g filter="url(#msh)">
            {REGIONS.map((r, i) => {
              const p = share(feed.loads[i], r.cap), m = MAP[r.id], o = LBL[r.id], c = openOf(feed, r.id).length;
              const x = m.c[0] + o[0], y = m.c[1] + o[1];
              const dim = filter !== 'all' && filter !== r.id && drill !== r.id;
              const cls = `rg rg-${r.id} ${bucket(p)}${dim ? ' dim' : ''}${filter === r.id ? ' sel' : ''}${drill === r.id ? ' drilled' : ''}${isAlert(p) ? ' alerting' : ''}`;
              return (
                <motion.g key={r.id} className={cls} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.08 * i, duration: 0.6, ease }} style={{ transformOrigin: `${m.c[0]}px ${m.c[1]}px` }}>
                  <a href={`#out-${r.id}`} onClick={(e) => { e.preventDefault(); setDrill(r.id); }} aria-label={`${r.name}: ${fmt(feed.loads[i])} MW, ${Math.round(p)}% of capacity, ${c} outages. Show outages.`}>
                    <path d={m.d} />
                    <text className="lb" x={x} y={y - 10} textAnchor="middle">{r.name}</text>
                    <text className="lp" x={x} y={y + 14} textAnchor="middle">{Math.round(p)}%</text>
                    <AnimatePresence>{c > 0 && (
                      <motion.g className="ob" key="ob" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} style={{ transformOrigin: `${OB[r.id][0]}px ${OB[r.id][1]}px` }}>
                        <circle cx={OB[r.id][0]} cy={OB[r.id][1]} r="12.5" />
                        <motion.text key={c} x={OB[r.id][0]} y={OB[r.id][1] + 4.6} textAnchor="middle" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{c}</motion.text>
                      </motion.g>)}</AnimatePresence>
                  </a>
                </motion.g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="legend" aria-label="Map colour key"><span><i style={{ background: 'var(--u1)' }} />&lt;75%</span><span><i style={{ background: 'var(--u2)' }} />75–85%</span><span><i style={{ background: 'var(--u3)' }} />85–90%</span><span><i style={{ background: 'var(--u4)' }} />&gt;90% alert</span></div>
    </section>
  );
}

function TrendPanel({ feed, filter, range }) {
  const live = feed.hist.map((h) => ({ t: h.t, v: netOf(h.loads) }));
  const i = IDS.indexOf(filter);
  const series = feed.hist.map((h) => ({ t: h.t, v: i < 0 ? netOf(h.loads) : h.loads[i] }));
  return (
    <section className="panel p-trend" aria-labelledby="h-trend">
      <div className="ph"><h2 id="h-trend">Network load</h2><span className="meta">{range === '6h' ? '12:00–18:00 today' : range === '24h' ? 'today, by hour' : '7 days · today only in feed'} · MW{filter !== 'all' && ' · whole network, not split by region'}</span></div>
      <div className="trend-wrap">
        <TrendChart range={range} live={live} regionNote={filter !== 'all'} />
        <div className="subh"><h3><span className="pill live mini"><i className="dot" /></span>{i < 0 ? 'Live · network' : `Live · ${REGIONS[i].name}`}</h3><span className="meta">last 2 min · tick 2 s · MW</span></div>
        <LiveChart series={series} cap={i < 0 ? null : REGIONS[i].cap} label={i < 0 ? 'network' : REGIONS[i].name} />
      </div>
    </section>
  );
}

function DrillPanel({ feed, filter, drill, setDrill }) {
  const id = drill || (filter !== 'all' ? filter : null);
  let body;
  if (!id) {
    const rows = REGIONS.map((r, i) => ({ r, i, c: openOf(feed, r.id).length })).sort((a, b) => b.c - a.c);
    const mx = Math.max(1, ...rows.map((o) => o.c)), tot = rows.reduce((a, o) => a + o.c, 0);
    body = (
      <motion.div key="ov" className="dv" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }}>
        <p className="note" style={{ marginBottom: 8 }}>Click a region on the map, gauges or table to see its outages.</p>
        <LayoutGroup><ol className="ov">{rows.map((o) => (
          <motion.li layout key={o.r.id} transition={{ duration: 0.4, ease }}><button onClick={() => setDrill(o.r.id)}>
            <span className="nm">{o.r.name}<span className="ovs">{share(feed.loads[o.i], o.r.cap).toFixed(1)}% load · {o.r.ren}% renewables</span></span>
            <span className="bar"><motion.i animate={{ width: `${(o.c / mx) * 100}%` }} initial={{ width: 0 }} transition={{ duration: 0.7, ease }} style={{ background: `var(--${o.c ? 'warn' : 'ok'})` }} /></span>
            <b>{o.c}</b></button></motion.li>))}</ol></LayoutGroup>
        <p className="note" style={{ marginTop: 'auto', paddingTop: 8 }}>{tot} open now · 11 at 18:00 · Coast had none at 18:00</p>
      </motion.div>);
  } else {
    const i = IDS.indexOf(id), r = REGIONS[i], op = openOf(feed, id), done = feed.outs[id].filter((o) => o.end);
    body = (
      <motion.div key={id} className="dv" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 8 }} transition={{ duration: 0.25 }}>
        <div className="dh"><span className="big"><Num value={op.length} /></span><span className="lbl"><strong>{r.name}</strong>{op.length === 1 ? 'outage' : 'outages'} open · {r.out} at 18:00</span>{drill && <button className="back" onClick={() => setDrill(null)}>All regions</button>}</div>
        {op.length || done.length ? (
          <ol className="olist"><AnimatePresence initial={true}>
            {[...op, ...done].map((o, n) => (
              <motion.li key={o.id} layout className={o.end ? 'ended' : ''} initial={{ opacity: 0, y: 8 }} animate={{ opacity: o.end ? 0.55 : 1, y: 0 }} transition={{ delay: 0.04 * n, duration: 0.3 }}>
                <span className="id">{o.id}</span><span>{r.name} outage</span><span className="tm">{o.end ? `ended ${clock(o.end)}` : o.start == null ? 'open at 18:00' : `since ${clock(o.start)}`}</span><span className="st">{o.end ? 'Ended' : 'Open'}</span>
              </motion.li>))}
          </AnimatePresence></ol>
        ) : (<div className="empty"><b>No outages</b>{r.name} is clear.</div>)}
        <p className="note" style={{ marginTop: 'auto', paddingTop: 8 }}>Load {fmt(feed.loads[i])} of {fmt(r.cap)} MW · {share(feed.loads[i], r.cap).toFixed(1)}% · renewables {r.ren}%</p>
      </motion.div>);
  }
  return (
    <section className="panel p-drill" aria-labelledby="h-drill">
      <div className="ph"><h2 id="h-drill">Outages</h2><span className="meta">live</span></div>
      <div className="drill" aria-live="polite"><AnimatePresence mode="wait" initial={false}>{body}</AnimatePresence></div>
    </section>
  );
}

function Gauges({ feed, filter, drill, setDrill }) {
  return (
    <section className="panel p-gauge" aria-labelledby="h-gauge">
      <div className="ph"><h2 id="h-gauge">Load against capacity</h2><span className="meta"><span className="tickkey" />alert line 90%</span></div>
      <ul className="gauges">{REGIONS.map((r, i) => {
        const p = share(feed.loads[i], r.cap), dim = filter !== 'all' && filter !== r.id && drill !== r.id;
        return (
          <li key={r.id} className={`g ${bucket(p)}${dim ? ' dim' : ''}`}>
            <button className="gname" onClick={() => setDrill(r.id)}>{r.name}</button>
            <span className="gv"><b><Num value={Math.round(feed.loads[i])} /></b> / {fmt(r.cap)} MW · <Num className="pc" value={p} dec={1} suffix="%" /></span>
            <div className="track" role="meter" aria-valuemin={0} aria-valuemax={r.cap} aria-valuenow={Math.round(feed.loads[i])} aria-label={`${r.name} load against capacity`}>
              <motion.span className="fill" initial={{ width: 0 }} animate={{ width: `${Math.min(100, p).toFixed(2)}%` }} transition={{ duration: 0.8, ease }} />
              <span className="tick" title="Alert line, 90%" />
            </div>
          </li>);
      })}</ul>
    </section>
  );
}

const COLS = [['region', 'Region'], ['load', 'Load MW'], ['cap', 'Capacity'], ['use', 'Used'], ['out', 'Outages'], ['ren', 'Renew.']];
function RowSpark({ hist, i, cap }) {
  const pts = hist.slice(-60).map((h) => h.loads[i] / cap * 100);
  if (pts.length < 2) return <svg className="rspark" viewBox="0 0 64 20" aria-hidden="true"><line x1="0" x2="64" y1="10" y2="10" className="gl" /></svg>;
  const mn = Math.min(...pts) - 0.4, mx = Math.max(...pts) + 0.4;
  const y = (v) => 18 - (v - mn) / (mx - mn) * 16, x = (k) => k / (pts.length - 1) * 62 + 1;
  const a = 90 >= mn && 90 <= mx;
  return (<svg className="rspark" viewBox="0 0 64 20" aria-hidden="true">{a && <line className="al" x1="0" x2="64" y1={y(90)} y2={y(90)} />}
    <polyline fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" points={pts.map((v, k) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(' ')} /></svg>);
}
function RegionTable({ feed, filter, drill, setDrill }) {
  const [sort, setSort] = useState({ key: 'load', dir: -1 });
  const val = (i, k) => { const r = REGIONS[i]; return k === 'region' ? r.name : k === 'load' ? feed.loads[i] : k === 'cap' ? r.cap : k === 'use' ? share(feed.loads[i], r.cap) : k === 'out' ? openOf(feed, r.id).length : r.ren; };
  const order = IDS.map((_, i) => i).sort((a, b) => { const x = val(a, sort.key), y = val(b, sort.key); return (typeof x === 'string' ? x.localeCompare(y) : x - y) * sort.dir; });
  const net = netOf(feed.loads);
  return (
    <section className="panel p-table" aria-labelledby="h-table">
      <div className="ph"><h2 id="h-table">Regions</h2><span className="meta">live · select a heading to sort</span></div>
      <table className="tbl"><caption className="sr">Regions, live. Select a column heading to sort.</caption>
        <thead><tr>{COLS.map(([k, l]) => { const on = sort.key === k; return (
          <th key={k} scope="col" aria-sort={on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
            <button className={`sort${on ? ' on' : ''}${on && sort.dir === 1 ? ' asc' : ''}`} onClick={() => setSort((s) => (s.key === k ? { key: k, dir: -s.dir } : { key: k, dir: k === 'region' ? 1 : -1 }))}>{l}</button></th>); })}<th scope="col" className="c-sp" title="Load share, last 2 minutes">2 min</th></tr></thead>
        <tbody>{order.map((i) => { const r = REGIONS[i], p = share(feed.loads[i], r.cap), dim = filter !== 'all' && filter !== r.id && drill !== r.id; return (
          <motion.tr layout key={r.id} transition={{ duration: 0.45, ease }} className={`${dim ? 'dim' : ''}${filter === r.id ? ' sel' : ''}${drill === r.id ? ' drilled' : ''}${isAlert(p) ? ' alerting' : ''}`}>
            <th scope="row"><button className="rowbtn" onClick={() => setDrill(r.id)}><i className="sw" style={{ background: `var(--${bucket(p)})` }} />{r.name}</button></th>
            <td><Num value={Math.round(feed.loads[i])} /></td><td>{fmt(r.cap)}</td><td className="c-use"><Num value={p} dec={1} suffix="%" /></td><td>{openOf(feed, r.id).length}</td><td>{r.ren}%</td><td className={`c-sp ${bucket(p)}`}><RowSpark hist={feed.hist} i={i} cap={r.cap} /></td>
          </motion.tr>); })}</tbody>
        <tfoot><tr><th scope="row">Network</th><td>{fmt(net)}</td><td>{fmt(NET_CAP)}</td><td>{(net / NET_CAP * 100).toFixed(1)}%</td><td>{IDS.reduce((a, id) => a + openOf(feed, id).length, 0)}</td><td>–</td><td className="c-sp" /></tr></tfoot>
      </table>
    </section>
  );
}

const TAG = { info: 'Info', st: 'Outage', en: 'Clear', al: 'Alert' };
function EventLog({ feed, filter }) {
  const items = feed.log.filter((l) => filter === 'all' || l.r === filter || l.r === 'all');
  return (
    <section className="panel p-log" aria-labelledby="h-log">
      <div className="ph"><h2 id="h-log">Event log</h2><span className="meta">newest first</span></div>
      <ol className="log" aria-live="polite"><AnimatePresence initial={false}>
        {items.map((l) => (
          <motion.li key={l.id} layout className={l.kind === 'al' ? 'al-row' : ''} initial={{ opacity: 0, y: -14, backgroundColor: l.kind === 'al' ? 'rgba(255,75,62,.32)' : 'rgba(242,194,48,.18)' }} animate={{ opacity: 1, y: 0, backgroundColor: l.kind === 'al' ? 'rgba(255,75,62,.10)' : 'rgba(242,194,48,0)' }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease, backgroundColor: { duration: 2.4 } }}>
            <time>{clock(l.t)}</time><span><span className={`tag ${l.kind === 'info' ? '' : l.kind}`}>{TAG[l.kind]}</span><Rich parts={l.text} /></span>
          </motion.li>))}
      </AnimatePresence></ol>
    </section>
  );
}

/* ---------- app ---------- */
export default function App() {
  const [feed, paused, setPaused] = useFeed();
  const [filter, setFilter] = useState('all');
  const [range, setRange] = useState('24h');
  const [drill, setDrillState] = useState(null);
  const setDrill = useCallback((id) => setDrillState(id || null), []);
  const reduce = useReducedMotion();
  const sec = feed.k * 2;
  const alerts = IDS.filter((id) => feed.alert[id]);
  useEffect(() => { window.WG = { feed, seed: FEED_SEED }; }, [feed]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return;
      const n = '012345'.indexOf(e.key);
      if (n >= 0) setFilter(n === 0 ? 'all' : IDS[n - 1]);
      else if (e.key === 'Escape') setDrill(null);
      else if (e.key === 'h') setRange('6h'); else if (e.key === 'd') setRange('24h'); else if (e.key === 'w') setRange('7d');
      else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); setPaused((p) => !p); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setDrill, setPaused]);
  return (
    <div className={`app${reduce ? ' reduce' : ''}`}>
      <header className="top">
        <div className="brand"><Brand /><div><p className="brand-name">Wattle Grid</p><h1>Network operations <span>· control room</span></h1></div></div>
        <AnimatePresence>{alerts.length > 0 && (
          <motion.div key="banner" className="banner" role="alert" initial={{ opacity: 0, y: -10, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }} transition={{ type: 'spring', stiffness: 380, damping: 22 }}>
            <span className="dot" /><b>Alert</b> {alerts.map((id) => { const i = IDS.indexOf(id); return `${REGIONS[i].name} ${Math.round(share(feed.loads[i], REGIONS[i].cap))}%`; }).join(' · ')}
          </motion.div>)}</AnimatePresence>
        <Seg label="Filter by region" className="seg-region" value={filter} onChange={setFilter}
          items={[{ id: 'all', label: 'All regions' }, ...REGIONS.map((r, i) => ({ id: r.id, label: r.name, dot: bucket(share(feed.loads[i], r.cap)), alerting: feed.alert[r.id] }))]} />
        <Seg label="Time range" className="seg-range" value={range} onChange={setRange} items={[{ id: '6h', label: '6 hours' }, { id: '24h', label: '24 hours' }, { id: '7d', label: '7 days' }]} />
        <div className="clock">
          <span className={`pill${paused ? '' : ' live'}`}><i className="dot" />{paused ? 'Paused' : 'Live'}</span>
          <time dateTime={clock(sec)}>{clock(sec).split('').map((ch, i) => (
            <span key={i} className="digit"><AnimatePresence mode="popLayout" initial={false}><motion.span key={ch + i} initial={{ y: '-60%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '60%', opacity: 0 }} transition={{ duration: 0.25 }}>{ch}</motion.span></AnimatePresence></span>))}</time>
          <button className="ctrl" aria-pressed={paused} onClick={() => setPaused((p) => !p)}>{paused ? 'Resume' : 'Pause'}</button>
        </div>
      </header>
      <Kpis feed={feed} filter={filter} setDrill={setDrill} />
      <MapPanel feed={feed} filter={filter} drill={drill} setDrill={setDrill} />
      <TrendPanel feed={feed} filter={filter} range={range} />
      <DrillPanel feed={feed} filter={filter} drill={drill} setDrill={setDrill} />
      <Gauges feed={feed} filter={filter} drill={drill} setDrill={setDrill} />
      <RegionTable feed={feed} filter={filter} drill={drill} setDrill={setDrill} />
      <EventLog feed={feed} filter={filter} />
      <footer className="foot">
        <span><b>Feed:</b> seeded simulation from the 18:00 snapshot. Every 2 s each region's load moves a step of −1% to +1%; every 20 s an outage may start or end.</span>
        <span><b>Rule:</b> above 90% of capacity shows an alert. Central reaches 91% at 18:00:14.</span>
        <span><b>Keys:</b> 0–5 region · H/D/W range · Esc close · Space pause</span>
        <span>All numbers made up.</span>
      </footer>
    </div>
  );
}
