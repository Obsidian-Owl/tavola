// Data from the brief (all numbers made up for the test) and the invented map of Port Ferris.
export const decades = [
  { k: '1976–85', v: 3.1 }, { k: '1986–95', v: 4.8 }, { k: '1996–2005', v: 7.9 },
  { k: '2006–15', v: 13.6 }, { k: '2016–25', v: 21.4 }, { k: '2026', v: 29 },
];
export const annual = [17, 19, 16, 24, 18, 20, 23, 26, 22, 28, 29].map((v, i) => ({ y: 2016 + i, v }));
export const suburbs = [
  { id: 'harbour-flats', name: 'Harbour Flats', nights: 41, trees: 8 },
  { id: 'central', name: 'Central', nights: 38, trees: 11 },
  { id: 'millbrook', name: 'Millbrook', nights: 31, trees: 17 },
  { id: 'eastgate', name: 'Eastgate', nights: 27, trees: 21 },
  { id: 'northcliff', name: 'Northcliff', nights: 19, trees: 29 },
  { id: 'sandy-point', name: 'Sandy Point', nights: 14, trees: 34 },
  { id: 'cape-ross', name: 'Cape Ross', nights: 12, trees: 38 },
];
export const visits = [1, 2, 3, 4, 5].map((n, i) => ({ n, v: [11, 23, 34, 46, 55][i] }));
export const monthsK = ['Dec', 'Jan', 'Feb', 'Mar'];
export const months = [
  { id: 'harbour-flats', name: 'Harbour Flats', v: [9, 14, 12, 6] },
  { id: 'central', name: 'Central', v: [8, 13, 11, 6] },
  { id: 'cape-ross', name: 'Cape Ross', v: [3, 4, 4, 1] },
];
// least-squares trend through 2016–2026
export const trend = (() => {
  const n = annual.length, mx = annual.reduce((a, d) => a + d.y, 0) / n, my = annual.reduce((a, d) => a + d.v, 0) / n;
  let sxy = 0, sxx = 0; annual.forEach(d => { sxy += (d.y - mx) * (d.v - my); sxx += (d.y - mx) ** 2; });
  const s = sxy / sxx; return { a: my - s * mx, s, at: y => my + s * (y - mx) };
})();

// ---------- colour: heat ramps, interpolated in linear RGB-ish space ----------
const RAMP = {
  light: [[0, '#f9dcae'], [12, '#f6b26e'], [22, '#ea7c45'], [32, '#cf4a2f'], [42, '#922024']],
  dark: [[0, '#5b3036'], [12, '#93412f'], [22, '#cf5f33'], [32, '#f3904a'], [42, '#ffd08a']],
};
const hx = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toHex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
export function heat(v, mode = 'light') {
  const r = RAMP[mode];
  if (v <= r[0][0]) return r[0][1];
  for (let i = 1; i < r.length; i++) {
    if (v <= r[i][0]) {
      const t = (v - r[i - 1][0]) / (r[i][0] - r[i - 1][0]);
      const a = hx(r[i - 1][1]), b = hx(r[i][1]);
      return toHex(a.map((x, j) => x + (b[j] - x) * t));
    }
  }
  return r[r.length - 1][1];
}

export function legendGradient(mode) {
  return RAMP[mode].map(([v, c]) => `${c} ${(v / 42 * 100).toFixed(1)}%`).join(',');
}

// ---------- map geometry (invented) ----------
const V = {
  N1: [176, 40], N2: [250, 22], N3: [345, 30], N4: [352, 112], N5: [300, 150], N6: [236, 160], N7: [196, 128], N8: [156, 90],
  M1: [440, 20], M2: [530, 56], M3: [552, 140], M4: [470, 172], M5: [400, 168],
  C1: [412, 250], C2: [352, 288], C3: [292, 262], C4: [270, 206],
  E1: [600, 222], E2: [584, 318], E3: [502, 338], E4: [448, 300],
  H1: [250, 302], H2: [196, 292], H3: [168, 252], H4: [214, 226], H5: [166, 196], H6: [184, 160],
  R1: [236, 470], R2: [178, 488], R3: [146, 452], R4: [170, 404], R5: [136, 352], R6: [160, 312], S4: [300, 352], S5: [282, 422],
  S1: [474, 398], S2: [402, 432], S3: [332, 440],
  c1: [210, 24], c2: [150, 64], c3: [166, 112], c4: [180, 142], c5: [170, 176], c6: [190, 246], c7: [174, 274],
  c9: [142, 330], c10: [150, 426], c11: [206, 484], c12: [264, 452], c13: [304, 436], c14: [366, 428], c15: [440, 420],
};
export const mapShapes = {
  northcliff: ['N1', 'c1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'c3', 'N8', 'c2'],
  millbrook: ['N3', 'M1', 'M2', 'M3', 'M4', 'M5', 'N4'],
  central: ['N5', 'N4', 'M5', 'C1', 'C2', 'C3', 'C4'],
  eastgate: ['M5', 'M4', 'M3', 'E1', 'E2', 'E3', 'E4', 'C1'],
  'harbour-flats': ['N7', 'N6', 'N5', 'C4', 'C3', 'H1', 'H2', 'c7', 'H3', 'c6', 'H4', 'H5', 'c5', 'H6', 'c4'],
  'sandy-point': ['H1', 'C3', 'C2', 'C1', 'E4', 'E3', 'S1', 'c15', 'S2', 'c14', 'S3', 'c13', 'S5', 'S4'],
  'cape-ross': ['H2', 'H1', 'S4', 'S5', 'c12', 'R1', 'c11', 'R2', 'R3', 'c10', 'R4', 'R5', 'c9', 'R6'],
};
export const mapLabels = {
  northcliff: [268, 92], millbrook: [452, 102], central: [344, 212], eastgate: [512, 252],
  'harbour-flats': [236, 236], 'sandy-point': [392, 372], 'cape-ross': [214, 410],
};
export const mapPath = id => 'M' + mapShapes[id].map(k => V[k].join(' ')).join(' L') + ' Z';
const coast = ['N2', 'c1', 'N1', 'c2', 'N8', 'c3', 'N7', 'c4', 'H6', 'c5', 'H5', 'H4', 'c6', 'H3', 'c7', 'H2', 'R6', 'c9', 'R5', 'R4', 'c10', 'R3', 'R2', 'c11', 'R1', 'c12', 'S5', 'c13', 'S3', 'c14', 'S2', 'c15', 'S1'];
export const coastPath = 'M' + coast.map(k => V[k].join(' ')).join(' L');

