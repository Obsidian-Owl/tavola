import { useMemo, useState } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'motion/react';
import { BUCKETS, SERIES, ALPHA, PEAK_INDEX, f3, ORD } from './data.js';
import { useWidth } from './hooks.js';

const spring = { type: 'spring', stiffness: 170, damping: 24, mass: 0.9 };

function Mark({ shape, x, y, r, filled }) {
  const common = { className: filled ? 'mk mk-fill' : 'mk', initial: false, transition: spring };
  if (shape === 'square') return <motion.rect {...common} width={r * 1.8} height={r * 1.8} rx={1} animate={{ x: x - r * 0.9, y: y - r * 0.9 }} />;
  if (shape === 'diamond') {
    const s = r * 1.25;
    return <motion.path {...common} animate={{ d: `M${x} ${y - s}L${x + s} ${y}L${x} ${y + s}L${x - s} ${y}Z` }} />;
  }
  return <motion.circle {...common} r={r} animate={{ cx: x, cy: y }} />;
}

function niceDomain(vals) {
  if (!vals.length) return { lo: 0.45, hi: 0.7, step: 0.05 };
  const min = Math.min(...vals), max = Math.max(...vals);
  const step = max - min > 0.1 ? 0.05 : 0.02;
  const lo = Math.floor((min - step * 0.25) / step) * step;
  const hi = Math.ceil((max + step * 0.25) / step) * step;
  return { lo, hi, step };
}

function Tooltip({ x, y, w, children, id }) {
  const side = x > w * 0.72 ? 'l' : x < w * 0.22 ? 'r' : 'c';
  return (
    <motion.div
      key={id}
      className={`tip4 tip4-${side}`}
      style={{ left: x, top: y }}
      initial={{ opacity: 0, y: 8, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 4, scale: 0.98, transition: { duration: 0.12 } }}
      transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      role="status"
    >
      {children}
    </motion.div>
  );
}

