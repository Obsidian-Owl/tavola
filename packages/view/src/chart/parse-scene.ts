/**
 * The scene check of feature 033 FR-008 (scene format §3): scene JSON from a frame to a checked
 * scene, or one reason. Only a checked scene reaches the SVG builder.
 */
import { COLOR_ROLES, SCENE_LIMITS, type Scene } from "@tavola/chart";

const ROLES = new Set<string>(COLOR_ROLES);

/** The fault of a scene outside scene format §2. Its message is the reason. */
class SceneFault extends Error {}

function fault(path: string, rule: string): never {
  throw new SceneFault(`${path} ${rule}`);
}

type Mapping = Record<string, unknown>;

function isMapping(value: unknown): value is Mapping {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A mapping with exactly the required keys, and only the optional keys besides. */
function assertKeys(
  value: unknown,
  path: string,
  required: string[],
  optional: string[] = [],
): Mapping {
  if (!isMapping(value)) fault(path, "is not a mapping");
  for (const key of required) if (!Object.hasOwn(value, key)) fault(path, `has no ${key}`);
  for (const key of Object.keys(value)) {
    // The key comes from the frame, so the reason names only the path.
    if (!required.includes(key) && !optional.includes(key)) fault(path, "has an unknown key");
  }
  return value;
}

function assertNumber(
  value: unknown,
  path: string,
  low = -SCENE_LIMITS.coordinate,
  high = SCENE_LIMITS.coordinate,
): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < low || value > high) {
    fault(path, `is not a number from ${String(low)} to ${String(high)}`);
  }
  return value;
}

function assertIndex(value: unknown, path: string, below: number): number {
  const index = assertNumber(value, path, 0, below - 1);
  if (!Number.isInteger(index)) fault(path, "is not a whole number");
  return index;
}

function assertOneOf<T extends string>(value: unknown, path: string, allowed: readonly T[]): T {
  const found = allowed.find((entry) => entry === value);
  if (found === undefined) fault(path, "is not an allowed value");
  return found;
}

function assertText(value: unknown, path: string, limit = SCENE_LIMITS.content): string {
  if (typeof value !== "string" || value.length > limit)
    fault(path, `is not text of ${String(limit)} characters or fewer`);
  return value;
}

function assertPoint(value: unknown, path: string): void {
  const point = assertKeys(value, path, ["x", "y"]);
  assertNumber(point.x, `${path}.x`);
  assertNumber(point.y, `${path}.y`);
}

function assertRect(value: Mapping, path: string, extra: string[] = []): void {
  assertKeys(value, path, [...extra, "x", "y", "width", "height", "radius"]);
  for (const key of ["x", "y"]) assertNumber(value[key], `${path}.${key}`);
  for (const key of ["width", "height", "radius"]) assertNumber(value[key], `${path}.${key}`, 0);
}

function assertPaint(value: unknown, path: string): void {
  if (!isMapping(value)) fault(path, "is not a mapping");
  const kind = assertOneOf(value.kind, `${path}.kind`, ["none", "role", "color"]);
  if (kind === "none") assertKeys(value, path, ["kind"]);
  else if (kind === "role") {
    assertKeys(value, path, ["kind", "role"]);
    if (!ROLES.has(String(value.role))) fault(`${path}.role`, "is not a colour role");
  } else {
    assertKeys(value, path, ["kind", "rgba"]);
    const rgba = value.rgba;
    if (!Array.isArray(rgba) || rgba.length !== 4) fault(`${path}.rgba`, "is not four channels");
    for (const [at, channel] of rgba.entries()) {
      if (!Number.isInteger(assertNumber(channel, `${path}.rgba[${String(at)}]`, 0, 255))) {
        fault(`${path}.rgba`, "holds a channel that is not a whole number");
      }
    }
  }
}

/** Counts the path commands and text characters of a scene, against pins §10. */
interface Budget {
  commands: number;
  characters: number;
}

const PATH_OPS: Record<string, string[]> = {
  moveTo: ["to"],
  lineTo: ["to"],
  cubicTo: ["c1", "c2", "to"],
  quadTo: ["c", "to"],
  arcTo: ["rx", "ry", "rotation", "large", "sweep", "to"],
  close: [],
};

function assertCommand(value: unknown, path: string): void {
  if (!isMapping(value)) fault(path, "is not a mapping");
  const keys = PATH_OPS[String(value.op)];
  if (keys === undefined || !Object.hasOwn(PATH_OPS, String(value.op)))
    fault(`${path}.op`, "is not a path command");
  assertKeys(value, path, ["op", ...keys]);
  for (const key of keys) {
    const at = `${path}.${key}`;
    if (key === "large" || key === "sweep") {
      if (typeof value[key] !== "boolean") fault(at, "is not true or false");
    } else if (key === "rx" || key === "ry" || key === "rotation") assertNumber(value[key], at);
    else assertPoint(value[key], at);
  }
}

