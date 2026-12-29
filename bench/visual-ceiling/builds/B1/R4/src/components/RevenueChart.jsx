import { useRef, useState } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { scaleLinear } from "d3-scale";
import { line, area, curveMonotoneX } from "d3-shape";
import { MONTHS, MONTHS_LONG, REVENUE } from "../data.js";
import { useWidth } from "../hooks.js";
import { useStore } from "../store.js";
import { Tip, useHoverIndex, keyStep } from "./ChartBits.jsx";
import { ease } from "./Reveal.jsx";

const QUARTERS = [
  { q: "Q1", from: 0, label: "January to March", total: null },
  { q: "Q2", from: 3, label: "April to June", total: "349.7" },
  { q: "Q3", from: 6, label: "July to September", total: "412.6", note: "Up 18% on Q2 · best quarter on record" },
];

function Chart({ focus }) {
  const [host, W0] = useWidth();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const month = useStore((s) => s.month);
  const src = useStore((s) => s.monthSource);
  const setMonth = useStore((s) => s.setMonth);
  const W = Math.max(300, W0 || 860);
  const mob = W < 520;
  const H = mob ? 300 : 430;
  const [L, R, T, B] = mob ? [34, 12, 56, 32] : [52, 24, 70, 42];
  const pw = W - L - R, ph = H - T - B, step = pw / 9;
  const X = (i) => L + (i + 0.5) * step;
  const y = scaleLinear().domain([90, 152]).range([T + ph, T]);
  const ln = line().x((_, i) => X(i)).y((d) => y(d)).curve(curveMonotoneX);
  const ar = area().x((_, i) => X(i)).y0(T + ph).y1((d) => y(d)).curve(curveMonotoneX);
  const hover = useHoverIndex(W, L, step, 9, (i) => setMonth(i, i == null ? null : "rev"));
  const ql = mob ? ["", "349.7", "412.6"] : ["", "AUD 349.7 m", "AUD 412.6 m · best on record"];
  const sx = X(8), sy = y(REVENUE[8]);
  const scale = (W0 || W) / W;
  return (
    <div className="chart-host" id="revenue-chart" ref={(n) => { host.current = n; ref.current = n; }}>
      <svg viewBox={`0 0 ${W} ${H}`} className={`chart chart-rev${month != null ? " hovering" : ""}`} role="img" tabIndex={0}
        aria-label="Line chart of monthly revenue, January to September FY2027, rising from AUD 101.2 m to AUD 145.3 m. Use the arrow keys to step through months."
        {...hover} onKeyDown={(e) => keyStep(month, 9, e, (i) => setMonth(i, "rev"))}>
        <defs>
          <linearGradient id="revGrad" x1="0" x2="0" y1="0" y2="1"><stop offset="0" className="g-top" /><stop offset="1" className="g-bot" /></linearGradient>
        </defs>
        {QUARTERS.map((q, i) => {
          const x0 = L + q.from * step;
          return (
            <g key={q.q}>
              <motion.rect className="band-r4" x={x0} y={T - 30} width={3 * step} height={ph + 30} animate={{ opacity: focus === i ? 1 : 0 }} transition={{ duration: 0.4 }} />
              {i > 0 && <line className="q-sep" x1={x0} x2={x0} y1={T - 30} y2={T + ph} />}
              <text className={`q-lab${focus === i ? " q-now" : ""}`} x={x0 + 10} y={T - 10}>
                <tspan className="q-n">{q.q}</tspan>{ql[i] && <tspan dx="8">{ql[i]}</tspan>}
              </text>
            </g>
          );
        })}
        {[100, 120, 140].map((t) => (
          <g key={t}><line className="grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ax ax-y" x={L - 8} y={y(t) + 4}>{t}</text></g>
        ))}
        <text className="ax ax-unit" x={L - 8} y={T - 44}>AUD m</text>
        <motion.path className="area" d={ar(REVENUE)} fill="url(#revGrad)" initial={{ opacity: 0 }} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: 0.9, duration: 1 }} />
        <motion.path className="line" d={ln(REVENUE)} initial={{ pathLength: 0 }} animate={{ pathLength: inView ? 1 : 0 }} transition={{ duration: 1.6, ease: [0.6, 0, 0.2, 1], delay: 0.2 }} />
        {MONTHS.map((m, i) => <text key={m} className={`ax ax-x${month === i ? " ax-on" : ""}`} x={X(i)} y={H - 12}>{mob ? m[0] : m}</text>)}
        <motion.g className="annot" initial={{ opacity: 0 }} animate={{ opacity: inView && !(month === 8 && src === "rev") ? 1 : 0 }} transition={{ delay: month == null ? 0 : 0, duration: 0.3 }}>
          {!mob ? (
            <>
              <path d={`M${sx - 10},${sy} L${sx - 26},${sy}`} />
              <text x={sx - 34} y={sy - 16} textAnchor="end" className="annot-k">September</text>
              <text x={sx - 34} y={sy + 8} textAnchor="end" className="annot-v">AUD 145.3 m</text>
            </>
          ) : (
            <>
              <path d={`M${sx},${sy + 9} V${T + ph - 64}`} />
              <text x={sx - 4} y={T + ph - 46} textAnchor="end" className="annot-k">Sep</text>
              <text x={sx - 4} y={T + ph - 26} textAnchor="end" className="annot-v">145.3</text>
            </>
          )}
        </motion.g>
        {month != null && <line className="guide guide-on" x1={X(month)} x2={X(month)} y1={y(REVENUE[month])} y2={T + ph} />}
        <circle className="pulse" cx={sx} cy={sy} r="7" />
        {REVENUE.map((v, i) => {
          const dim = focus != null && Math.floor(i / 3) !== focus;
          return (
            <motion.circle key={i} id={i === 8 ? "revenue-sep" : undefined} className={`dot${i === 8 ? " dot-last" : ""}${month === i ? " on" : ""}`}
              cx={X(i)} cy={y(v)} r={month === i ? 7.5 : i === 8 ? 6 : 4.5}
              initial={{ opacity: 0 }} animate={{ opacity: inView ? (dim ? 0.55 : 1) : 0 }}
              transition={{ delay: inView && month == null ? 0.3 + i * 0.07 : 0, duration: 0.3 }} />
          );
        })}
      </svg>
      <Tip show={month != null} x={month != null ? X(month) * scale : 0} y={month != null ? y(REVENUE[month]) * scale : 0} hostW={W0}>
        {month != null && <><span className="k">{MONTHS_LONG[month]} · Q{Math.floor(month / 3) + 1}</span><span className="v">AUD {REVENUE[month].toFixed(1)} m</span></>}
      </Tip>
    </div>
  );
}

