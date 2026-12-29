/** The trend line of a kpi tile (feature 034 FR-009, U83). */

const SVG = "http://www.w3.org/2000/svg";
const WIDTH = 100;
const HEIGHT = 24;
/** Space above and below the line, so a peak keeps its full stroke. */
const MARGIN = 2;

/**
 * The points of a trend line in a 100 by 24 box, oldest first. The lowest value sits at the
 * bottom and the highest at the top. Equal values draw a flat line in the middle.
 */
export function toTrendPoints(values: readonly number[]): [number, number][] {
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = values.length > 1 ? WIDTH / (values.length - 1) : 0;
  // Halves keep the range finite for values near the largest number (FR-009 allows any number).
  const range = high / 2 - low / 2;
  return values.map((value, index) => {
    const share = range === 0 ? 0.5 : (value / 2 - low / 2) / range;
    return [index * step, MARGIN + (1 - share) * (HEIGHT - 2 * MARGIN)];
  });
}

/**
 * Draw a trend line: an SVG that assistive tools skip, and its text alternative. It sets the
 * SVG through DOM properties, so no attribute write carries a value from the file.
 */
export function drawTrend(values: readonly number[]): [SVGSVGElement, HTMLElement] {
  const svg = document.createElementNS(SVG, "svg");
  svg.classList.add("tav-trend");
  svg.ariaHidden = "true";
  svg.viewBox.baseVal.width = WIDTH;
  svg.viewBox.baseVal.height = HEIGHT;
  // The line fills the width of its tile, so its box stretches.
  svg.preserveAspectRatio.baseVal.align = SVGPreserveAspectRatio.SVG_PRESERVEASPECTRATIO_NONE;
  const line = document.createElementNS(SVG, "polyline");
  for (const [across, down] of toTrendPoints(values)) {
    // SVGPointList takes only an SVGPoint, whose fields are named x and y.
    const point = svg.createSVGPoint();
    // oxlint-disable-next-line id-length
    point.x = across;
    // oxlint-disable-next-line id-length
    point.y = down;
    line.points.appendItem(point);
  }
  svg.append(line);
  const text = document.createElement("span");
  text.className = "tav-visually-hidden";
  text.textContent = `Trend: ${values.length} values, from ${values[0]} to ${values.at(-1)}.`;
  return [svg, text];
}
