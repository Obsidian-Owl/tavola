import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, useReducedMotion } from "motion/react";

export function useWidth() {
  const ref = useRef(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW((p) => (Math.abs(p - el.clientWidth) > 1 ? el.clientWidth : p)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

const fmt = (v, dec) => v.toLocaleString("en-AU", { minimumFractionDigits: dec, maximumFractionDigits: dec });

/** Counts up to `to` once `run` turns true. */
export function useCount(to, dec, run) {
  const reduce = useReducedMotion();
  const [text, setText] = useState(fmt(to, dec));
  const done = useRef(false);
  useEffect(() => {
    if (!run || done.current) return;
    done.current = true;
    if (reduce) return;
    const c = animate(0, to, { duration: 1.4, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setText(fmt(v, dec)), onComplete: () => setText(fmt(to, dec)) });
    return () => c.stop();
  }, [run, to, dec, reduce]);
  return text;
}
