import { useEffect, useRef } from 'react';
import { animate } from 'motion/react';
import { fmt } from './data.js';

// A number that tweens to each new value and flashes up or down.
export default function Num({ value, dec = 0, suffix = '', className = '' }) {
  const ref = useRef(null);
  const prev = useRef(value);
  const f = (v) => (dec ? v.toFixed(dec) : fmt(v)) + suffix;
  useEffect(() => {
    const el = ref.current, from = prev.current;
    prev.current = value;
    if (!el || from === value) { if (el) el.textContent = f(value); return; }
    el.classList.remove('up', 'down'); void el.offsetWidth; el.classList.add(value > from ? 'up' : 'down');
    const c = animate(from, value, { duration: 0.65, ease: [0.2, 0.8, 0.2, 1], onUpdate: (v) => { el.textContent = f(v); } });
    return () => c.stop();
  }, [value]);
  return <span ref={ref} className={className}>{f(value)}</span>;
}
