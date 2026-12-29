import Header from "./components/Header.jsx";
import Nav from "./components/Nav.jsx";
import Kpis from "./components/Kpis.jsx";
import Revenue from "./components/RevenueChart.jsx";
import FuelChart from "./components/FuelChart.jsx";
import Regions from "./components/Regions.jsx";
import Donut from "./components/Donut.jsx";
import Reveal from "./components/Reveal.jsx";
import { Up, Down } from "./components/Icons.jsx";
import { TABLE, WELL, RISKS } from "./data.js";
import { motion } from "motion/react";

const Eyebrow = ({ n, children }) => <p className="eyebrow"><b>{n}</b> {children}</p>;

function Words({ text, className, delay = 0 }) {
  // headline words rise in sequence
  return text.map((w, i) => (
    <motion.span key={i} className={`w ${w.c || ""}`} initial={{ opacity: 0, y: "0.4em" }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
      transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1], delay: delay + i * 0.045 }}>{w.t}{" "}</motion.span>
  ));
}

const HEAD = [
  { t: "Revenue" }, { t: "grew" }, { t: "18%", c: "hl" }, { t: "on" }, { t: "Q2" }, { t: "to" }, { t: "AUD\u00a0412.6\u00a0m,", c: "hl" },
  { t: "the" }, { t: "best" }, { t: "quarter" }, { t: "on" }, { t: "record." },
];

export default function App() {
  return (
    <>
      <Header />
      <Nav />
      <main>
        <section className="headline" id="overview" aria-labelledby="overview-h">
          <div className="wrap">
            <Eyebrow n="01">Headline</Eyebrow>
            <h2 id="overview-h" className="sr">Headline</h2>
            <div className="head-grid">
              <p className="big"><Words text={HEAD} /></p>
              <Reveal as="p" className="big-sub" delay={0.6}>Margin fell because <span className="warn">fuel rose faster than our surcharge.</span></Reveal>
            </div>
            <Kpis />
          </div>
        </section>

        <section id="revenue" aria-labelledby="revenue-h">
          <div className="wrap">
            <Eyebrow n="02">Revenue</Eyebrow>
            <div className="sec-head"><div>
              <h2 id="revenue-h">Revenue by month, FY2027</h2>
              <p className="lede">Nine months of growth, January to September. <strong>Q3 was the best quarter on record.</strong></p>
            </div></div>
            <Reveal><Revenue /></Reveal>
          </div>
        </section>

        <section id="regions" aria-labelledby="regions-h">
          <div className="wrap">
            <Eyebrow n="03">Regions and costs</Eyebrow>
            <div className="sec-head"><div><h2 id="regions-h">Where revenue came from, and where it went</h2></div></div>
            <div className="duo">
              <Reveal className="card panel" id="regions-chart">
                <h3>Revenue by region, Q3</h3>
                <p className="sub">AUD m, largest first. New South Wales was the largest region.</p>
                <Regions />
              </Reveal>
              <Reveal className="card panel" id="costs" delay={0.12}>
                <h3>Cost mix, Q3</h3>
                <p className="sub">Share of cost. Wages were the largest cost.</p>
                <Donut />
              </Reveal>
            </div>
          </div>
        </section>

        <section id="fuel" aria-labelledby="fuel-h">
          <div className="wrap">
            <Eyebrow n="04">Fuel and margin</Eyebrow>
            <div className="sec-head"><div>
              <h2 id="fuel-h">Fuel price against surcharge, FY2027</h2>
              <p className="lede">EBIT margin fell to 9.8% because <strong>fuel rose faster than our surcharge.</strong></p>
            </div></div>
            <Reveal className="card chart-card">
              <FuelChart />
              <div className="chart-foot">
                <span><span className="key" style={{ "--c": "var(--flare)" }}><i />Fuel, cents per litre (left)</span><span className="key" style={{ "--c": "var(--teal)" }}><i />Surcharge, index (right)</span></span>
                <span>Axes set so both lines start together in January</span>
              </div>
              <div className="fuel-note">
                <div className="stat"><div className="k">Fuel, September</div><div className="v num">231 <small>c/L</small></div><div className="s">From 182 in January</div></div>
                <div className="stat"><div className="k">Surcharge index, September</div><div className="v num">112</div><div className="s">From 100 in January</div></div>
                <div className="stat"><div className="k">EBIT margin, Q3</div><div className="v num">9.8%</div><div className="s">Down 1.6 pts from 11.4% in Q2</div></div>
              </div>
            </Reveal>
          </div>
        </section>

        <section id="numbers" aria-labelledby="numbers-h">
          <div className="wrap">
            <Eyebrow n="05">Key numbers</Eyebrow>
            <div className="sec-head"><div><h2 id="numbers-h">Q3 against Q2</h2></div></div>
            <Reveal className="card tbl-card">
              <table>
                <caption>Key numbers, Q3 against Q2</caption>
                <thead><tr><th scope="col">Measure</th><th scope="col">Q2</th><th scope="col">Q3</th><th scope="col">Change</th></tr></thead>
                <tbody>
                  {TABLE.map((r, i) => (
                    <motion.tr key={r.m} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.2 + i * 0.08 }}>
                      <th scope="row">{r.m}</th><td>{r.q2}</td><td className="q3">{r.q3}</td>
                      <td className={r.dir === "up" ? "up-t" : "down-t"}><span className="chip">{r.dir === "up" ? <Up /> : <Down />}{r.ch}</span></td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </Reveal>
          </div>
        </section>

        <section id="quarter" aria-labelledby="quarter-h">
          <div className="wrap">
            <Eyebrow n="06">The quarter</Eyebrow>
            <div className="sec-head"><div><h2 id="quarter-h">What went well, and the risks ahead</h2></div></div>
            <div className="two">
              {[["well", "What went well", WELL], ["risk", "Risks", RISKS]].map(([k, title, items], c) => (
                <Reveal as="article" key={k} className={`card lst ${k}`} aria-labelledby={`${k}-h`} delay={c * 0.12}>
                  <h3 id={`${k}-h`}><span className="ic">{k === "well"
                    ? <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5l4 4 8-9" /></svg>
                    : <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 3l8 14H2z" /><path d="M10 8.5v3.5M10 14.6v.1" /></svg>}
                  </span>{title}</h3>
                  <ol>
                    {items.map((t, i) => (
                      <motion.li key={t} initial={{ opacity: 0, y: 10 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.25 + i * 0.1 + c * 0.12 }}>{t}</motion.li>
                    ))}
                  </ol>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        <section id="asks" aria-labelledby="asks-h">
          <div className="wrap">
            <Reveal as="aside" className="asks" aria-labelledby="asks-h">
              <Eyebrow n="07">Decisions</Eyebrow>
              <h2 id="asks-h">Asks of the board</h2>
              <ol>
                <motion.li whileHover={{ y: -4 }}><strong>Approve a surcharge review in November.</strong><span className="ask-fig">November</span></motion.li>
                <motion.li whileHover={{ y: -4 }}><strong>Approve AUD 14 m for 40 electric vans in Sydney.</strong><span className="ask-fig">AUD 14 m <em>·</em> 40 vans</span></motion.li>
              </ol>
            </Reveal>
          </div>
        </section>
      </main>
      <footer id="end">
        <div className="wrap">
          <span>Harbourline Freight · Q3 FY2027 business review · For the board, <time dateTime="2026-10-15">15 October 2026</time></span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </>
  );
}
