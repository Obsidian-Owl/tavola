import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, animate, motion, useInView, useScroll, useTransform } from 'motion/react';
import { C } from './copy.js';
import { annual, decades, legendGradient, months, monthsK, suburbs, visits } from './data.js';
import { prefersReducedMotion, useStore } from './store.jsx';
import { Multiple, ScrollyChart, Scatter, Stripes, SuburbBars, SuburbMap, VisitsChart, useReveal } from './charts.jsx';

const ease = [0.2, 0.75, 0.2, 1];
const Html = ({ as: T = 'p', html, ...p }) => <T {...p} dangerouslySetInnerHTML={{ __html: html }} />;

function ThemeSwitch() {
  const { theme, setTheme } = useStore();
  const opts = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
  return (
    <div className="theme" role="radiogroup" aria-label="Colour theme">
      {opts.map(([k, l]) => (
        <button key={k} role="radio" aria-checked={theme === k} className={theme === k ? 'on' : ''} onClick={() => setTheme(k)}>
          {theme === k && <motion.span layoutId="theme-pill" className="pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="lbl">{l}</span>
        </button>
      ))}
    </div>
  );
}

function Hero() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const moonY = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const titleY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const glow = useTransform(scrollYProgress, [0, 1], [1, 1.25]);
  return (
    <header className="hero" ref={ref}>
      <motion.div className="moon" aria-hidden="true" style={{ y: moonY }}
        initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.6, ease }} />
      <motion.div className="hero-in" style={{ y: titleY }}>
        <div className="masthead">
          <span>{C.kicker} · Port Ferris</span>
          <span className="mh-r"><time dateTime={C.dateISO}>{C.date}</time><ThemeSwitch /></span>
        </div>
        <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1.1, ease, delay: 0.1 }}>
          The city that <em>stopped</em> sleeping
        </motion.h1>
        <motion.p className="sub" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6, duration: 0.8 }}>{C.sub}</motion.p>
        <motion.p className="standfirst" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.8 }}>{C.standfirst}</motion.p>
      </motion.div>
      <motion.div className="horizon" style={{ scaleY: glow, transformOrigin: 'bottom' }}>
        <Stripes />
      </motion.div>
      <div className="horizon-l" aria-hidden="true"><span>1976</span><span style={{ left: `${(40 / 51) * 100}%` }}>2016</span><span>2026</span></div>
      <p className="stripes-cap"><span>{C.stripesCap}</span></p>
    </header>
  );
}

function BigNumber() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  const [n, setN] = useState(29);
  useEffect(() => {
    if (!inView || prefersReducedMotion()) return;
    const c = animate(3, 29, { duration: 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: v => setN(Math.round(v)) });
    return () => c.stop();
  }, [inView]);
  return (
    <figure className="bignum" ref={ref} aria-label="3 hot nights a year in the 1970s, to 29 in 2026">
      <div className="bignum-wrap">
        <motion.span className="bn bn-a" initial={{ opacity: 0, y: 30 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, ease }}>3</motion.span>
        <motion.span className="bn-to" initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 0.3 }}>to</motion.span>
        <span className="bn bn-b" aria-hidden="true">{inView ? n : 29}</span>
      </div>
      <figcaption className="bn-cap"><span>hot nights a year in the 1970s</span><span>hot nights in 2026</span></figcaption>
    </figure>
  );
}

function useActiveStep(refs) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const f = () => {
      const mid = window.innerWidth <= 860 ? window.innerHeight * 0.72 : window.innerHeight * 0.55;
      let n = 0;
      refs.current.forEach((el, i) => { if (el && el.getBoundingClientRect().top < mid) n = i + 1; });
      setStep(n);
    };
    f();
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    return () => { window.removeEventListener('scroll', f); window.removeEventListener('resize', f); };
  }, [refs]);
  return step;
}

