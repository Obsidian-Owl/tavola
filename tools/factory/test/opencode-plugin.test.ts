import assert from "node:assert/strict";
import { mkdirSync, symlinkSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, it } from "node:test";
import { Fixture, spec, testMap } from "./fixture.ts";
import { REPO_ROOT } from "./scenarios/names-fixture.ts";

const FEATURE_DIR = "features/001-deck-view";
const TEST = "conformance/browser/deck.ts";

interface PermissionEvent {
  readonly action: string;
  readonly resources: readonly string[];
  effect: "allow" | "ask" | "deny";
  message?: string;
}

type Evaluate = (event: PermissionEvent) => void;

interface Plugin {
  setup(ctx: object): Promise<void>;
}

function isPlugin(value: unknown): value is Plugin {
  return (
    typeof value === "object" &&
    value !== null &&
    "setup" in value &&
    typeof value.setup === "function"
  );
}

/** Loads the OpenCode plugin with a fake context in `directory`, and returns its permission hook. */
async function loadEvaluate(directory: string): Promise<Evaluate> {
  const url = pathToFileURL(join(REPO_ROOT, ".opencode/plugins/factory-guard.ts")).href;
  const loaded: unknown = await import(url);
  const plugin: unknown =
    typeof loaded === "object" && loaded !== null && "default" in loaded
      ? loaded.default
      : undefined;
  assert.ok(isPlugin(plugin), "the plugin file has no default export with setup");
  let evaluate: Evaluate | undefined;
  await plugin.setup({
    location: { directory },
    permission: {
      hook: (_name: string, callback: Evaluate) => {
        evaluate = callback;
        return Promise.resolve();
      },
    },
    tool: { hook: () => Promise.resolve() },
  });
  assert.ok(evaluate !== undefined, "the plugin sets no permission hook");
  return evaluate;
}

/** A fixture whose red commit froze `TEST`. With `withCli`, it runs the factory CLI of this repository. */
function repoWithRed(withCli: boolean): Fixture {
  const fixture = new Fixture({ [`${FEATURE_DIR}/spec.md`]: spec(["S-001"], "draft") });
  fixture.git("update-ref", "refs/remotes/origin/main", "main");
  fixture.git("checkout", "-q", "-b", "work");
  fixture
    .write({
      [`${FEATURE_DIR}/test-map.json`]: testMap([{ scenario: "S-001", layer: 5, file: TEST }]),
      [TEST]: 'test("001/S-001 a", () => {});\n',
    })
    .commit("test(001): S-001\n\nFactory-Step: red");
  if (withCli) {
    mkdirSync(join(fixture.root, "tools/factory"), { recursive: true });
    symlinkSync(join(REPO_ROOT, "tools/factory/src"), join(fixture.root, "tools/factory/src"));
  }
  return fixture;
}

const editEvent = (resource: string): PermissionEvent => ({
  action: "edit",
  resources: [resource],
  effect: "allow",
});

describe("OpenCode plugin (R1-TST-01)", () => {
  it("denies an edit to a frozen scenario test, with the reason of the guard", async () => {
    const fixture = repoWithRed(true);
    const event = editEvent(TEST);
    (await loadEvaluate(fixture.root))(event);
    assert.equal(event.effect, "deny");
    assert.match(event.message ?? "", /conformance\/browser\/deck.ts is a scenario test/);
  });

  it("denies an edit from a session in a subfolder of the root", async () => {
    const fixture = repoWithRed(true);
    const event = editEvent("deck.ts");
    (await loadEvaluate(join(fixture.root, "conformance/browser")))(event);
    assert.equal(event.effect, "deny");
  });

  it("allows an edit to any other file", async () => {
    const event = editEvent("packages/view/src/deck.ts");
    (await loadEvaluate(repoWithRed(true).root))(event);
    assert.equal(event.effect, "allow");
  });

  it("lets the edit through when the factory CLI cannot run", async () => {
    const event = editEvent(TEST);
    (await loadEvaluate(repoWithRed(false).root))(event);
    assert.equal(event.effect, "allow");
    assert.equal(event.message, undefined);
  });
});
