/* R3: plain script. Responsive SVG charts, tooltips, entrance motion, scrollspy, theme. */
(() => {
  "use strict";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"];
  const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September"];
  const REVENUE = [101.2, 104.8, 109.9, 112.4, 116.3, 121.0, 129.5, 137.8, 145.3];
  const FUEL = [182, 185, 189, 196, 204, 211, 219, 226, 231];
  const SURCH = [100, 100, 101, 102, 104, 106, 108, 110, 112];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const r1 = (v) => Math.round(v * 10) / 10;

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  const txt = (parent, x, y, s, cls, anchor) => {
    const t = el("text", { x: r1(x), y: r1(y), class: cls }, parent);
    if (anchor) t.setAttribute("text-anchor", anchor);
    t.textContent = s;
    return t;
  };
  function smooth(pts) {
    let d = `M${r1(pts[0][0])},${r1(pts[0][1])}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += ` C${r1(c1[0])},${r1(c1[1])} ${r1(c2[0])},${r1(c2[1])} ${r1(p2[0])},${r1(p2[1])}`;
    }
    return d;
  }

  /* ---------- tooltip shared by line charts ---------- */
  function makeTip(host) {
    const tip = document.createElement("div");
    tip.className = "htip";
    tip.setAttribute("role", "status");
    tip.setAttribute("aria-live", "polite");
    host.appendChild(tip);
    return tip;
  }
  function placeTip(host, tip, x, y, html, svgW) {
    tip.innerHTML = html;
    const scale = host.clientWidth / svgW;
    const px = x * scale, py = y * scale;
    tip.classList.add("on");
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let left = px - w / 2, top = py - h - 18;
    if (px + w / 2 > host.clientWidth - 4) { left = px - w - 18; top = py - h / 2; }
    if (left < 4) left = 4;
    if (top < 0) top = py + 18;
    tip.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }

  /* ---------- revenue chart ---------- */
  function revenue(host) {
    const W = Math.max(300, Math.round(host.clientWidth));
    const mob = W < 520;
    const H = mob ? 300 : 430;
    const [L, R, T, B] = mob ? [34, 12, 56, 32] : [52, 24, 70, 42];
    const lo = 90, hi = 152, pw = W - L - R, ph = H - T - B, step = pw / 9;
    const X = (i) => L + (i + 0.5) * step;
    const Y = (v) => T + ph * (1 - (v - lo) / (hi - lo));
    const pts = REVENUE.map((v, i) => [X(i), Y(v)]);
    host.querySelectorAll("svg, .htip").forEach((n) => n.remove());
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart chart-rev", role: "img", tabindex: "0",
      "aria-label": "Line chart of monthly revenue, January to September FY2027, rising from AUD 101.2 m to AUD 145.3 m. Use the arrow keys to step through months." });
    host.prepend(svg);
    const defs = el("defs", {}, svg);
    const g = el("linearGradient", { id: "revGrad", x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    el("stop", { offset: 0, class: "g-top" }, g); el("stop", { offset: 1, class: "g-bot" }, g);
    const ql = mob ? [["Q1", ""], ["Q2", "349.7"], ["Q3", "412.6"]] : [["Q1", ""], ["Q2", "AUD 349.7 m"], ["Q3", "AUD 412.6 m · best on record"]];
    for (let q = 0; q < 3; q++) {
      const x0 = L + q * 3 * step;
      el("rect", { class: `band band-${q}`, x: r1(x0), y: T - 30, width: r1(3 * step), height: ph + 30 }, svg);
      if (q) el("line", { class: "q-sep", x1: r1(x0), x2: r1(x0), y1: T - 30, y2: T + ph }, svg);
      const t = el("text", { class: "q-lab" + (q === 2 ? " q-now" : ""), x: r1(x0 + 10), y: T - 10 }, svg);
      const a = el("tspan", { class: "q-n" }, t); a.textContent = ql[q][0];
      if (ql[q][1]) { const b = el("tspan", { dx: 8 }, t); b.textContent = ql[q][1]; }
    }
    for (const t of [100, 120, 140]) {
      el("line", { class: "grid", x1: L, x2: W - R, y1: r1(Y(t)), y2: r1(Y(t)) }, svg);
      txt(svg, L - 8, Y(t) + 4, t, "ax ax-y");
    }
    txt(svg, L - 8, T - 44, "AUD m", "ax ax-unit");
    const line = smooth(pts);
    el("path", { class: "area", d: `${line} L${r1(pts[8][0])},${T + ph} L${r1(pts[0][0])},${T + ph} Z`, fill: "url(#revGrad)" }, svg);
    el("path", { class: "line draw", pathLength: 1, d: line }, svg);
    MONTHS.forEach((m, i) => txt(svg, X(i), H - 12, mob ? m[0] : m, "ax ax-x"));
    // annotation on September
    const [sx, sy] = pts[8];
    const an = el("g", { class: "annot" }, svg);
    if (!mob) {
      el("path", { d: `M${r1(sx - 10)},${r1(sy)} L${r1(sx - 26)},${r1(sy)}` }, an);
      txt(an, sx - 34, sy - 16, "September", "annot-k", "end");
      txt(an, sx - 34, sy + 8, "AUD 145.3 m", "annot-v", "end");
    } else {
      const ay = T + ph - 34;
      el("path", { d: `M${r1(sx)},${r1(sy + 9)} V${r1(ay - 30)}` }, an);
      txt(an, sx - 4, ay - 12, "Sep", "annot-k", "end");
      txt(an, sx - 4, ay + 8, "145.3", "annot-v", "end");
    }
    const guide = el("line", { class: "guide", y2: T + ph }, svg);
    const dots = pts.map(([x, y], i) => {
      if (i === 8) el("circle", { class: "pulse", cx: r1(x), cy: r1(y), r: 7 }, svg);
      const c = el("circle", { class: "dot" + (i === 8 ? " dot-last" : ""), cx: r1(x), cy: r1(y), r: i === 8 ? 6 : 4.5, style: `--i:${i}` }, svg);
      if (i === 8) c.id = "revenue-sep";
      return c;
    });
    const tip = makeTip(host);
    const show = (i) => {
      if (i == null) { svg.classList.remove("hovering"); tip.classList.remove("on"); dots.forEach((d) => d.classList.remove("on")); return; }
      svg.classList.add("hovering");
      svg.classList.toggle("on-last", i === 8);
      dots.forEach((d, j) => d.classList.toggle("on", j === i));
      guide.setAttribute("x1", r1(X(i))); guide.setAttribute("x2", r1(X(i))); guide.setAttribute("y1", r1(pts[i][1]));
      const qn = i < 3 ? "Q1" : i < 6 ? "Q2" : "Q3";
      placeTip(host, tip, X(i), pts[i][1],
        `<span class="k">${MONTHS_LONG[i]} · ${qn}</span><span class="v">AUD ${REVENUE[i].toFixed(1)} m</span>`, W);
    };
    wireHover(svg, W, L, step, 9, show);
    return svg;
  }

  /* ---------- fuel chart ---------- */
  function fuel(host) {
    const W = Math.max(300, Math.round(host.clientWidth));
    const mob = W < 520;
    const H = mob ? 310 : 450;
    const [L, R, T, B] = mob ? [38, 38, 46, 32] : [58, 64, 54, 42];
    const lo = 172, hi = 258, k = 1.82;
    const pw = W - L - R, ph = H - T - B, step = pw / 9;
    const X = (i) => L + (i + 0.5) * step;
    const Y = (v) => T + ph * (1 - (v - lo) / (hi - lo));
    const fp = FUEL.map((v, i) => [X(i), Y(v)]);
    const sp = SURCH.map((v, i) => [X(i), Y(v * k)]);
    host.querySelectorAll("svg, .htip").forEach((n) => n.remove());
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, class: "chart chart-fuel", role: "img", tabindex: "0",
      "aria-label": "Two-line chart. Fuel rose from 182 to 231 cents per litre; the surcharge index rose from 100 to 112. The lines start together in January and the gap widens to September. Use the arrow keys to step through months." });
    host.prepend(svg);
    const defs = el("defs", {}, svg);
    const pat = el("pattern", { id: "fuelHatch", width: 7, height: 7, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 7, class: "hatch" }, pat);
    for (const t of [180, 200, 220, 240]) {
      el("line", { class: "grid", x1: L, x2: W - R, y1: r1(Y(t)), y2: r1(Y(t)) }, svg);
      txt(svg, L - 8, Y(t) + 4, t, "ax ax-y");
    }
    for (const t of [100, 110, 120, 130]) txt(svg, W - R + 8, Y(t * k) + 4, t, "ax ax-y2");
    txt(svg, mob ? L - 30 : L - 40, T - 26, mob ? "c/L" : "cents per litre", "ax ax-unit2 fuel-c");
    txt(svg, mob ? W - R + 30 : W - R + 40, T - 26, "index", "ax ax-unit sur-c");
    const risk = el("g", { class: "risk" }, svg);
    el("line", { x1: L, x2: W - R, y1: r1(Y(250)), y2: r1(Y(250)) }, risk);
    txt(risk, L + 8, Y(250) - 7, mob ? "Risk: 250 c by Dec" : "Risk: fuel could reach 250 cents by December");
    const gap = smooth(fp) + " L" + sp.slice().reverse().map(([x, y]) => `${r1(x)},${r1(y)}`).join(" L") + " Z";
    el("path", { class: "gap", d: gap, fill: "url(#fuelHatch)" }, svg);
    el("path", { class: "line line-sur draw", pathLength: 1, d: smooth(sp) }, svg);
    el("path", { class: "line line-fuel draw", pathLength: 1, d: smooth(fp) }, svg);
    MONTHS.forEach((m, i) => txt(svg, X(i), H - 12, mob ? m[0] : m, "ax ax-x"));
    const [x, yf] = fp[8], ys = sp[8][1], bx = x + (mob ? 9 : 14), mid = (yf + ys) / 2;
    const ga = el("g", { class: "gap-annot" }, svg);
    el("path", { d: `M${r1(bx - 4)},${r1(yf)} h4 V${r1(ys)} h-4` }, ga);
    if (!mob) {
      txt(ga, x - 22, mid - 4, "The gap", "gap-k", "end");
      txt(ga, x - 22, mid + 14, "Fuel rose faster", "gap-v", "end");
      txt(ga, x - 22, mid + 30, "than our surcharge", "gap-v", "end");
      txt(svg, x - 10, yf - 14, "Fuel 231 c", "end-lab fuel-c", "end");
      txt(svg, x - 10, ys + 24, "Surcharge 112", "end-lab sur-c", "end");
    } else {
      txt(ga, bx - 10, mid + 5, "Gap", "gap-k gap-k-m", "end");
    }
    const guide = el("line", { class: "guide", y2: T + ph }, svg);
    const dots = [];
    for (let i = 0; i < 9; i++) {
      dots.push([
        el("circle", { class: "dot dot-sur", cx: r1(X(i)), cy: r1(sp[i][1]), r: i === 8 ? 5 : 3.5, style: `--i:${i}` }, svg),
        el("circle", { class: "dot dot-fuel", cx: r1(X(i)), cy: r1(fp[i][1]), r: i === 8 ? 5 : 3.5, style: `--i:${i}` }, svg),
      ]);
    }
    const tip = makeTip(host);
    const show = (i) => {
      if (i == null) { svg.classList.remove("hovering"); tip.classList.remove("on"); dots.flat().forEach((d) => d.classList.remove("on")); return; }
      svg.classList.add("hovering");
      dots.forEach((pair, j) => pair.forEach((d) => d.classList.toggle("on", j === i)));
      guide.setAttribute("x1", r1(X(i))); guide.setAttribute("x2", r1(X(i))); guide.setAttribute("y1", r1(fp[i][1]));
      placeTip(host, tip, X(i), fp[i][1],
        `<span class="k">${MONTHS_LONG[i]}</span><span class="v"><i class="sw fuel"></i>Fuel ${FUEL[i]} c/L</span><span class="v"><i class="sw sur"></i>Surcharge ${SURCH[i]}</span>`, W);
    };
    wireHover(svg, W, L, step, 9, show);
    return svg;
  }

  function wireHover(svg, W, L, step, n, show) {
    let cur = null;
    const idxAt = (e) => {
      const r = svg.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * W;
      return Math.max(0, Math.min(n - 1, Math.floor((x - L) / step)));
    };
    svg.addEventListener("pointermove", (e) => { const i = idxAt(e); if (i !== cur) { cur = i; show(i); } });
    svg.addEventListener("pointerleave", () => { cur = null; show(null); });
    svg.addEventListener("focus", () => { cur = n - 1; show(cur); });
    svg.addEventListener("blur", () => { cur = null; show(null); });
    svg.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        cur = Math.max(0, Math.min(n - 1, (cur ?? n - 1) + (e.key === "ArrowRight" ? 1 : -1)));
        show(cur);
      }
    });
  }

  /* ---------- donut ---------- */
  function donut() {
    const wrap = document.querySelector(".donut-wrap");
    if (!wrap) return;
    const segs = [...wrap.querySelectorAll(".seg")];
    const items = [...wrap.querySelectorAll(".legend li")];
    const keys = segs.map((s) => s.dataset.key);
    const center = wrap.querySelector(".donut-c");
    const setActive = (k) => {
      wrap.classList.toggle("focus", !!k);
      segs.forEach((s) => s.classList.toggle("on", s.dataset.key === k));
      items.forEach((li) => li.classList.toggle("on", li.dataset.key === k));
      center.querySelectorAll("div").forEach((d) => d.classList.toggle("show", k ? d.dataset.key === k : d.classList.contains("main")));
    };
    [...segs, ...items].forEach((n) => {
      n.addEventListener("pointerenter", () => setActive(n.dataset.key));
      n.addEventListener("pointerleave", () => setActive(null));
      n.addEventListener("focus", () => setActive(n.dataset.key));
      n.addEventListener("blur", () => setActive(null));
    });
    return keys;
  }

  /* ---------- entrance motion ---------- */
  function countUp(node) {
    const target = node.dataset.count, dec = (target.split(".")[1] || "").length;
    const v = parseFloat(target.replace(/,/g, ""));
    const comma = target.includes(",");
    const fmt = (x) => { const s = x.toFixed(dec); return comma ? Number(s).toLocaleString("en-AU", { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s; };
    if (reduce) { node.textContent = target; return; }
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      node.textContent = p < 1 ? fmt(v * e) : target;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  function entrances() {
    const nodes = document.querySelectorAll(".reveal");
    if (reduce || !("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("in"));
      return;
    }
    document.documentElement.classList.add("js-motion");
    const io = new IntersectionObserver((entries) => {
      for (const en of entries) {
        if (!en.isIntersecting) continue;
        en.target.classList.add("in");
        setTimeout(() => en.target.classList.add("settled"), 2600);
        en.target.querySelectorAll("[data-count]").forEach(countUp);
        io.unobserve(en.target);
      }
    }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
    nodes.forEach((n) => io.observe(n));
  }

  /* ---------- nav: scrollspy, indicator, progress ---------- */
  function nav() {
    const links = [...document.querySelectorAll(".nav ol a")];
    const ind = document.querySelector(".nav-ind");
    const bar = document.querySelector(".nav-progress i");
    const secs = links.map((a) => document.querySelector(a.getAttribute("href")));
    let active = -1;
    const moveInd = () => {
      const a = links[active];
      if (!a) { ind.style.opacity = 0; return; }
      const r = a.getBoundingClientRect(), pr = a.closest("ol").getBoundingClientRect();
      ind.style.opacity = 1;
      ind.style.transform = `translateX(${r.left - pr.left + a.closest("ol").scrollLeft}px)`;
      ind.style.width = r.width + "px";
    };
    const onScroll = () => {
      const h = document.documentElement;
      const p = h.scrollTop / Math.max(1, h.scrollHeight - h.clientHeight);
      bar.style.transform = `scaleX(${p})`;
      const line = innerHeight * 0.35;
      let idx = -1;
      secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= line) idx = i; });
      if (h.scrollTop + h.clientHeight >= h.scrollHeight - 4) idx = secs.length - 1;
      if (idx !== active) {
        active = idx;
        links.forEach((a, i) => { a.classList.toggle("active", i === idx); if (i === idx) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
        moveInd();
        const a = links[idx];
        if (a) { const ol = a.closest("ol"); const off = a.offsetLeft - ol.clientWidth / 2 + a.offsetWidth / 2; ol.scrollTo({ left: off, behavior: reduce ? "auto" : "smooth" }); }
      }
      document.querySelector(".nav").classList.toggle("stuck", h.scrollTop > document.querySelector(".band").offsetHeight - 2);
    };
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", moveInd);
    links[0].closest("ol").addEventListener("scroll", moveInd, { passive: true });
    onScroll();
  }

  /* ---------- theme ---------- */
  function theme() {
    const btn = document.querySelector(".theme");
    const order = ["auto", "light", "dark"];
    const label = { auto: "Auto", light: "Light", dark: "Dark" };
    let cur = "auto";
    try { cur = localStorage.getItem("hl-theme") || "auto"; } catch (e) {}
    const apply = () => {
      if (cur === "auto") document.documentElement.removeAttribute("data-theme");
      else document.documentElement.setAttribute("data-theme", cur);
      btn.querySelector("span").textContent = label[cur];
      btn.setAttribute("aria-label", `Colour theme: ${label[cur]}. Change theme`);
      btn.dataset.mode = cur;
    };
    btn.addEventListener("click", () => {
      cur = order[(order.indexOf(cur) + 1) % 3];
      try { localStorage.setItem("hl-theme", cur); } catch (e) {}
      apply();
    });
    apply();
  }

  /* ---------- boot ---------- */
  const rh = document.getElementById("revenue-chart");
  const fh = document.getElementById("fuel-chart");
  rh.querySelector("noscript")?.remove();
  revenue(rh); fuel(fh);
  let lastW = [rh.clientWidth, fh.clientWidth];
  new ResizeObserver(() => {
    if (Math.abs(rh.clientWidth - lastW[0]) > 2) { lastW[0] = rh.clientWidth; revenue(rh); }
    if (Math.abs(fh.clientWidth - lastW[1]) > 2) { lastW[1] = fh.clientWidth; fuel(fh); }
  }).observe(document.body);
  donut();
  theme();
  entrances();
  nav();
})();
