import { AnimatePresence, motion } from "motion/react";
import { REGIONS } from "../data.js";
import { useStore } from "../store.js";
import { ease } from "./Reveal.jsx";

export default function Regions() {
  const region = useStore((s) => s.region);
  const setRegion = useStore((s) => s.setRegion);
  return (
    <ul className={`bars${region ? " has-focus" : ""}`} role="list">
      {REGIONS.map((r, i) => (
        <li key={r.key} id={`region-${r.key}`} className={`bar${i === 0 ? " lead" : ""}${region === r.key ? " on" : ""}`} tabIndex={0}
          style={{ "--v": r.value }} aria-label={`${r.name}: AUD ${r.value.toFixed(1)} m${i === 0 ? ", the largest region" : ""}`}
          onPointerEnter={() => setRegion(r.key)} onPointerLeave={() => setRegion(null)} onFocus={() => setRegion(r.key)} onBlur={() => setRegion(null)}>
          <span className="bar-n">{r.name}{i === 0 && <span className="bar-flag">Largest</span>}</span>
          <span className="bar-t">
            <motion.span className="bar-f" initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 1.1, ease, delay: 0.15 + i * 0.08 }} />
          </span>
          <span className="bar-v">{r.value.toFixed(1)}</span>
          <AnimatePresence>
            {region === r.key && (
              <motion.span className="bar-tip r4" aria-hidden="true" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 4 }} transition={{ duration: 0.18 }}>
                {r.name} · <b>AUD {r.value.toFixed(1)} m</b>{i === 0 && <em> · largest</em>}
              </motion.span>
            )}
          </AnimatePresence>
        </li>
      ))}
    </ul>
  );
}
