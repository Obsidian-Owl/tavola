/* oxlint-disable id-length -- scene format §2 names the coordinates x and y */
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SCENE_CHECK_ENTRY } from "./chart-fixture.ts";

/** The scene check of feature 033 FR-008: scene JSON to a checked scene, or one reason. */
type ParseScene = (json: string) => { scene?: unknown; reason?: string };

async function loadParseScene(): Promise<ParseScene> {
  const module: { parseScene?: ParseScene } = await import(SCENE_CHECK_ENTRY);
  assert.ok(module.parseScene !== undefined, "the view exports parseScene");
  return module.parseScene;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** One node of a scene, to break. */
function getNode(scene: Scene, index: number): Record<string, unknown> {
  const node = scene.nodes[index];
  assert.ok(node !== undefined, `the scene has node ${index}`);
  return node;
}

/** The shape of one node of a scene, to break. */
function getShape(scene: Scene, index: number): Record<string, unknown> {
  const shape = getNode(scene, index).shape;
  assert.ok(isRecord(shape), `node ${index} has a shape`);
  return shape;
}

type Scene = {
  width: number;
  height: number;
  nodes: Record<string, unknown>[];
  details: { title: string; lines: { label: string; value: string }[] }[];
};

/** The minimal scene of scene format §2: one group and one keyed bar. */
function buildMinimalScene(): Scene {
  return {
    width: 120,
    height: 80,
    nodes: [
      { shape: { kind: "group" }, fill: { kind: "none" }, opacity: 1, role: "object" },
      {
        parent: 0,
        shape: { kind: "rect", x: 10, y: 20, width: 30, height: 60, radius: 0 },
        fill: { kind: "role", role: "chart.category-1" },
        opacity: 1,
        role: "symbol",
        key: "r0",
        detail: 0,
        focusOrder: 0,
      },
    ],
    details: [{ title: "Q1", lines: [{ label: "Revenue (AUD m)", value: "120.0" }] }],
  };
}

function buildText(content: string): Record<string, unknown> {
  return {
    parent: 0,
    shape: {
      kind: "text",
      x: 0,
      y: 10,
      content,
      font: "body",
      size: 12,
      weight: "regular",
      anchor: "start",
      baseline: "alphabetic",
      angle: 0,
    },
    fill: { kind: "role", role: "color.text" },
    opacity: 1,
    role: "none",
  };
}

/** One broken copy of the minimal scene for each check of scene format §3. */
/** A minimal scene with a chain of `count` more groups, each the parent of the next. */
function buildChain(count: number): string {
  const scene = buildMinimalScene();
  let parent = 0;
  for (let step = 0; step < count; step += 1) {
    scene.nodes.push({
      parent,
      shape: { kind: "group" },
      fill: { kind: "none" },
      opacity: 1,
      role: "none",
    });
    parent = scene.nodes.length - 1;
  }
  return JSON.stringify(scene);
}

const BREAKS: [string, (scene: Scene) => void][] = [
  [
    "an unknown key on a node",
    (scene) => {
      getNode(scene, 1).href = "https://example.com";
    },
  ],
  [
    "an unknown shape key",
    (scene) => {
      getShape(scene, 1).style = "fill:red";
    },
  ],
  [
    "an unknown shape kind",
    (scene) => {
      getNode(scene, 1).shape = { kind: "image", href: "https://example.com/a.png" };
    },
  ],
  [
    "an unknown colour role",
    (scene) => {
      getNode(scene, 1).fill = { kind: "role", role: "url(#a)" };
    },
  ],
  [
    "a colour channel above 255",
    (scene) => {
      getNode(scene, 1).fill = { kind: "color", rgba: [0, 0, 300, 255] };
    },
  ],
  [
    "a parent that points forward",
    (scene) => {
      getNode(scene, 1).parent = 1;
    },
  ],
  [
    "a parent that is not a group",
    (scene) => {
      scene.nodes.push({ ...buildText("x"), parent: 1 });
    },
  ],
  [
    "a root with a parent",
    (scene) => {
      getNode(scene, 0).parent = 0;
    },
  ],
  [
    "a coordinate out of range",
    (scene) => {
      getShape(scene, 1).width = 1_000_000;
    },
  ],
  [
    "a coordinate that is not finite",
    (scene) => {
      getShape(scene, 1).width = "Infinity";
    },
  ],
  [
    "an opacity above 1",
    (scene) => {
      getNode(scene, 1).opacity = 2;
    },
  ],
  [
    "a detail index past the end",
    (scene) => {
      getNode(scene, 1).detail = 1;
    },
  ],
  [
    "a text over 500 characters",
    (scene) => {
      scene.nodes.push(buildText("x".repeat(501)));
    },
  ],
  [
    "a text size of 200 px",
    (scene) => {
      const text = buildText("x");
      text.shape = { ...(isRecord(text.shape) ? text.shape : {}), size: 200 };
      scene.nodes.push(text);
    },
  ],
  [
    "a stroke with 5 dashes",
    (scene) => {
      getNode(scene, 1).stroke = {
        paint: { kind: "none" },
        width: 1,
        dash: [1, 2, 3, 4, 5],
      };
    },
  ],
  [
    "a key that names no row",
    (scene) => {
      getNode(scene, 1).key = "javascript:alert(1)";
    },
  ],
];

describe("033/S-008 the scene check", () => {
  it("033/S-008 accepts the minimal scene of scene format §2", async () => {
    const parseScene = await loadParseScene();
    const result = parseScene(JSON.stringify(buildMinimalScene()));
    assert.equal(result.reason, undefined);
    assert.deepEqual(result.scene, buildMinimalScene());
  });

  it("033/S-008 rejects each broken scene with a reason", async () => {
    const parseScene = await loadParseScene();
    for (const [name, breakScene] of BREAKS) {
      const scene = buildMinimalScene();
      breakScene(scene);
      const result = parseScene(JSON.stringify(scene));
      assert.equal(result.scene, undefined, `${name} gives no scene`);
      assert.ok(
        typeof result.reason === "string" && result.reason.length > 0,
        `${name} gives a reason`,
      );
    }
  });

  it("033/S-008 rejects more than 10,000 nodes by the node limit, under the size limit", async () => {
    const parseScene = await loadParseScene();
    const scene = buildMinimalScene();
    const group = {
      parent: 0,
      shape: { kind: "group" },
      fill: { kind: "none" },
      opacity: 1,
      role: "none",
    };
    for (let index = scene.nodes.length; index <= 10_000; index += 1)
      scene.nodes.push({ ...group });
    const json = JSON.stringify(scene);
    assert.ok(json.length < 1024 * 1024, "the scene stays under the 1 MiB size limit");
    assert.match(parseScene(json).reason ?? "", /nodes.*10000 nodes/u);
  });

  it("033/S-008 holds the node tree to the depth limit, at its edge and past it", async () => {
    const parseScene = await loadParseScene();
    // The root is depth 1, so 31 groups in a chain reach depth 32.
    assert.equal(parseScene(buildChain(31)).reason, undefined);
    assert.match(parseScene(buildChain(32)).reason ?? "", /depth limit of the scene tree/u);
  });

  it("033/S-008 rejects text that is not JSON, and JSON deeper than the depth limit", async () => {
    const parseScene = await loadParseScene();
    assert.ok(parseScene("{").reason);
    assert.ok(parseScene("[]").reason);
    const deep = `${"[".repeat(40)}${"]".repeat(40)}`;
    assert.ok(
      parseScene(JSON.stringify({ ...buildMinimalScene(), extra: JSON.parse(deep) })).reason,
    );
  });
});