// ------------------------------------------------------------------ Figure 1
export function Figure1({ visible, setVisible, bucket, setBucket }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null); // {s, i}
  const wide = w >= 620;
  const W = Math.max(w, 300), H = wide ? 470 : 380;
  const m = wide ? { l: 58, r: 128, t: 44, b: 62 } : { l: 42, r: 16, t: 36, b: 56 };
  const shown = SERIES.filter((s) => visible[s.key]);
  const { lo, hi, step } = useMemo(() => niceDomain(shown.flatMap((s) => s.vals)), [shown.map((s) => s.key).join()]);
  const sx = (i) => m.l + ((W - m.l - m.r) * (i + 0.5)) / BUCKETS.length;
  const sy = (v) => m.t + ((H - m.t - m.b) * (hi - v)) / (hi - lo);
  const ticks = [];
  for (let v = lo; v <= hi + 1e-9; v += step) ticks.push(+v.toFixed(3));
  const fs = wide ? 13 : 11.5;

  // crossover of BM25 and Dense A between 3–4 and 5–8
  const a = SERIES[0].vals, d = SERIES[1].vals;
  const t = (a[1] - d[1]) / (a[1] - d[1] - (a[2] - d[2]));
  const cx = sx(1) + (sx(2) - sx(1)) * t;
  const cy = sy(a[1] + (a[2] - a[1]) * t);
  const crossOn = visible.bm25 && visible.densea;

  // end labels with collision avoidance
  const ends = shown.map((s) => ({ s, y: sy(s.vals[3]) })).sort((p, q) => p.y - q.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 19) ends[k].y = ends[k - 1].y + 19;

  const focusBucket = hover ? hover.i : bucket;
  const hs = hover && SERIES.find((s) => s.key === hover.s);

  return (
    <div className="fig4">
      <div className="fig-head">
        <p className="fig-title">nDCG@10 by query length</p>
        <div className="toggles" role="group" aria-label="Show or hide series">
          {SERIES.map((s) => (
            <button key={s.key} type="button" className={`tog s-${s.key}`} aria-pressed={visible[s.key]}
              id={`tog-${s.key}`}
              onClick={() => setVisible((v) => ({ ...v, [s.key]: !v[s.key] }))}>
              <i className="sw" />{s.name}
            </button>
          ))}
        </div>
      </div>
      <div className="chart4" ref={ref} onPointerLeave={() => setHover(null)}>
        {w > 0 && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
            aria-label="Line chart of nDCG@10 by query length for BM25, Dense A, Dense B and Hybrid. The BM25 and Dense A lines cross between 4 and 5 words.">
            {focusBucket != null && (
              <motion.rect className="col-focus" initial={false} animate={{ x: sx(focusBucket) - (W - m.l - m.r) / 8 + 6 }}
                y={m.t - 8} width={(W - m.l - m.r) / 4 - 12} height={H - m.t - m.b + 8} rx={10} transition={spring} />
            )}
            <AnimatePresence initial={false}>
              {ticks.map((v) => (
                <motion.g key={v} initial={{ opacity: 0, y: sy(v) }} animate={{ opacity: 1, y: sy(v) }} exit={{ opacity: 0 }} transition={spring}>
                  <line className="grid" x1={m.l} x2={W - m.r + (wide ? 8 : 0)} y1={0} y2={0} />
                  <text className="tick" x={m.l - 10} y={4} textAnchor="end" fontSize={fs}>{v.toFixed(2)}</text>
                </motion.g>
              ))}
            </AnimatePresence>
            {BUCKETS.map((b, i) => (
              <g key={b}>
                <line className="xtick" x1={sx(i)} x2={sx(i)} y1={H - m.b} y2={H - m.b + 6} />
                <text className={`tick tick-x${focusBucket === i ? ' is-focus' : ''}`} x={sx(i)} y={H - m.b + 24} textAnchor="middle" fontSize={fs + 1}>{b}</text>
              </g>
            ))}
            <text className="axis-label" x={(m.l + W - m.r) / 2} y={H - 10} textAnchor="middle" fontSize={fs}>Query length (words)</text>
            <text className="axis-label" x={m.l - (wide ? 48 : 34)} y={m.t - 24} fontSize={fs}>nDCG@10</text>

            <motion.g className="cross" initial={false} animate={{ opacity: crossOn ? 1 : 0 }}>
              <motion.line className="cross-rule" initial={false} animate={{ x1: cx, x2: cx }} y1={m.t + 4} y2={H - m.b} transition={spring} />
              <motion.circle className="cross-ring" initial={false} animate={{ cx, cy }} r={wide ? 11 : 8} transition={spring} />
              {wide ? (
                <text className="cross-label" x={cx + 12} y={m.t + 18} fontSize={13.5}>
                  <tspan fontWeight={650}>Crossover</tspan>
                  <tspan x={cx + 12} dy={18}>BM25 and Dense A cross</tspan>
                  <tspan x={cx + 12} dy={18}>between 4 and 5 words</tspan>
                </text>
              ) : (
                <text className="cross-label" x={cx} y={m.t + 8} textAnchor="middle" fontSize={11.5}>
                  <tspan fontWeight={650}>Lines cross</tspan>
                  <tspan x={cx} dy={14}>between 4 and 5 words</tspan>
                </text>
              )}
            </motion.g>

            {SERIES.map((s, si) => {
              const dd = s.vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join('');
              const on = visible[s.key];
              const dim = hover && hover.s !== s.key;
              return (
                <motion.g key={s.key} className={`series s-${s.key}`} initial={false}
                  animate={{ opacity: on ? (dim ? 0.28 : 1) : 0 }} transition={{ duration: 0.3 }}
                  style={{ pointerEvents: on ? 'auto' : 'none' }}>
                  <motion.path className="line" initial={{ pathLength: 0, d: dd }} animate={{ pathLength: 1, d: dd }}
                    transition={{ pathLength: { duration: 1.3, delay: 0.15 + si * 0.12, ease: [0.65, 0, 0.35, 1] }, d: spring }} />
                  {s.vals.map((v, i) => <Mark key={i} shape={s.shape} x={sx(i)} y={sy(v)} r={s.key === 'hybrid' ? 5.5 : 4.5} filled={s.key === 'hybrid'} />)}
                </motion.g>
              );
            })}
            {wide && ends.map(({ s, y }) => (
              <motion.text key={s.key} className={`end-label s-${s.key}`} initial={false} animate={{ y: y + 4.5 }} transition={spring} x={sx(3) + 16} fontSize={13.5}>
                <tspan fontWeight={650}>{s.name}</tspan> <tspan className="end-val">{f3(s.vals[3])}</tspan>
              </motion.text>
            ))}
            {/* hit targets on top */}
            {SERIES.map((s) => visible[s.key] && s.vals.map((v, i) => (
              <circle key={s.key + i} id={`f1-${s.key}-${i}`} className={`hit s-${s.key}${hover && hover.s === s.key && hover.i === i ? ' is-on' : ''}`}
                data-series={s.key} data-bucket={BUCKETS[i]} cx={sx(i)} cy={sy(v)} r={13} tabIndex={0} role="img"
                aria-label={`${s.name}, ${BUCKETS[i]} words: nDCG@10 ${f3(v)}`}
                onPointerEnter={() => { setHover({ s: s.key, i }); }}
                onFocus={() => setHover({ s: s.key, i })} onBlur={() => setHover(null)}
                onClick={() => setBucket(i)} />
            )))}
          </svg>
        )}
        <AnimatePresence>
          {hover && hs && (
            <Tooltip id={hover.s + hover.i} x={sx(hover.i)} y={sy(hs.vals[hover.i])} w={W}>
              {(() => {
                const v = hs.vals[hover.i];
                const ranked = SERIES.map((q) => q.vals[hover.i]).sort((p, q) => q - p);
                const singles = SERIES.filter((q) => q.key !== 'hybrid').map((q) => q.vals[hover.i]);
                const best = hs.key !== 'hybrid' && v === Math.max(...singles);
                return (<>
                  <span className={`tip-k s-${hs.key}`}><i className="sw" />{hs.name}</span>
                  <span className="tip-v">{f3(v)}</span>
                  <span className="tip-m">nDCG@10 · {BUCKETS[hover.i]} words</span>
                  <span className="tip-m">{ORD[ranked.indexOf(v)]} of 4 at this length{best ? ' · best single model' : ''}</span>
                </>);
              })()}
            </Tooltip>
          )}
        </AnimatePresence>
      </div>
      <RankStrip bucket={focusBucket ?? 1} pinned={focusBucket != null} setBucket={setBucket} visible={visible} />
    </div>
  );
}