function assertTextShape(shape: Mapping, path: string, budget: Budget): void {
  assertKeys(
    shape,
    path,
    ["kind", "x", "y", "content", "font", "size", "weight", "anchor", "baseline", "angle"],
    ["maxWidth"],
  );
  assertNumber(shape.x, `${path}.x`);
  assertNumber(shape.y, `${path}.y`);
  budget.characters += assertText(shape.content, `${path}.content`).length;
  if (budget.characters > SCENE_LIMITS.text) fault(path, "passes the text limit of the scene");
  assertOneOf(shape.font, `${path}.font`, ["body", "heading", "mono"]);
  assertNumber(shape.size, `${path}.size`, 6, 96);
  assertOneOf(shape.weight, `${path}.weight`, ["regular", "semibold", "bold"]);
  assertOneOf(shape.anchor, `${path}.anchor`, ["start", "middle", "end"]);
  assertOneOf(shape.baseline, `${path}.baseline`, ["top", "middle", "alphabetic", "bottom"]);
  assertNumber(shape.angle, `${path}.angle`, -90, 90);
  if (shape.maxWidth !== undefined) assertNumber(shape.maxWidth, `${path}.maxWidth`, 0);
}

function assertShape(value: unknown, path: string, budget: Budget): string {
  if (!isMapping(value)) fault(path, "is not a mapping");
  const kind = assertOneOf(value.kind, `${path}.kind`, [
    "group",
    "rect",
    "circle",
    "line",
    "path",
    "text",
  ]);
  if (kind === "group") assertKeys(value, path, ["kind"]);
  else if (kind === "rect") assertRect(value, path, ["kind"]);
  else if (kind === "circle") {
    assertKeys(value, path, ["kind", "cx", "cy", "r"]);
    assertNumber(value.cx, `${path}.cx`);
    assertNumber(value.cy, `${path}.cy`);
    assertNumber(value.r, `${path}.r`, 0);
  } else if (kind === "line") {
    assertKeys(value, path, ["kind", "x1", "y1", "x2", "y2"]);
    for (const key of ["x1", "y1", "x2", "y2"]) assertNumber(value[key], `${path}.${key}`);
  } else if (kind === "path") {
    assertKeys(value, path, ["kind", "commands"]);
    const commands = value.commands;
    if (!Array.isArray(commands)) fault(`${path}.commands`, "is not a list");
    budget.commands += commands.length;
    if (budget.commands > SCENE_LIMITS.commands)
      fault(path, "passes the path command limit of the scene");
    for (const [at, command] of commands.entries())
      assertCommand(command, `${path}.commands[${String(at)}]`);
  } else assertTextShape(value, path, budget);
  return kind;
}

/** The shape kind and the tree depth of each node read so far, by index. */
interface Tree {
  kinds: string[];
  depths: number[];
  /** The detail index of each data mark so far. One detail serves one mark, so a label is never copied. */
  details: Set<number>;
}

const NODE_KEYS = ["parent", "stroke", "translate", "clip", "key", "detail", "focusOrder"];

function assertNode(
  value: unknown,
  index: number,
  tree: Tree,
  details: number,
  budget: Budget,
): void {
  const path = `nodes[${String(index)}]`;
  const node = assertKeys(value, path, ["shape", "fill", "opacity", "role"], NODE_KEYS);
  const kind = assertShape(node.shape, `${path}.shape`, budget);
  tree.kinds.push(kind);
  if (index === 0) {
    if (node.parent !== undefined || kind !== "group")
      fault(path, "must be a group with no parent");
    tree.depths.push(1);
  } else {
    const parent = assertIndex(node.parent, `${path}.parent`, index);
    if (tree.kinds[parent] !== "group") fault(`${path}.parent`, "is not an earlier group");
    const depth = (tree.depths[parent] ?? 0) + 1;
    if (depth > SCENE_LIMITS.depth) fault(path, "passes the depth limit of the scene tree");
    tree.depths.push(depth);
  }
  assertPaint(node.fill, `${path}.fill`);
  if (node.stroke !== undefined) assertStroke(node.stroke, `${path}.stroke`);
  assertNumber(node.opacity, `${path}.opacity`, 0, 1);
  if (node.translate !== undefined || node.clip !== undefined) assertPlacement(node, kind, path);
  assertOneOf(node.role, `${path}.role`, ["none", "object", "symbol"]);
  assertMarkKeys(node, details, path);
  if (typeof node.detail === "number") {
    if (tree.details.has(node.detail))
      fault(`${path}.detail`, "names a detail that another node names");
    tree.details.add(node.detail);
  }
}

