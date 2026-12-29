import { REGIONS, IDS, share, isAlert, fmt, code } from './data.js';

// Seeded simulated feed, identical to the R3 build.
export const FEED_SEED = 1332;
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let logId = 0;
const entry = (t, kind, text, r) => ({ id: ++logId, t, kind, text, r });

export function initialFeed() {
  const outs = {}, seq = {}, alert = {};
  REGIONS.forEach((r) => {
    seq[r.id] = r.out;
    outs[r.id] = Array.from({ length: r.out }, (_, i) => ({ id: `${code(r)}-${i + 1}`, start: null, end: null }));
    alert[r.id] = false;
  });
  const log = [entry(0, 'info', [['Feed connected. Snapshot at 18:00: network load '], ['7,320 MW', 1], ['.']], 'all')];
  [...REGIONS].sort((a, b) => b.out - a.out).forEach((r) => {
    log.push(entry(0, r.out ? 'st' : 'en', r.out ? [[`${r.name}: `], [String(r.out), 1], [r.out > 1 ? ' outages open.' : ' outage open.']] : [[`${r.name}: no outages.`]], r.id));
  });
  const loads = REGIONS.map((r) => r.load);
  return { k: 0, loads, outs, seq, alert, log, hist: [{ t: 0, loads }] };
}

export const openOf = (feed, id) => feed.outs[id].filter((o) => !o.end);

// One 2-second tick. `rng` is the shared seeded generator; the step is pure apart from it.
export function step(feed, rng) {
  const k = feed.k + 1, t = k * 2;
  const loads = feed.loads.map((v) => v * (1 + (rng() * 2 - 1) * 0.01));
  const outs = { ...feed.outs }, seq = { ...feed.seq }, alert = { ...feed.alert };
  const fresh = [];
  if (k % 10 === 0) {
    const u = rng(), ri = Math.floor(rng() * 5), kd = rng();
    if (u < 0.6) {
      const r = REGIONS[ri];
      const list = outs[r.id].map((o) => ({ ...o }));
      const open = list.filter((o) => !o.end);
      if (open.length && kd < 0.5) {
        open[0].end = t;
        fresh.push(entry(t, 'en', [['Outage '], [open[0].id, 1], [` ended in ${r.name}. ${open.length - 1} open.`]], r.id));
      } else {
        seq[r.id] += 1;
        const o = { id: `${code(r)}-${seq[r.id]}`, start: t, end: null };
        list.push(o);
        fresh.push(entry(t, 'st', [['Outage '], [o.id, 1], [` started in ${r.name}. ${open.length + 1} open.`]], r.id));
      }
      outs[r.id] = list;
    }
  }
  REGIONS.forEach((r, i) => {
    const p = share(loads[i], r.cap), on = isAlert(p);
    if (on && !alert[r.id]) fresh.push(entry(t, 'al', [[`${r.name} passed 90% of capacity: `], [`${Math.round(p)}%`, 1], [`, ${fmt(loads[i])} MW.`]], r.id));
    if (!on && alert[r.id]) fresh.push(entry(t, 'en', [[`${r.name} back to `], [`${Math.round(p)}%`, 1], [', alert cleared.']], r.id));
    alert[r.id] = on;
  });
  const hist = [...feed.hist, { t, loads }].slice(-400);
  const log = [...fresh.reverse(), ...feed.log].slice(0, 80);
  return { k, loads, outs, seq, alert, log, hist };
}

export const netOf = (loads) => loads.reduce((a, b) => a + b, 0);
export { IDS };