function Scrolly() {
  const refs = useRef([]);
  const step = useActiveStep(refs);
  return (
    <section className="scrolly" aria-label="Hot nights over time">
      <div className="sticky">
        <div className="fig-head">
          <div>
            <p className="fig-h">Hot nights per year</p>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={step >= 4 ? 'a' : 'd'} className="cap" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25 }}>
                {step >= 4 ? 'Each year, 2016 to 2026' : 'Decade means, 1976 to 2025, and 2026'}
              </motion.p>
            </AnimatePresence>
          </div>
          <ol className="dots" aria-hidden="true">
            {C.steps.map((_, i) => <li key={i} className={step === i + 1 ? 'on' : step > i + 1 ? 'past' : ''} />)}
          </ol>
        </div>
        <ScrollyChart step={step} />
      </div>
      <div className="steps">
        {C.steps.map((s, i) => (
          <div key={i} className={'step' + (step === i + 1 ? ' active' : '')} ref={el => (refs.current[i] = el)}>
            <div className="step-in">
              <h3>{s.h}</h3>
              <Html html={s.p} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function DataTable({ cap, head, rows }) {
  return (
    <details className="data">
      <summary>Show the data</summary>
      <table>
        <caption>{cap}</caption>
        <thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, j) => <tr key={j}>{r.map((c, i) => (i ? <td key={i}>{c}</td> : <th key={i} scope="row">{c}</th>))}</tr>)}</tbody>
      </table>
    </details>
  );
}

function Suburbs() {
  const { hl, mode } = useStore();
  const [sortBy, setSortBy] = useState('nights');
  const [ref, inView] = useReveal(0.2);
  const act = suburbs.find(s => s.id === hl);
  return (
    <figure className="wide suburbs" id="suburbs" ref={ref}>
      <div className="fig-head">
        <div><p className="fig-h">Hot nights in 2026, by suburb</p><p className="cap">Hover or tab to a suburb to see it on the map, the chart and the scatter plot</p></div>
        <div className="legend">
          <span>Fewer</span>
          <div className="legend-col">
            <div className="ramp" aria-hidden="true" style={{ background: `linear-gradient(90deg,${legendGradient(mode)})` }} />
            <div className="ramp-l"><span>0</span><span>10</span><span>20</span><span>30</span><span>40</span></div>
          </div>
          <span>More hot nights</span>
        </div>
      </div>
      <div className="map-col"><SuburbMap inView={inView} /></div>
      <div className="bars-col">
        <div className="readout" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {act ? (
              <motion.div key={act.id} className="ro" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                <span className="ro-n">{act.name}</span>
                <span className="ro-v"><b>{act.nights}</b> hot nights</span>
                <span className="ro-t"><b>{act.trees}%</b> tree cover</span>
              </motion.div>
            ) : (
              <motion.p key="hint" className="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
                Harbour Flats, the inner suburb by the harbour, had the most hot nights.
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <div className="seg" role="radiogroup" aria-label="Show bars for">
          {[['nights', 'Hot nights'], ['trees', 'Tree cover']].map(([k, l]) => (
            <button key={k} role="radio" aria-checked={sortBy === k} className={sortBy === k ? 'on' : ''} onClick={() => setSortBy(k)}>
              {sortBy === k && <motion.span layoutId="seg-pill" className="pill" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="lbl">{l}</span>
            </button>
          ))}
        </div>
        <SuburbBars sortBy={sortBy} inView={inView} />
        <div className="twice"><b>2×</b><span>The inner suburbs have twice the hot nights of the coast.</span></div>
      </div>
      <figcaption className="map-cap">Map of Port Ferris suburbs, shaded by hot nights in 2026. The map is drawn for illustration.</figcaption>
    </figure>
  );
}

function Stats() {
  const [ref, inView] = useReveal(0.4);
  return (
    <div className="wide stats" ref={ref}>
      {C.helps.stats.map((s, i) => (
        <motion.div key={s.n} className="stat" initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ delay: i * 0.15, duration: 0.8, ease }}>
          <div className="n">{s.n.includes('°C') ? <>{s.n.replace(' °C', '')}<span className="deg">°C</span></> : s.n}</div>
          <span className="u">{s.u}</span>
          <span className="d">{s.d}</span>
        </motion.div>
      ))}
    </div>
  );
}

function Tooltip() {
  const { tip } = useStore();
  const ref = useRef(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (!tip || !ref.current) return;
    const w = ref.current.offsetWidth, h = ref.current.offsetHeight;
    let x = tip.x + 16, y = tip.y - h - 14;
    if (x + w > window.innerWidth - 8) x = tip.x - w - 16;
    if (y < 8) y = tip.y + 18;
    setPos({ x, y });
  }, [tip]);
  return (
    <AnimatePresence>
      {tip && (
        <motion.div ref={ref} className="tt" role="status" style={{ left: pos.x, top: pos.y }}
          initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }}>
          <b>{tip.title}</b>
          {tip.lines.map(l => <span key={l}>{l}</span>)}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Reveal({ children, className, as = 'div' }) {
  const T = motion[as];
  return (
    <T className={className} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.8, ease }}>
      {children}
    </T>
  );
}

