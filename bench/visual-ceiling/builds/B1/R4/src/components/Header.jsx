import { motion } from "motion/react";
import { Logo } from "./Icons.jsx";

const C = [ // container stack: x, y, colour class
  [180, 214, "c4"], [260, 214, "c1"], [340, 214, "c2"], [420, 214, "c3"],
  [220, 182, "c2"], [300, 182, "c5"], [380, 182, "c1"],
  [260, 150, "c3"], [340, 150, "c4"],
  [300, 118, "c1"],
];

function Harbour() {
  return (
    <svg className="harbour" viewBox="0 0 520 300" aria-hidden="true">
      <motion.circle className="sun" cx="404" cy="96" r="38" initial={{ cy: 150, opacity: 0 }} animate={{ cy: 96, opacity: 0.9 }} transition={{ duration: 1.6, ease: [0.2, 0.7, 0.2, 1] }} />
      <g className="crane">
        <path d="M84 280V64M84 64h170M84 96l40-32M118 64v34" />
        <motion.g animate={{ x: [0, 60, 60, 0, 0] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", times: [0, 0.35, 0.5, 0.85, 1] }}>
          <path d="M150 64v12" />
          <motion.path d="M150 76v52" strokeWidth="1.6" animate={{ d: ["M150 76v52", "M150 76v30", "M150 76v52"] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }} />
          <motion.rect x="138" width="24" height="10" rx="1" fill="#e8e1d3" stroke="none" animate={{ y: [128, 106, 128] }} transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }} />
        </motion.g>
      </g>
      <g>
        {C.map(([x, y, c], i) => (
          <motion.g key={i} initial={{ y: -40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 + i * 0.08, type: "spring", stiffness: 260, damping: 22 }}>
            <rect className={c} x={x} y={y} width="78" height="30" rx="2" />
            <path className="rib" d={[16, 32, 48, 64].map((d) => `M${x + d} ${y + 4}v22`).join("")} />
          </motion.g>
        ))}
      </g>
      <path d="M150 246h370v6H164z" fill="#e8e1d3" opacity=".9" />
      <motion.path className="wave" d="M-120 272c40-8 80-8 120 0s80 8 120 0 80-8 120 0 80 8 120 0 80-8 120 0 80 8 120 0" animate={{ x: [0, 240] }} transition={{ duration: 12, repeat: Infinity, ease: "linear" }} />
    </svg>
  );
}

export default function Header() {
  return (
    <header className="band" id="top">
      <div className="wrap">
        <div className="band-top">
          <a className="brand" href="#top" aria-label="Harbourline Freight">
            <Logo />
            <span className="brand-name">Harbourline Freight<small>Board paper</small></span>
          </a>
          <span className="stamp">15 October 2026</span>
        </div>
        <div className="band-body">
          <div>
            <motion.h1 initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: [0.2, 0.7, 0.2, 1] }}>
              <span className="l1">Q3 FY2027</span> <em>business review</em>
              <span className="yr">Harbourline Freight</span>
            </motion.h1>
            <motion.ul className="meta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5, duration: 0.8 }}>
              <li><b>Period</b>Q3 FY2027</li>
              <li><b>Audience</b>The board</li>
              <li><b>Date</b><time dateTime="2026-10-15">15 October 2026</time></li>
            </motion.ul>
          </div>
          <Harbour />
        </div>
      </div>
    </header>
  );
}
