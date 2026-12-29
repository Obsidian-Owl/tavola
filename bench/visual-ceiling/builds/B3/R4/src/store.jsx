import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { heat } from './data.js';

// One small store for the whole story: theme, the highlighted suburb and the tooltip.
const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const mq = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

export function StoreProvider({ children }) {
  const [theme, setThemeRaw] = useState(() => {
    try { return localStorage.getItem('pf-theme') || 'auto'; } catch { return 'auto'; }
  });
  const [sysDark, setSysDark] = useState(() => !!mq?.matches);
  useEffect(() => {
    if (!mq) return;
    const f = e => setSysDark(e.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  const mode = theme === 'auto' ? (sysDark ? 'dark' : 'light') : theme;
  useLayoutEffect(() => { document.documentElement.setAttribute('data-theme', mode); }, [mode]);
  const setTheme = useCallback(t => { setThemeRaw(t); try { localStorage.setItem('pf-theme', t); } catch { /* private mode */ } }, []);

  const [hl, setHl] = useState(null);
  const [tip, setTip] = useState(null);
  const value = useMemo(() => ({
    theme, setTheme, mode, hl, setHl, tip, setTip,
    heat: v => heat(v, mode),
  }), [theme, setTheme, mode, hl, tip]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// width of an element, kept in step with resizes
export function useWidth(fallback = 700) {
  const ref = useRef(null);
  const [w, setW] = useState(fallback);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(ref.current);
    setW(Math.round(ref.current.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

export const prefersReducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// props that make an SVG mark show the tooltip and the linked highlight
export function useMark() {
  const { setTip, setHl } = useStore();
  return useCallback((title, lines, suburb, { tooltip = true } = {}) => ({
    tabIndex: 0,
    'aria-label': `${title}: ${lines.join(', ')}`,
    onPointerEnter: e => { if (tooltip) setTip({ x: e.clientX, y: e.clientY, title, lines }); if (suburb) setHl(suburb); },
    onPointerMove: e => { if (tooltip) setTip(t => (t ? { ...t, x: e.clientX, y: e.clientY } : t)); },
    onPointerLeave: () => { setTip(null); if (suburb) setHl(null); },
    onFocus: e => { const r = e.currentTarget.getBoundingClientRect(); if (tooltip) setTip({ x: r.left + r.width / 2, y: r.top, title, lines }); if (suburb) setHl(suburb); },
    onBlur: () => { setTip(null); if (suburb) setHl(null); },
  }), [setTip, setHl]);
}
