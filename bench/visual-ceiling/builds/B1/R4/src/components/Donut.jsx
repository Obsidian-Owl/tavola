import { useRef } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { pie, arc } from "d3-shape";
import { COSTS } from "../data.js";
import { useStore } from "../store.js";

const S = 260, C = S / 2;
const arcs = pie().value((d) => d.value).sort(null).padAngle(0.014)(COSTS);
const base = arc().innerRadius(70).outerRadius(110).cornerRadius(4);
const big = arc().innerRadius(68).outerRadius(118).cornerRadius(5);

export default function Donut() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const cost = useStore((s) => s.cost);
  const setCost = useStore((s) => s.setCost);
  const cur = COSTS.find((c) => c.key === cost) || COSTS[0];
  const on = (k) => ({ onPointerEnter: () => setCost(k), onPointerLeave: () => setCost(null), onFocus: () => setCost(k), onBlur: () => setCost(null) });
  return (
    <div className={`donut-wrap${cost ? " focus" : ""}`} ref={ref}>
      <div className="donut">
        <svg className="donut-svg" viewBox={`0 0 ${S} ${S}`} role="img" aria-label="Donut chart of the Q3 cost mix: wages 38%, fuel 31%, fleet lease 17%, depots 9%, other 5%.">
          <circle cx={C} cy={C} r="90" className="donut-track-r4" />
          <g transform={`translate(${C} ${C})`}>
            {arcs.map((a, i) => (
              <motion.path key={a.data.key} className={`slice${cost === a.data.key ? " on" : ""}`} d={cost === a.data.key ? big(a) : base(a)}
                style={{ fill: a.data.color }} tabIndex={0} aria-label={`${a.data.name}: ${a.data.value}%`} {...on(a.data.key)}
                initial={{ opacity: 0, scale: 0.6, rotate: -30 }}
                animate={{ opacity: inView ? (cost && cost !== a.data.key ? 0.28 : 1) : 0, scale: inView ? 1 : 0.6, rotate: inView ? 0 : -30 }}
                transition={{ delay: inView && !cost ? 0.1 + i * 0.12 : 0, type: "spring", stiffness: 140, damping: 18 }} />
            ))}
          </g>
        </svg>
        <div className="donut-c" aria-hidden="true">
          <AnimatePresence mode="popLayout">
            <motion.div key={cur.key} className="show" initial={{ opacity: 0, y: 8, filter: "blur(4px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -8, filter: "blur(4px)" }} transition={{ duration: 0.22 }}>
              <b>{cur.value}%</b><span>{cur.name}</span>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <ul className="legend">
        {COSTS.map((c, i) => (
          <li key={c.key} className={`${i === 0 ? "top" : ""}${cost === c.key ? " on" : ""}`} style={{ "--c": c.color }} tabIndex={0} {...on(c.key)}>
            <i /><span>{c.name}</span>
            <span className="lg-bar"><motion.span initial={{ scaleX: 0 }} animate={{ scaleX: inView ? c.value / 38 : 0 }} transition={{ delay: 0.4 + i * 0.08, duration: 0.8 }} /></span>
            <b>{c.value}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}
