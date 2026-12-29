// All content comes from the brief. All numbers are made up for this test.
export const BUCKETS = ['1–2', '3–4', '5–8', '9+'];

export const SERIES = [
  { key: 'bm25', name: 'BM25', vals: [0.641, 0.588, 0.522, 0.471], all: 0.561, shape: 'circle' },
  { key: 'densea', name: 'Dense A', vals: [0.583, 0.566, 0.579, 0.59], all: 0.578, shape: 'square' },
  { key: 'denseb', name: 'Dense B', vals: [0.569, 0.551, 0.584, 0.603], all: 0.575, shape: 'diamond' },
  { key: 'hybrid', name: 'Hybrid', vals: [0.668, 0.627, 0.611, 0.617], all: 0.633, shape: 'circle' },
];

export const ALPHA = [
  [0, 0.578], [0.1, 0.604], [0.2, 0.621], [0.3, 0.631], [0.35, 0.633],
  [0.4, 0.632], [0.5, 0.624], [0.7, 0.601], [1.0, 0.561],
];
export const PEAK_INDEX = 4;

export const f3 = (v) => v.toFixed(3);
export const ORD = ['1st', '2nd', '3rd', '4th'];