export default function App() {
  const { hl, setHl } = useStore();
  return (
    <>
      <a className="skip" href="#story">Skip to the story</a>
      <div className="flow"><Hero /></div>
      <main id="story" className="flow">
        <Reveal className="lead"><p>{C.opening.join(' ')}</p></Reveal>
        <BigNumber />

        <p className="eyebrow">Fifty years</p>
        <h2>Hot nights per year, by decade</h2>
        <p>Each column is a decade’s mean number of hot nights a year. The last is 2026 alone. Then the chart turns to each year from 2016 to 2026.</p>
        <Scrolly />
        <DataTable cap="Hot nights per year, by decade (mean)" head={['Period', 'Hot nights a year']} rows={decades.map(d => [d.k, d.v])} />
        <DataTable cap="Hot nights per year, 2016 to 2026" head={['Year', 'Hot nights']} rows={annual.map(d => [d.y, d.v])} />

        <p className="eyebrow">The suburbs</p>
        <h2>{C.hottest.h}</h2>
        {C.hottest.p.map(p => <p key={p}>{p}</p>)}
        <Suburbs />
        <DataTable cap="Hot nights in 2026, by suburb" head={['Suburb', 'Hot nights']} rows={suburbs.map(s => [s.name, s.nights])} />

        <h2>{C.trees.h}</h2>
        {C.trees.p.map(p => <p key={p}>{p}</p>)}
        <figure className="wide scatter-wrap" id="scatter">
          <div className="fig-head"><div><p className="fig-h">Tree cover against hot nights, 2026</p><p className="cap">One dot per suburb. Hover a dot for its numbers.</p></div></div>
          <div className="scatter-grid">
            <Scatter />
            <p className="scat-note"><b>More trees, fewer hot nights.</b> Harbour Flats, at 8% tree cover, sits top left. Cape Ross, at 38%, sits bottom right.</p>
          </div>
        </figure>
        <DataTable cap="Tree cover against hot nights, 2026, by suburb" head={['Suburb', 'Tree cover', 'Hot nights']} rows={suburbs.map(s => [s.name, s.trees + '%', s.nights])} />

        <p className="eyebrow">Health</p>
        <h2>{C.hurts.h}</h2>
        {C.hurts.p.map(p => <p key={p}>{p}</p>)}
        <div className="wide hurts-grid">
          <figure id="visits">
            <div className="fig-head"><div><p className="fig-h">Hospital visits by nights in a row</p><p className="cap">Percent above normal</p></div></div>
            <VisitsChart />
          </figure>
          <Reveal as="figure" className="pull">
            <blockquote>On the fourth night in a row, visits are <em>46% above normal.</em></blockquote>
            <figcaption>Hospital visits for heat</figcaption>
          </Reveal>
        </div>
        <DataTable cap="Hospital visits by nights in a row (percent above normal)" head={['Nights in a row', 'Above normal']} rows={visits.map(v => [v.n, v.v + '%'])} />

        <p className="eyebrow">Cooling</p>
        <h2>{C.helps.h}</h2>
        {C.helps.p.map(p => <p key={p}>{p}</p>)}
        <Stats />

        <h2>{C.months.h}</h2>
        {C.months.p.map(p => <p key={p}>{p}</p>)}
        <figure className="wide" id="multiples">
          <div className="fig-head"><div><p className="fig-h">Hot nights by month, 2026</p><p className="cap">Same scale in each chart, 0 to 15</p></div></div>
          <div className="mults">
            {months.map(m => (
              <figure key={m.id} className={'mult-fig' + (hl === m.id ? ' on' : '')} onPointerEnter={() => setHl(m.id)} onPointerLeave={() => setHl(null)}>
                <figcaption><MultSwatch m={m} />{m.name} <span className="tot">{m.v.reduce((a, b) => a + b, 0)} in all</span></figcaption>
                <Multiple sb={m} />
              </figure>
            ))}
          </div>
        </figure>
        <DataTable cap="Hot nights by month, 2026" head={['Suburb', ...monthsK]} rows={months.map(m => [m.name, ...m.v])} />

        <section className="method" id="method" aria-labelledby="method-h">
          <h2 id="method-h">Source and method</h2>
          {C.method.map(p => <p key={p}>{p}</p>)}
        </section>
      </main>
      <div className="flow"><footer className="end"><span className="title">{C.title}</span>{C.sub} · {C.date}</footer></div>
      <Tooltip />
    </>
  );
}

function MultSwatch({ m }) {
  const { heat } = useStore();
  return <span className="sw" style={{ background: heat(m.v.reduce((a, b) => a + b, 0)) }} />;
}
