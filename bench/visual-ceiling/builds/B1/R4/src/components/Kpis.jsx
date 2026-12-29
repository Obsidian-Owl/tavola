import { useRef } from "react";
import { motion, useInView } from "motion/react";
import { scaleLinear } from "d3-scale";
import { line, area, curveMonotoneX } from "d3-shape";
import { KPIS } from "../data.js";
import { useCount } from "../hooks.js";
import { useStore } from "../store.js";
import { Up, Down } from "./Icons.jsx";
import { ease } from "./Reveal.jsx";

function Spark({ series, inView, linked }) {
  const month = useStore((s) => s.month);
  const w = 240, h = 44, pad = 5;
  const x = scaleLinear().domain([0, series.length - 1]).range([pad, w - pad]);
  const y = scaleLinear().domain([Math.min(...series), Math.max(...series)]).range([h - pad, pad]);
  const ln = line().x((_, i) => x(i)).y((d) => y(d)).curve(curveMonotoneX);
  const ar = area().x((_, i) => x(i)).y0(h).y1((d) => y(d)).curve(curveMonotoneX);
  const last = series.length - 1;
  const hl = linked && month != null ? month : null;
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      {series.length > 2 && <motion.path className="spark-area" d={ar(series)} initial={{ opacity: 0 }} animate={{ opacity: inView ? 0.09 : 0 }} transition={{ delay: 0.8, duration: 0.8 }} />}
      <motion.path className="spark-line" d={ln(series)} initial={{ pathLength: 0 }} animate={{ pathLength: inView ? 1 : 0 }} transition={{ duration: 1.3, ease, delay: 0.3 }} />
      {series.length === 2 && <circle className="spark-dot0" cx={x(0)} cy={y(series[0])} r="3" />}
      <motion.circle className="spark-dot" cx={x(last)} cy={y(series[last])} r="3.5" initial={{ scale: 0 }} animate={{ scale: inView ? 1 : 0 }} transition={{ delay: 1.4 }} />
      {hl != null && <circle className="spark-hl" cx={x(hl)} cy={y(series[hl])} r="4.5" />}
    </svg>
  );
}

function Kpi({ k, i }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const text = useCount(k.value, k.dec, inView);
  return (
    <motion.article ref={ref} className={`card kpi ${k.dir}`} aria-label={`${k.label}: ${k.value.toLocaleString("en-AU")}${k.unit ? " " + k.unit : ""}, ${k.dir} ${k.change} on Q2`}
      initial={{ opacity: 0, y: 28 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, ease, delay: i * 0.08 }}
      whileHover={{ y: -4 }}>
      <div className="kpi-k">{k.label}</div>
      <div className="kpi-v num"><span>{text}</span>{k.unit && <small>{k.unit}</small>}</div>
      <div className="kpi-d"><span className="chip">{k.dir === "up" ? <Up /> : <Down />}{k.change}</span><span>{k.was}</span></div>
      <Spark series={k.series} inView={inView} linked={k.key === "rev"} />
      <div className="spark-cap" aria-hidden="true"><span>{k.cap[0]}</span><span>{k.cap[1]}</span></div>
    </motion.article>
  );
}

export default function Kpis() {
  return <div className="kpis">{KPIS.map((k, i) => <Kpi key={k.key} k={k} i={i} />)}</div>;
}
