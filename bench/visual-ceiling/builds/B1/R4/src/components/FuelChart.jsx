import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { scaleLinear } from "d3-scale";
import { line, curveMonotoneX } from "d3-shape";
import { MONTHS, MONTHS_LONG, FUEL, SURCHARGE } from "../data.js";
import { useWidth } from "../hooks.js";
import { useStore } from "../store.js";
import { Tip, useHoverIndex, keyStep } from "./ChartBits.jsx";

const K = 1.82; // surcharge index 100 sits at the January fuel price, 182 c

export default function FuelChart() {
  const [host, W0] = useWidth();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.35 });
  const month = useStore((s) => s.month);
  const src = useStore((s) => s.monthSource);
  const setMonth = useStore((s) => s.setMonth);
  const W = Math.max(300, W0 || 1140);
  const mob = W < 520;
  const H = mob ? 310 : 450;
  const [L, R, T, B] = mob ? [38, 38, 46, 32] : [58, 64, 54, 42];
  const pw = W - L - R, ph = H - T - B, step = pw / 9;
  const X = (i) => L + (i + 0.5) * step;
  const y = scaleLinear().domain([172, 258]).range([T + ph, T]);
  const ln = line().x((_, i) => X(i)).y((d) => d).curve(curveMonotoneX);
  const fy = FUEL.map((v) => y(v));
  const sy = SURCHARGE.map((v) => y(v * K));
  // gap polygon: fuel line forward, surcharge back
  const gapD = ln(fy) + " L" + sy.map((v, i) => [X(i), v]).reverse().map(([a, b]) => `${a},${b}`).join(" L") + " Z";
  const hover = useHoverIndex(W, L, step, 9, (i) => setMonth(i, i == null ? null : "fuel"));
  const x8 = X(8), bx = x8 + (mob ? 9 : 14), mid = (fy[8] + sy[8]) / 2;
  const scale = (W0 || W) / W;
  const after = (d) => ({ initial: { opacity: 0 }, animate: { opacity: inView ? 1 : 0 }, transition: { delay: d, duration: 0.6 } });
  return (
    <div className="chart-host" id="fuel-chart" ref={(n) => { host.current = n; ref.current = n; }}>
      <svg viewBox={`0 0 ${W} ${H}`} className={`chart chart-fuel${month != null ? " hovering" : ""}`} role="img" tabIndex={0}
        aria-label="Two-line chart. Fuel rose from 182 to 231 cents per litre; the surcharge index rose from 100 to 112. The lines start together in January and the gap widens to September. Use the arrow keys to step through months."
        {...hover} onKeyDown={(e) => keyStep(month, 9, e, (i) => setMonth(i, "fuel"))}>
        <defs>
          <pattern id="fuelHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" className="hatch" /></pattern>
          <clipPath id="fuelReveal"><motion.rect x={0} y={0} height={H} initial={{ width: 0 }} animate={{ width: inView ? W : 0 }} transition={{ duration: 1.8, ease: [0.6, 0, 0.2, 1], delay: 0.2 }} /></clipPath>
        </defs>
        {[180, 200, 220, 240].map((t) => (
          <g key={t}><line className="grid" x1={L} x2={W - R} y1={y(t)} y2={y(t)} /><text className="ax ax-y" x={L - 8} y={y(t) + 4}>{t}</text></g>
        ))}
        {[100, 110, 120, 130].map((t) => <text key={t} className="ax ax-y2" x={W - R + 8} y={y(t * K) + 4}>{t}</text>)}
        <text className="ax ax-unit2 fuel-c" x={mob ? L - 30 : L - 40} y={T - 26}>{mob ? "c/L" : "cents per litre"}</text>
        <text className="ax ax-unit sur-c" x={mob ? W - R + 30 : W - R + 40} y={T - 26}>index</text>
        <motion.g className="risk" {...after(1.6)}>
          <line x1={L} x2={W - R} y1={y(250)} y2={y(250)} />
          <text x={L + 8} y={y(250) - 7}>{mob ? "Risk: 250 c by Dec" : "Risk: fuel could reach 250 cents by December"}</text>
        </motion.g>
        <g clipPath="url(#fuelReveal)">
          <path className="gap" d={gapD} fill="url(#fuelHatch)" />
          <path className="line line-sur" d={ln(sy)} />
          <path className="line line-fuel" d={ln(fy)} />
        </g>
        {MONTHS.map((m, i) => <text key={m} className={`ax ax-x${month === i ? " ax-on" : ""}`} x={X(i)} y={H - 12}>{mob ? m[0] : m}</text>)}
        <motion.g className="gap-annot" {...after(1.9)}>
          <motion.path d={`M${bx - 4},${fy[8]} h4 V${sy[8]} h-4`} initial={{ pathLength: 0 }} animate={{ pathLength: inView ? 1 : 0 }} transition={{ delay: 2, duration: 0.6 }} />
          {!mob ? (
            <>
              <text x={x8 - 22} y={mid - 4} textAnchor="end" className="gap-k">The gap</text>
              <text x={x8 - 22} y={mid + 14} textAnchor="end" className="gap-v">Fuel rose faster</text>
              <text x={x8 - 22} y={mid + 30} textAnchor="end" className="gap-v">than our surcharge</text>
            </>
          ) : <text x={bx - 10} y={mid + 5} textAnchor="end" className="gap-k gap-k-m">Gap</text>}
        </motion.g>
        {!mob && (
          <motion.g {...after(1.9)}>
            <text className="end-lab fuel-c" x={x8 - 10} y={fy[8] - 14} textAnchor="end">Fuel 231 c</text>
            <text className="end-lab sur-c" x={x8 - 10} y={sy[8] + 24} textAnchor="end">Surcharge 112</text>
          </motion.g>
        )}
        {month != null && <line className="guide guide-on" x1={X(month)} x2={X(month)} y1={fy[month]} y2={T + ph} />}
        {FUEL.map((_, i) => (
          <g key={i}>
            <motion.circle className={`dot dot-sur${month === i ? " on" : ""}`} cx={X(i)} cy={sy[i]} r={month === i ? 7 : i === 8 ? 5 : 3.5}
              initial={{ opacity: 0 }} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: inView && month == null ? 0.3 + i * 0.17 : 0 }} />
            <motion.circle className={`dot dot-fuel${month === i ? " on" : ""}`} cx={X(i)} cy={fy[i]} r={month === i ? 7 : i === 8 ? 5 : 3.5}
              initial={{ opacity: 0 }} animate={{ opacity: inView ? 1 : 0 }} transition={{ delay: inView && month == null ? 0.3 + i * 0.17 : 0 }} />
          </g>
        ))}
      </svg>
      <Tip show={month != null} x={month != null ? X(month) * scale : 0} y={month != null ? fy[month] * scale : 0} hostW={W0}>
        {month != null && <><span className="k">{MONTHS_LONG[month]}</span><span className="v"><i className="sw fuel" />Fuel {FUEL[month]} c/L</span><span className="v"><i className="sw sur" />Surcharge {SURCHARGE[month]}</span></>}
      </Tip>
    </div>
  );
}
