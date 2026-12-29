/* oxlint-disable id-length -- scene format §2 names the coordinates x and y */
/**
 * A drawing context that Vega's canvas path code draws into. It records scene path commands
 * (scene format §2) and the paint of each fill and stroke, so no code reads an SVG path string.
 */

import type { PathCommand, ScenePoint as Point } from "../scene-types.ts";

/** The paint state at a fill or a stroke. */
export interface PaintState {
  style: unknown;
  alpha: number;
  width: number;
  dash: number[];
}

const TAU = 2 * Math.PI;
const EPSILON = 1e-6;

/**
 * The parts of a 2D canvas context that the path and paint code of vega-scenegraph uses. It keeps a
 * translate and rotate transform, and gives commands in the coordinates of the enclosing group.
 */
export class PathContext {
  fillStyle: unknown = "#000000";
  strokeStyle: unknown = "#000000";
  globalAlpha = 1;
  lineWidth = 1;
  lineCap = "butt";
  lineJoin = "miter";
  miterLimit = 10;
  lineDashOffset = 0;
  globalCompositeOperation = "source-over";
  commands: PathCommand[] = [];
  /** A plain rectangle, when the only path is one `rect` call. */
  plainRect: { x: number; y: number; width: number; height: number } | undefined;
  fills: PaintState[] = [];
  strokes: PaintState[] = [];
  #dash: number[] = [];
  #matrix: [number, number, number, number, number, number] = [1, 0, 0, 1, 0, 0];
  #angle = 0;
  #current: Point | undefined;
  #start: Point | undefined;

  #map(x: number, y: number): Point {
    const [a, b, c, d, e, f] = this.#matrix;
    return { x: a * x + c * y + e, y: b * x + d * y + f };
  }

  translate(x: number, y: number): void {
    const [a, b, c, d, e, f] = this.#matrix;
    this.#matrix = [a, b, c, d, a * x + c * y + e, b * x + d * y + f];
  }

  rotate(angle: number): void {
    const [a, b, c, d, e, f] = this.#matrix;
    const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
    this.#matrix = [
      a * cos + c * sin,
      b * cos + d * sin,
      c * cos - a * sin,
      d * cos - b * sin,
      e,
      f,
    ];
    this.#angle += angle;
  }

  save(): void {
    // Vega's path code pairs each transform with its inverse, so nothing needs a stack.
  }

  restore(): void {
    // See `save`.
  }

  beginPath(): void {
    this.commands = [];
    this.plainRect = undefined;
    this.#current = undefined;
    this.#start = undefined;
  }

  moveTo(x: number, y: number): void {
    const to = this.#map(x, y);
    this.commands.push({ op: "moveTo", to });
    this.#current = { x, y };
    this.#start = { x, y };
  }

  lineTo(x: number, y: number): void {
    if (this.#current === undefined) {
      this.moveTo(x, y);
      return;
    }
    this.commands.push({ op: "lineTo", to: this.#map(x, y) });
    this.#current = { x, y };
  }

  bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number): void {
    if (this.#current === undefined) this.moveTo(x1, y1);
    this.commands.push({
      op: "cubicTo",
      c1: this.#map(x1, y1),
      c2: this.#map(x2, y2),
      to: this.#map(x, y),
    });
    this.#current = { x, y };
  }

  quadraticCurveTo(x1: number, y1: number, x: number, y: number): void {
    if (this.#current === undefined) this.moveTo(x1, y1);
    this.commands.push({ op: "quadTo", c: this.#map(x1, y1), to: this.#map(x, y) });
    this.#current = { x, y };
  }

  /** The canvas `arc`, as SVG arc commands (the method of d3-path). */
  arc(
    x: number,
    y: number,
    radius: number,
    start: number,
    end: number,
    counterClockwise = false,
  ): void {
    const [offsetX, offsetY] = [radius * Math.cos(start), radius * Math.sin(start)];
    const [x0, y0] = [x + offsetX, y + offsetY];
    if (this.#current === undefined) this.moveTo(x0, y0);
    else if (Math.abs(this.#current.x - x0) > EPSILON || Math.abs(this.#current.y - y0) > EPSILON)
      this.lineTo(x0, y0);
    if (radius <= 0) return;
    let sweep = counterClockwise ? start - end : end - start;
    if (sweep < 0) sweep = (sweep % TAU) + TAU;
    const rotation = (this.#angle * 180) / Math.PI;
    const arcTo = (large: boolean, to: Point): void => {
      this.commands.push({
        op: "arcTo",
        rx: radius,
        ry: radius,
        rotation,
        large,
        sweep: !counterClockwise,
        to: this.#map(to.x, to.y),
      });
      this.#current = to;
    };
    if (sweep > TAU - EPSILON) {
      arcTo(true, { x: x - offsetX, y: y - offsetY });
      arcTo(true, { x: x0, y: y0 });
    } else if (sweep > EPSILON) {
      arcTo(sweep >= Math.PI, { x: x + radius * Math.cos(end), y: y + radius * Math.sin(end) });
    }
  }

  /** The canvas `arcTo`. Vega's mark paths do not use it, so a line stands in for the corner. */
  arcTo(x1: number, y1: number, x2: number, y2: number): void {
    this.lineTo(x1, y1);
    this.lineTo(x2, y2);
  }

  rect(x: number, y: number, width: number, height: number): void {
    const plain = this.commands.length === 0;
    this.moveTo(x, y);
    this.lineTo(x + width, y);
    this.lineTo(x + width, y + height);
    this.lineTo(x, y + height);
    this.closePath();
    const [a, b, c, d] = this.#matrix;
    const unrotated = b === 0 && c === 0 && a === 1 && d === 1;
    const origin = this.#map(x, y);
    this.plainRect = plain && unrotated ? { x: origin.x, y: origin.y, width, height } : undefined;
  }

  closePath(): void {
    if (this.#current === undefined) return;
    this.commands.push({ op: "close" });
    this.#current = this.#start;
  }

  setLineDash(dash: number[]): void {
    this.#dash = [...dash];
  }

  fill(): void {
    this.fills.push({ style: this.fillStyle, alpha: this.globalAlpha, width: 0, dash: [] });
  }

  stroke(): void {
    this.strokes.push({
      style: this.strokeStyle,
      alpha: this.globalAlpha,
      width: this.lineWidth,
      dash: this.#dash,
    });
  }
}
