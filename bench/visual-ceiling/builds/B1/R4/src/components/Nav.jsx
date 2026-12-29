import { useEffect, useRef } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { SECTIONS } from "../data.js";
import { useStore } from "../store.js";

export default function Nav() {
  const active = useStore((s) => s.active);
  const setActive = useStore((s) => s.setActive);
  const theme = useStore((s) => s.theme);
  const cycleTheme = useStore((s) => s.cycleTheme);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
  const olRef = useRef(null);
  const navRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      const line = innerHeight * 0.35;
      let id = null;
      for (const [sid] of SECTIONS) {
        const el = document.getElementById(sid);
        if (el && el.getBoundingClientRect().top <= line) id = sid;
      }
      const h = document.documentElement;
      if (h.scrollTop + h.clientHeight >= h.scrollHeight - 4) id = SECTIONS[SECTIONS.length - 1][0];
      setActive(id);
      navRef.current?.classList.toggle("stuck", navRef.current.getBoundingClientRect().top <= 0 && h.scrollTop > 10);
    };
    addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => removeEventListener("scroll", onScroll);
  }, [setActive]);

  useEffect(() => {
    const ol = olRef.current;
    const a = ol?.querySelector(`a[href="#${active}"]`);
    if (a && ol.scrollWidth > ol.clientWidth) ol.scrollTo({ left: a.offsetLeft - ol.clientWidth / 2 + a.offsetWidth / 2, behavior: "smooth" });
  }, [active]);

  useEffect(() => {
    if (theme === "auto") document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const label = { auto: "Auto", light: "Light", dark: "Dark" }[theme];
  return (
    <nav className="nav" aria-label="Sections" ref={navRef}>
      <div className="wrap">
        <span className="nav-id"><i />Q3 FY2027</span>
        <ol ref={olRef}>
          {SECTIONS.map(([id, name], i) => (
            <li key={id}>
              <a href={`#${id}`} className={active === id ? "active" : ""} aria-current={active === id ? "true" : undefined}>
                {active === id && <motion.span className="nav-pill" layoutId="nav-pill" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
                <span className="n">{String(i + 1).padStart(2, "0")}</span>{name}
              </a>
            </li>
          ))}
        </ol>
        <button className="theme" type="button" onClick={cycleTheme} aria-label={`Colour theme: ${label}. Change theme`}>
          <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M8 1.8a6.2 6.2 0 0 1 0 12.4z" fill="currentColor" /></svg>
          <span>{label}</span>
        </button>
      </div>
      <div className="nav-progress" aria-hidden="true"><motion.i style={{ scaleX: progress }} /></div>
    </nav>
  );
}