export default function Revenue() {
  const [focus, setFocus] = useState(2);
  const q = QUARTERS[focus];
  const max = 150;
  return (
    <div className="card rev-grid">
      <div className="rev-side">
        <div className="seg-ctl" role="tablist" aria-label="Focus a quarter">
          {QUARTERS.map((qq, i) => (
            <button key={qq.q} role="tab" aria-selected={focus === i} className={focus === i ? "on" : ""} onClick={() => setFocus(i)}>
              {focus === i && <motion.span className="seg-pill" layoutId="seg-pill" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
              <span className="t">{qq.q}</span>
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={q.q} className="q-detail" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease }}>
            <div className="stat">
              <div className="k">{q.q} · {q.label}</div>
              {q.total ? <div className="v num">{q.total} <small>AUD m</small></div> : <div className="v num v-muted">By month</div>}
              {q.note && <div className="s">{q.note}</div>}
            </div>
            <ul className="q-months">
              {[0, 1, 2].map((j) => {
                const i = q.from + j;
                return (
                  <li key={i}>
                    <span className="m">{MONTHS_LONG[i]}</span>
                    <span className="mb"><motion.i initial={{ scaleX: 0 }} animate={{ scaleX: REVENUE[i] / max }} transition={{ duration: 0.7, ease, delay: 0.1 + j * 0.07 }} /></span>
                    <span className="mv num">{REVENUE[i].toFixed(1)}</span>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="chart-card">
        <Chart focus={focus} />
        <div className="chart-foot"><span><span className="key" style={{ "--c": "var(--teal)" }}><i />Revenue, AUD m</span></span><span>Hover, or focus and use the arrow keys · linked with the fuel chart</span></div>
      </div>
    </div>
  );
}