function RankStrip({ bucket, setBucket, visible, pinned }) {
  const rows = [...SERIES].sort((p, q) => q.vals[bucket] - p.vals[bucket]);
  const lo = 0.45, hi = 0.68;
  const pos = (v) => `${((v - lo) / (hi - lo)) * 100}%`;
  return (
    <div className="rank">
      <div className="rank-head">
        <p className="rank-title">Ranking at <b>{BUCKETS[bucket]}</b> words</p>
        <div className="seg" role="radiogroup" aria-label="Query length">
          {BUCKETS.map((b, i) => (
            <button key={b} type="button" role="radio" aria-checked={bucket === i} className={bucket === i ? (pinned ? 'on' : 'on soft') : ''} onClick={() => setBucket(i)}>
              {bucket === i && <motion.span layoutId="seg-pill" className="seg-pill" transition={spring} />}
              <span className="seg-t">{b}</span>
            </button>
          ))}
        </div>
      </div>
      <LayoutGroup>
        <ol className="rank-list">
          {rows.map((s, k) => (
            <motion.li key={s.key} layout transition={spring} className={`s-${s.key}${visible[s.key] ? '' : ' is-off'}`}>
              <span className="rk">{k + 1}</span>
              <span className="rn"><i className="sw" />{s.name}</span>
              <span className="track" aria-hidden="true"><span className="track-line" />
                <motion.span className="track-dot" initial={false} animate={{ left: pos(s.vals[bucket]) }} transition={spring} /></span>
              <span className="rv">{f3(s.vals[bucket])}</span>
            </motion.li>
          ))}
        </ol>
      </LayoutGroup>
      <p className="rank-axis" aria-hidden="true"><span>0.45</span><span>nDCG@10</span><span>0.68</span></p>
    </div>
  );
}

