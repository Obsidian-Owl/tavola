(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // Theme: auto -> light -> dark -> auto. Remembered for the session only.
  const btn = $('.theme');
  const labels = { auto: 'Auto', light: 'Light', dark: 'Dark' };
  const setTheme = (m) => {
    root.dataset.theme = m;
    btn.dataset.mode = m;
    $('.theme-label', btn).textContent = labels[m];
    btn.setAttribute('aria-label', `Colour theme: ${labels[m].toLowerCase()}. Click to change.`);
    try { sessionStorage.setItem('b5-theme', m); } catch (e) {}
  };
  try { const saved = sessionStorage.getItem('b5-theme'); if (saved) setTheme(saved); } catch (e) {}
  btn.addEventListener('click', () => setTheme({ auto: 'light', light: 'dark', dark: 'auto' }[root.dataset.theme] || 'auto'));

  // Contents: collapsed by default on phones.
  const tocBox = $('.toc-box');
  const mq = matchMedia('(max-width: 760px)');
  const syncToc = () => { tocBox.open = !mq.matches; };
  syncToc();
  mq.addEventListener('change', syncToc);
  $$('.toc a').forEach((a) => a.addEventListener('click', () => { if (mq.matches) tocBox.open = false; }));

  // Reading progress and active section.
  const bar = $('.progress span');
  const sections = $$('.paper > section');
  const links = new Map($$('.toc > details > ol > li > a').map((a) => [a.getAttribute('href').slice(1), a]));
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const h = root.scrollHeight - innerHeight;
    bar.style.setProperty('--p', h > 0 ? Math.min(1, scrollY / h) : 0);
    let current = sections[0].id;
    for (const s of sections) if (s.getBoundingClientRect().top < innerHeight * 0.35) current = s.id;
    if (innerHeight + scrollY >= root.scrollHeight - 4) current = sections[sections.length - 1].id;
    links.forEach((a, id) => a.classList.toggle('is-active', id === current));
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Citation: smooth scroll, then flash the reference even if it is already the :target.
  $$('a.cite, a.back, .toc a').forEach((a) => a.addEventListener('click', () => {
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    t.style.animation = 'none'; void t.offsetWidth; t.style.animation = '';
  }));

  // Charts: one active point per chart, driven by pointer or keys.
  $$('.chart').forEach((chart) => {
    const pts = $$('.pt', chart);
    const visible = () => pts.filter((p) => getComputedStyle(p).visibility !== 'hidden');
    const clear = () => pts.forEach((p) => p.classList.remove('is-on'));
    pts.forEach((p) => {
      p.addEventListener('keydown', (e) => {
        const vis = visible();
        const i = vis.indexOf(p);
        let next = null;
        if (e.key === 'ArrowRight') next = vis[(i + 1) % vis.length];
        if (e.key === 'ArrowLeft') next = vis[(i - 1 + vis.length) % vis.length];
        if (e.key === 'Escape') { p.blur(); clear(); }
        if (next) { e.preventDefault(); next.focus(); }
      });
      p.addEventListener('focus', () => { clear(); p.classList.add('is-on'); link(p, true); });
      p.addEventListener('blur', () => { p.classList.remove('is-on'); link(p, false); });
      p.addEventListener('mouseenter', () => link(p, true));
      p.addEventListener('mouseleave', () => link(p, false));
    });
    // Figure 2: snap to the nearest reported alpha anywhere over the plot.
    if (chart.dataset.fig === '2') {
      const scrub = document.createElement('span');
      scrub.className = 'scrub';
      chart.appendChild(scrub);
      chart.addEventListener('pointermove', (e) => {
        if (e.target.closest('.pt')) return;
        const r = chart.getBoundingClientRect();
        const x = e.clientX - r.left;
        let best = null, bd = Infinity;
        pts.forEach((p) => { const d = Math.abs(p.offsetLeft - x); if (d < bd) { bd = d; best = p; } });
        clear();
        if (best && bd < r.width * 0.08) { best.classList.add('is-on'); scrub.style.left = best.offsetLeft + 'px'; scrub.style.opacity = 0.6; }
        else scrub.style.opacity = 0;
      });
      chart.addEventListener('pointerleave', () => { clear(); scrub.style.opacity = 0; });
    }
  });

  // Linked view: a Figure 1 point lights its column in Table 1, and a table column lights its points.
  const bucketIndex = { '1–2': 0, '3–4': 1, '5–8': 2, '9+': 3 };
  function link(p, on) {
    if (!p.dataset.bucket) return;
    const c = bucketIndex[p.dataset.bucket];
    $$(`#table-1 [data-col="${c}"]`).forEach((el) => el.classList.toggle('col-hl', on));
    const row = $(`#table-1 .row-${p.dataset.series}`);
    if (row) row.classList.toggle('row-hl', on);
  }
  $$('#table-1 td[data-col], #table-1 th[data-col]').forEach((cell) => {
    const c = cell.dataset.col;
    if (c === 'all') return;
    const bucket = Object.keys(bucketIndex)[c];
    cell.addEventListener('mouseenter', () => {
      $$(`#table-1 [data-col="${c}"]`).forEach((el) => el.classList.add('col-hl'));
      $$(`.pt[data-bucket="${bucket}"]`).forEach((p) => p.classList.add('is-ghost'));
    });
    cell.addEventListener('mouseleave', () => {
      $$(`#table-1 [data-col="${c}"]`).forEach((el) => el.classList.remove('col-hl'));
      $$('.pt.is-ghost').forEach((p) => p.classList.remove('is-ghost'));
    });
  });
})();
