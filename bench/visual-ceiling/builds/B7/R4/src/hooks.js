import { useEffect, useRef, useState } from 'react';

export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState([600, 220]);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setSize([Math.max(260, Math.round(width)), Math.max(140, Math.round(height))]);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}

export function useReducedMotion() {
  const [r, setR] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    const f = () => setR(m.matches); m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return r;
}
