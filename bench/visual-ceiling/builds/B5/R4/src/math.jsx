import katex from 'katex';

const cache = new Map();
function render(tex, display) {
  const k = tex + display;
  if (!cache.has(k)) cache.set(k, katex.renderToString(tex, { displayMode: display, throwOnError: true, output: 'htmlAndMathml' }));
  return cache.get(k);
}

export function M({ tex }) {
  return <span className="m" dangerouslySetInnerHTML={{ __html: render(tex, false) }} />;
}
export function MBlock({ tex }) {
  return <div className="mblock" dangerouslySetInnerHTML={{ __html: render(tex, true) }} />;
}

export const TEX = {
  ndcg: String.raw`\mathrm{nDCG@10} = \frac{1}{Z}\sum_{i=1}^{10} \frac{2^{rel_i}-1}{\log_2(i+1)}`,
  hybrid: String.raw`s = \alpha\, s_{\text{bm25}} + (1-\alpha)\, s_{\text{dense}}`,
  alpha: String.raw`\alpha = 0.35`,
  kappa: String.raw`\kappa = 0.71`,
};