function assertStroke(value: unknown, path: string): void {
  const stroke = assertKeys(value, path, ["paint", "width", "dash"]);
  assertPaint(stroke.paint, `${path}.paint`);
  assertNumber(stroke.width, `${path}.width`, 0, 20);
  if (!Array.isArray(stroke.dash) || stroke.dash.length > 4)
    fault(`${path}.dash`, "is not 4 numbers or fewer");
  for (const dash of stroke.dash) assertNumber(dash, `${path}.dash`, 0);
}

/** The translate and clip of a group node. */
function assertPlacement(node: Record<string, unknown>, kind: string, path: string): void {
  if (kind !== "group") fault(path, "has a translate or clip, but is not a group");
  if (node.translate !== undefined) assertPoint(node.translate, `${path}.translate`);
  if (node.clip !== undefined)
    assertRect(
      assertKeys(node.clip, `${path}.clip`, ["x", "y", "width", "height", "radius"]),
      `${path}.clip`,
    );
}

/** The row key, detail index and focus order of a data mark. */
function assertMarkKeys(node: Record<string, unknown>, details: number, path: string): void {
  if (
    node.key !== undefined &&
    (typeof node.key !== "string" || !/^r(?:0|[1-9]\d{0,8})$/u.test(node.key))
  ) {
    fault(`${path}.key`, "is not r and a row index");
  }
  if (node.detail !== undefined) assertIndex(node.detail, `${path}.detail`, details);
  if (node.focusOrder !== undefined)
    assertIndex(node.focusOrder, `${path}.focusOrder`, SCENE_LIMITS.nodes);
}

function assertDetail(value: unknown, path: string): void {
  const detail = assertKeys(value, path, ["title", "lines"]);
  assertText(detail.title, `${path}.title`);
  if (!Array.isArray(detail.lines) || detail.lines.length > 16)
    fault(`${path}.lines`, "is not a list of 16 lines or fewer");
  for (const [at, line] of detail.lines.entries()) {
    const entry = assertKeys(line, `${path}.lines[${String(at)}]`, ["label", "value"]);
    assertText(entry.label, `${path}.lines[${String(at)}].label`);
    assertText(entry.value, `${path}.lines[${String(at)}].value`);
  }
}

/** The nesting depth of JSON text, outside strings. */
function findDepth(json: string): number {
  let depth = 0;
  let deepest = 0;
  let inString = false;
  for (let at = 0; at < json.length; at += 1) {
    const char = json[at];
    if (inString) {
      if (char === "\\") at += 1;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === "{" || char === "[") deepest = Math.max(deepest, ++depth);
    else if (char === "}" || char === "]") depth -= 1;
  }
  return deepest;
}

function assertScene(value: unknown): Scene {
  const scene = assertKeys(value, "scene", ["width", "height", "nodes", "details"]);
  assertNumber(scene.width, "width", 1);
  assertNumber(scene.height, "height", 1);
  const { nodes, details } = scene;
  if (!Array.isArray(details) || details.length > SCENE_LIMITS.nodes)
    fault("details", "is not a list within the node limit");
  if (!Array.isArray(nodes) || nodes.length === 0 || nodes.length > SCENE_LIMITS.nodes) {
    fault("nodes", `is not a list of 1 to ${String(SCENE_LIMITS.nodes)} nodes`);
  }
  for (const [at, detail] of details.entries()) assertDetail(detail, `details[${String(at)}]`);
  const tree: Tree = { kinds: [], depths: [], details: new Set() };
  const budget: Budget = { commands: 0, characters: 0 };
  for (const [at, node] of nodes.entries()) assertNode(node, at, tree, details.length, budget);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- every key and value now has the type of scene format §2.
  return value as Scene;
}

/** Checks scene JSON from a frame. Gives the scene, or the reason that it fails. Never throws. */
export function parseScene(json: string): { scene: Scene } | { reason: string } {
  if (
    json.length > SCENE_LIMITS.bytes ||
    new TextEncoder().encode(json).length > SCENE_LIMITS.bytes
  ) {
    return { reason: "The scene is larger than 1 MiB." };
  }
  if (findDepth(json) > SCENE_LIMITS.depth)
    return { reason: "The scene is nested more than 32 levels deep." };
  let value: unknown;
  try {
    value = JSON.parse(json);
  } catch {
    return { reason: "The scene is not JSON." };
  }
  try {
    return { scene: assertScene(value) };
  } catch (error) {
    if (error instanceof SceneFault)
      return { reason: `The scene breaks the scene format: ${error.message}.` };
    throw error;
  }
}
