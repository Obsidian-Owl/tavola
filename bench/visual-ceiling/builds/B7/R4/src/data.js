import MAP from './map.json';
export { MAP };
// Content from the brief: the 18:00 snapshot.
export const REGIONS = [
  { id: 'north', name: 'North', load: 1240, cap: 1600, out: 2, ren: 41 },
  { id: 'central', name: 'Central', load: 2910, cap: 3300, out: 5, ren: 28 },
  { id: 'south', name: 'South', load: 1580, cap: 2000, out: 1, ren: 52 },
  { id: 'coast', name: 'Coast', load: 980, cap: 1400, out: 0, ren: 63 },
  { id: 'highlands', name: 'Highlands', load: 610, cap: 900, out: 3, ren: 74 },
];
export const IDS = REGIONS.map((r) => r.id);
export const HOURS = [[0, 4820], [3, 4210], [6, 5390], [9, 6640], [12, 6980], [15, 7120], [18, 7320]];
export const NET_CAP = 9200; // sum of capacities
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
export const share = (load, cap) => (load / cap) * 100;
// Alert when the share, shown in whole percent, is above 90%.
export const isAlert = (p) => Math.round(p) > 90;
export const bucket = (p) => (isAlert(p) ? 'u4' : p >= 85 ? 'u3' : p >= 75 ? 'u2' : 'u1');
export const clock = (sec) => {
  const m = Math.floor(sec / 60), s = sec % 60;
  return `18:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
};
export const code = (r) => r.name.slice(0, 3).toUpperCase();