// ------------------------------------------------------------------ Figure 2
export function Figure2() {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const [sel, setSel] = useState(PEAK_INDEX);
  const wide = w >= 620;
  const W = Math.max(w, 300), H = wide ? 400 : 320;
  const m = wide ? { l: 58, r: 34, t: 40, b: 62 } : { l: 42, r: 16, t: 30, b: 56 };
  const y0 = 0.55, y1 = 0.652;
  const sx = (a) => m.l + (W - m.l - m.r) * a;
  const sy = (v) => m.t + ((H - m.t - m.b) * (y1 - v)) / (y1 - y0);
  const fs = wide ? 13 : 11.5;
  const line = ALPHA.map(([a, v], i) => `${i ? 'L' : 'M'}${sx(a).toFixed(1)} ${sy(v).toFixed(1)}`).join('');
  const area = `${line}L${sx(1)} ${H - m.b}L${sx(0)} ${H - m.b}Z`;
  const [pa, pv] = ALPHA[PEAK_INDEX];
  const xt = wide ? [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
  const yt = [0.56, 0.58, 0.6, 0.62, 0.64];
  const active = hover ?? sel;

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left;
    let best = 0, bd = Infinity;
    ALPHA.forEach(([a], i) => { const dd = Math.abs(sx(a) - x); if (dd < bd) { bd = dd; best = i; } });
    setHover(bd < W * 0.08 ? best : null);
  };

  const [aa, av] = ALPHA[active];
  return (
    <div className="fig4">
      <div className="fig-head"><p className="fig-title">Hybrid nDCG@10 against α</p><p className="fig-note">Points are the reported values</p></div>
      <div className="chart4" ref={ref} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {w > 0 && (
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img"
            aria-label="Line chart of hybrid nDCG@10 against alpha from 0 to 1. The peak is 0.633 at alpha 0.35.">
            <defs><linearGradient id="f2fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="stop-a" /><stop offset="1" className="stop-b" /></linearGradient></defs>
            {yt.map((v) => (
              <g key={v}><line className="grid" x1={m.l} x2={W - m.r} y1={sy(v)} y2={sy(v)} />
                <text className="tick" x={m.l - 10} y={sy(v) + 4} textAnchor="end" fontSize={fs}>{v.toFixed(2)}</text></g>
            ))}
            {xt.map((a) => (
              <g key={a}><line className="xtick" x1={sx(a)} x2={sx(a)} y1={H - m.b} y2={H - m.b + 6} />
                <text className="tick" x={sx(a)} y={H - m.b + 22} textAnchor="middle" fontSize={fs}>{a.toFixed(1)}</text></g>
            ))}
            <text className="axis-label" x={(m.l + W - m.r) / 2} y={H - 12} textAnchor="middle" fontSize={fs}>α, the weight on BM25</text>
            <text className="axis-hint" x={m.l} y={H - 12} fontSize={fs - 1}>← all dense</text>
            <text className="axis-hint" x={W - m.r} y={H - 12} textAnchor="end" fontSize={fs - 1}>all BM25 →</text>
            <text className="axis-label" x={m.l - (wide ? 48 : 34)} y={m.t - 16} fontSize={fs}>nDCG@10</text>
            <motion.path className="area" d={area} fill="url(#f2fill)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.6 }} />
            <motion.line className="sel-rule" initial={false} animate={{ x1: sx(aa), x2: sx(aa), y1: sy(av), y2: H - m.b }} transition={spring} />
            <line className="peak-rule" x1={sx(pa)} x2={sx(pa)} y1={sy(pv) + 10} y2={H - m.b} />
            <g className="series s-hybrid">
              <motion.path className="line" d={line} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.4, ease: [0.65, 0, 0.35, 1] }} />
              {ALPHA.map(([a, v], i) => <circle key={a} className={`mk mk-fill${i === active ? ' is-sel' : ''}`} cx={sx(a)} cy={sy(v)} r={i === PEAK_INDEX ? 6 : 4} />)}
            </g>
            <circle className="peak-ring" cx={sx(pa)} cy={sy(pv)} r={wide ? 13 : 10} />
            <text className="peak-label" x={sx(pa) + (wide ? 22 : 14)} y={sy(pv) - (wide ? 22 : 16)} fontSize={wide ? 14 : 12}>
              <tspan fontWeight={650}>Peak 0.633</tspan><tspan className="peak-sub"> at α = 0.35</tspan>
            </text>
            {ALPHA.map(([a, v], i) => (
              <circle key={a} id={i === PEAK_INDEX ? 'f2-peak' : `f2-a${i}`} className="hit s-hybrid" cx={sx(a)} cy={sy(v)} r={13}
                tabIndex={0} role="img" data-alpha={a} aria-label={`α ${a}: hybrid nDCG@10 ${f3(v)}${i === PEAK_INDEX ? ', the peak' : ''}`}
                onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setSel(i)} />
            ))}
          </svg>
        )}
        <AnimatePresence>
          {hover != null && (
            <Tooltip id={'a' + hover} x={sx(ALPHA[hover][0])} y={sy(ALPHA[hover][1])} w={W}>
              <span className="tip-k s-hybrid"><i className="sw" />Hybrid · α = {ALPHA[hover][0]}</span>
              <span className="tip-v">{f3(ALPHA[hover][1])}</span>
              <span className="tip-m">{hover === PEAK_INDEX ? 'Peak nDCG@10' : `nDCG@10 · ${(ALPHA[hover][1] - pv).toFixed(3).replace('-', '−')} from peak`}</span>
            </Tooltip>
          )}
        </AnimatePresence>
      </div>
      <div className="mix">
        <label className="mix-label" htmlFor="alpha-range">Step through the reported α values</label>
        <div className="mix-row">
          <input id="alpha-range" type="range" min={0} max={ALPHA.length - 1} step={1} value={sel}
            aria-valuetext={`α ${ALPHA[sel][0]}, nDCG@10 ${f3(ALPHA[sel][1])}`}
            onChange={(e) => setSel(+e.target.value)} />
          <div className="mix-out" aria-live="polite">
            <span className="mix-a">α = {aa}</span>
            <motion.span key={av} className="mix-v" initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{f3(av)}</motion.span>
          </div>
        </div>
        <div className="mix-bar" aria-hidden="true">
          <motion.span className="mix-bm25" initial={false} animate={{ flexGrow: aa }} transition={spring}><b>BM25</b> {Math.round(aa * 100)}%</motion.span>
          <motion.span className="mix-dense" initial={false} animate={{ flexGrow: 1 - aa }} transition={spring}><b>Dense</b> {Math.round((1 - aa) * 100)}%</motion.span>
        </div>
      </div>
    </div>
  );
}
