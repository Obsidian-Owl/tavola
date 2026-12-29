import { useEffect, useState } from 'react';
import { motion, useScroll, useSpring } from 'motion/react';
import { BUCKETS, SERIES, f3 } from './data.js';
import { M, MBlock, TEX } from './math.jsx';
import { Figure1, Figure2 } from './charts.jsx';
import { useActiveSection, useMedia } from './hooks.js';

const SECTIONS = ['abstract', 's1', 's2', 's3', 's4', 's5', 'references'];
const THEMES = { auto: 'Auto', light: 'Light', dark: 'Dark' };

function Hero() {
  const W = 420, H = 300, m = 34;
  const sx = (i) => m + ((W - 2 * m) * i) / 3;
  const sy = (v) => 40 + ((H - 80) * (0.66 - v)) / (0.66 - 0.46);
  const p = (vals) => vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i)} ${sy(v)}`).join('');
  const a = SERIES[0].vals, d = SERIES[1].vals;
  const t = (a[1] - d[1]) / (a[1] - d[1] - (a[2] - d[2]));
  const cx = sx(1) + (sx(2) - sx(1)) * t, cy = sy(a[1] + (a[2] - a[1]) * t);
  const ease = [0.65, 0, 0.35, 1];
  return (
    <figure className="hero">
      <svg className="hero-art" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
        {BUCKETS.map((b, i) => (
          <g key={b}><line className="h-grid" x1={sx(i)} x2={sx(i)} y1={24} y2={H - 30} />
            <text className="h-tick" x={sx(i)} y={H - 8} textAnchor="middle">{b}</text></g>
        ))}
        <motion.path className="h-line4 h-bm25" d={p(a)} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.25, ease }} />
        <motion.path className="h-line4 h-dense" d={p(d)} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.6, delay: 0.45, ease }} />
        <motion.circle className="h-x4" cx={cx} cy={cy} r={16} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', delay: 1.6, stiffness: 260, damping: 14 }} />
        <motion.circle className="h-dot4" cx={cx} cy={cy} r={4} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.7 }} />
        <motion.text className="h-lab4 h-lab-bm25" x={sx(0) - 4} y={sy(a[0]) - 14} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>BM25</motion.text>
        <motion.text className="h-lab4 h-lab-dense" x={sx(0) - 4} y={sy(d[0]) + 26} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2 }}>Dense A</motion.text>
      </svg>
      <figcaption>From Figure 1: BM25 falls, Dense A rises, and they cross between 4 and 5 words.</figcaption>
    </figure>
  );
}

function Table1({ bucket, setBucket }) {
  const cols = [0, 1, 2, 3, 'all'];
  const val = (s, c) => (c === 'all' ? s.all : s.vals[c]);
  const best = cols.map((c) => Math.max(...SERIES.map((s) => val(s, c))));
  const single = cols.map((c) => Math.max(...SERIES.filter((s) => s.key !== 'hybrid').map((s) => val(s, c))));
  const hl = (c) => (c === bucket ? ' col-hl' : '');
  return (
    <figure className="tbl" id="table-1">
      <div className="tbl-scroll">
        <table>
          <caption><span className="cap-n">Table 1.</span> nDCG@10 by query length in words. <span className="key"><span className="key-best">Bold</span> marks the best value in each column; <span className="key-single">underline</span> marks the best single model. Select a column to focus it in Figure 1.</span></caption>
          <thead>
            <tr><th scope="col" rowSpan={2} className="th-model">Model</th><th scope="colgroup" colSpan={4} className="th-group">Words</th><th scope="col" rowSpan={2} className="col-all th-all">All</th></tr>
            <tr>{BUCKETS.map((b, i) => (
              <th key={b} scope="col" className={`col-${i}${hl(i)}`}>
                <button type="button" className="colbtn" aria-pressed={bucket === i} onClick={() => setBucket(i)}>{b}</button>
              </th>
            ))}</tr>
          </thead>
          <tbody>
            {SERIES.map((s) => (
              <tr key={s.key} className={`row-${s.key}`}>
                <th scope="row"><i className={`sw s-${s.key}`} />{s.name}</th>
                {cols.map((c, j) => {
                  const v = val(s, c);
                  const isBest = v === best[j], isSingle = !isBest && v === single[j];
                  return (
                    <td key={c} className={`${c === 'all' ? 'col-all' : 'col-' + c}${isBest ? ' best' : ''}${isSingle ? ' best-single' : ''}${hl(c)}`}
                      onMouseEnter={() => c !== 'all' && setBucket(c)}>
                      {isBest ? <strong>{f3(v)}</strong> : f3(v)}
                      {isBest && <span className="vh"> (best in column)</span>}
                      {isSingle && <span className="vh"> (best single model)</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </figure>
  );
}

export default function App() {
  const [theme, setTheme] = useState(() => { try { return sessionStorage.getItem('b5-theme') || 'auto'; } catch (e) { return 'auto'; } });
  const [visible, setVisible] = useState({ bm25: true, densea: true, denseb: true, hybrid: true });
  const [bucket, setBucket] = useState(null);
  const active = useActiveSection(SECTIONS);
  const phone = useMedia('(max-width: 760px)');
  const [tocOpen, setTocOpen] = useState(!phone);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { sessionStorage.setItem('b5-theme', theme); } catch (e) {}
  }, [theme]);
  useEffect(() => setTocOpen(!phone), [phone]);

  const flash = (id) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  };
  const cite = (e) => { flash('ref-1'); };

  const toc = [
    ['abstract', '', 'Abstract'], ['s1', '1', 'Introduction'], ['s2', '2', 'Method'], ['s3', '3', 'Results'],
    ['s4', '4', 'Limits'], ['s5', '5', 'Conclusion'], ['references', '', 'References'],
  ];

  return (
    <>
      <a className="skip" href="#main">Skip to the paper</a>
      <motion.div className="progress4" style={{ scaleX: progress }} aria-hidden="true" />
      <header className="topbar">
        <a className="brand" href="#top" aria-label="Tern Lab, top of page">
          <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M3 20 C 9 13, 13 12, 16 16 C 19 12, 23 13, 29 9" /><path d="M16 16 L 14 24" /></svg><span>Tern Lab</span>
        </a>
        <span className="topbar-meta">Research paper<span className="tm-date"> · <time dateTime="2026-11-30">30 November 2026</time></span></span>
        <button className="theme" type="button" data-mode={theme} aria-label={`Colour theme: ${THEMES[theme].toLowerCase()}. Click to change.`}
          onClick={() => setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[theme])}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" /><path className="half" d="M12 4a8 8 0 0 1 0 16z" /></svg>
          <span className="theme-label">{THEMES[theme]}</span>
        </button>
      </header>

      <div className="page" id="top">
        <header className="title-block">
          <motion.div className="title-text" initial="h" animate="s" variants={{ s: { transition: { staggerChildren: 0.08 } } }}>
            {[
              <p className="kicker" key="k">Research paper</p>,
              <h1 key="h">Sparse retrieval beats dense retrieval on short technical queries</h1>,
              <div className="byline" key="b">
                <p className="authors"><span className="au">R. Okafor</span><span className="amp"> and </span><span className="au">M. Lindqvist</span></p>
                <p className="affil">Tern Lab</p>
                <p className="date"><time dateTime="2026-11-30">30 November 2026</time></p>
              </div>,
            ].map((el, i) => (
              <motion.div key={i} variants={{ h: { opacity: 0, y: 16 }, s: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 120, damping: 20 } } }}>{el}</motion.div>
            ))}
          </motion.div>
          <Hero />
        </header>

        <nav className="toc" aria-label="Contents">
          <div className={`toc-box${tocOpen ? ' is-open' : ''}`}>
            <button type="button" className="toc-sum" aria-expanded={tocOpen} onClick={() => setTocOpen((o) => !o)} disabled={!phone}>Contents<span className="toc-pm" aria-hidden="true">{tocOpen ? '−' : '+'}</span></button>
            {tocOpen && (
              <ol>
                {toc.map(([id, n, label]) => (
                  <li key={id}>
                    <a href={`#${id}`} className={active === id ? 'is-active' : ''} onClick={() => phone && setTocOpen(false)}>
                      {active === id && <motion.span layoutId="toc-ind" className="toc-ind" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                      <span className="n">{n}</span>{label}
                    </a>
                    {id === 's3' && (
                      <ol className="sub">
                        <li><a href="#table-1">Table 1</a></li><li><a href="#figure-1">Figure 1</a></li><li><a href="#figure-2">Figure 2</a></li>
                      </ol>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </nav>

        <main id="main" className="paper">
          <section className="abstract" id="abstract" aria-labelledby="h-abs">
            <h2 id="h-abs">Abstract</h2>
            <p>We compare BM25 with two dense retrievers on 4,800 short technical queries.<sup className="sn-ref" id="snr-1"><a href="#fn-1" aria-label="Note 1">1</a></sup><span className="sidenote" id="sn-1"><sup>1</sup> All numbers are made up for this test.</span> BM25 wins on queries of four words or fewer, with nDCG@10 of 0.612 against 0.574. Dense retrieval wins on longer queries. A hybrid with weight 0.35 on BM25 beats both on every length.</p>
            <dl className="stats">
              <div><dt>Queries</dt><dd>4,800</dd></div>
              <div><dt>BM25 vs dense, ≤ 4 words</dt><dd>0.612 <span>vs</span> 0.574</dd></div>
              <div><dt>BM25 weight in the hybrid</dt><dd>0.35</dd></div>
              <div><dt>Hybrid, all queries</dt><dd>0.633</dd></div>
            </dl>
          </section>

          <section id="s1" aria-labelledby="h-s1">
            <h2 id="h-s1"><span className="secn">1</span>Introduction</h2>
            <p>Short queries name exact terms, such as error codes and function names. Dense models blur exact terms <a className="cite" id="cite-1" href="#ref-1" onClick={cite} aria-label="Reference 1">[1]</a>.<span className="sidenote margin-ref"><span className="mr-n">[1]</span> Thakur et al., <cite>BEIR</cite>, 2021.</span> We ask where the crossover sits.</p>
          </section>

          <section id="s2" aria-labelledby="h-s2">
            <h2 id="h-s2"><span className="secn">2</span>Method</h2>
            <p>We score with nDCG at rank 10:</p>
            <div className="equation" id="eq-1"><MBlock tex={TEX.ndcg} /><span className="eq-n">(1)</span></div>
            <p>The hybrid score is <M tex={TEX.hybrid} />, with <M tex={TEX.alpha} /> chosen on a held-out set.</p>
          </section>

          <section id="s3" aria-labelledby="h-s3">
            <h2 id="h-s3"><span className="secn">3</span>Results</h2>
            <Table1 bucket={bucket} setBucket={setBucket} />
            <p>Figure 1 plots nDCG@10 by query length for each model. The BM25 and Dense A lines cross between 4 and 5 words.</p>
            <figure className="fig wide" id="figure-1">
              <Figure1 visible={visible} setVisible={setVisible} bucket={bucket} setBucket={setBucket} />
              <figcaption><span className="cap-n">Figure 1.</span> nDCG@10 by query length for each model. The BM25 and Dense A lines cross between 4 and 5 words. Dense B scores best of the single models on 9+ words, at 0.603. Hover or focus a point for its value; switch a series off and the scale refits.</figcaption>
            </figure>
            <p>Figure 2 plots hybrid nDCG@10 against α from 0 to 1 in steps of 0.05. The peak is 0.633 at <M tex={TEX.alpha} />. Values: 0 0.578, 0.1 0.604, 0.2 0.621, 0.3 0.631, 0.35 0.633, 0.4 0.632, 0.5 0.624, 0.7 0.601, 1.0 0.561.</p>
            <figure className="fig wide" id="figure-2">
              <Figure2 />
              <figcaption><span className="cap-n">Figure 2.</span> Hybrid nDCG@10 against α from 0 to 1. The peak is 0.633 at α = 0.35.</figcaption>
            </figure>
          </section>

          <section id="s4" aria-labelledby="h-s4">
            <h2 id="h-s4"><span className="secn">4</span>Limits</h2>
            <p>All queries are English. Relevance labels come from one annotator per query, with 12% double-labelled (<M tex={TEX.kappa} />).
              <span className="sidenote waffle-note">
                <svg className="waffle" viewBox="0 0 240 60" role="img" aria-label="12 of every 100 queries were double-labelled.">
                  {Array.from({ length: 100 }, (_, i) => (
                    <motion.rect key={i} className={i < 12 ? 'w-on' : 'w-off'} x={Math.floor(i / 5) * 12 + 1} y={(i % 5) * 12 + 1} width={10} height={10} rx={2}
                      whileHover={{ scale: 1.3 }} style={{ transformBox: 'fill-box', transformOrigin: 'center' }} />
                  ))}
                </svg>
                <span className="w-cap"><b>12 in 100</b> queries double-labelled; agreement <M tex={TEX.kappa} />.</span>
              </span>
            </p>
          </section>

          <section id="s5" aria-labelledby="h-s5" className="conclusion">
            <h2 id="h-s5"><span className="secn">5</span>Conclusion</h2>
            <p className="pull">Keep BM25 in the loop.</p>
            <p>A hybrid at <M tex={TEX.alpha} /> is a safe default.</p>
          </section>

          <section id="references" className="refs" aria-labelledby="h-refs">
            <h2 id="h-refs">References</h2>
            <ol>
              <li id="ref-1"><span className="ref-n">[1]</span><span>Thakur et al., <cite>BEIR</cite>, 2021.</span> <a className="back" href="#cite-1" aria-label="Back to citation 1 in the text">↩ cited in §1</a></li>
              <li id="ref-2"><span className="ref-n">[2]</span><span>Robertson and Zaragoza, <cite>The Probabilistic Relevance Framework</cite>, 2009.</span></li>
            </ol>
            <p className="endnote" id="fn-1"><sup>1</sup> All numbers are made up for this test. <a className="back" href="#snr-1" aria-label="Back to note 1">↩</a></p>
          </section>
        </main>
        <footer className="colophon"><p>R. Okafor and M. Lindqvist · Tern Lab · 30 November 2026</p></footer>
      </div>
    </>
  );
}
