import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { REPO_ROOT } from "./names-fixture.ts";

const SCHEMAS_DIR = join(REPO_ROOT, "packages/schemas");
const SPEC_SCHEMA_DIR = join(REPO_ROOT, "docs/spec/schemas");
const EXAMPLE_DIR = join(REPO_ROOT, "schemas/examples");
const SCHEMA_SUFFIX = ".schema.json";

/**
 * The environment of a child process, with no coverage folder. Node puts the folder back for each
 * child, so the coverage exclude of the factory:test task is what keeps the package builds out.
 */
function childEnvironment(): NodeJS.ProcessEnv {
  const environment = { ...process.env };
  delete environment.NODE_V8_COVERAGE;
  return environment;
}

function readRepositoryText(path: string): string {
  return readFileSync(join(REPO_ROOT, path), "utf8");
}

/** The `run` line of one `mise` task. */
function findTaskRun(task: string): string | undefined {
  const mise = readRepositoryText("mise.toml");
  const header = [`[tasks."${task}"]\n`, `[tasks.${task}]\n`].find((candidate) =>
    mise.includes(candidate),
  );
  if (header === undefined) return undefined;
  const rest = mise.slice(mise.indexOf(header) + header.length);
  const end = rest.search(/^\[/m);
  return /^run = "(.+)"$/m.exec(end === -1 ? rest : rest.slice(0, end))?.[1];
}

/** Delete the build of @tavola/schemas, then run the `run` line of the types task. */
function buildSchemasPackage(): void {
  rmSync(join(SCHEMAS_DIR, "dist"), { recursive: true, force: true });
  rmSync(join(SCHEMAS_DIR, "src/generated"), { recursive: true, force: true });
  const run = findTaskRun("types");
  assert.ok(run !== undefined, "mise.toml has no run line for the task types");
  const build = spawnSync("sh", ["-c", run], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    env: childEnvironment(),
  });
  assert.equal(build.status, 0, `types failed:\n${build.stdout}\n${build.stderr}`);
}

/** Run an ES module script with Node in a folder, and parse what it prints as JSON. */
function runModuleScript(directory: string, script: string): unknown {
  const run = spawnSync(process.execPath, ["--input-type=module", "--eval", script], {
    cwd: directory,
    encoding: "utf8",
    env: childEnvironment(),
  });
  assert.equal(run.status, 0, `the script failed:\n${run.stderr}`);
  return JSON.parse(run.stdout);
}

/** The body of the first fenced block with this info string after a heading. */
function findFencedBlock(markdown: string, heading: string, language: string): string {
  const section = markdown.slice(markdown.indexOf(`\n${heading}\n`));
  const block = new RegExp(`^\`\`\`${language}\\n([\\s\\S]*?)^\`\`\`$`, "m").exec(section)?.[1];
  assert.ok(block !== undefined, `no ${language} block after ${heading}`);
  return block;
}

/** Run tsc in strict mode on one TypeScript source, in a new folder. */
function compileSource(source: string): { status: number | null; output: string } {
  const folder = mkdtempSync(join(tmpdir(), "tavola-schemas-"));
  const file = join(folder, "example.ts");
  writeFileSync(file, source);
  const compile = spawnSync(
    "pnpm",
    [
      "exec",
      "tsc",
      "--ignoreConfig",
      "--noEmit",
      "--strict",
      "--exactOptionalPropertyTypes",
      "--module",
      "nodenext",
      "--moduleResolution",
      "nodenext",
      "--types",
      "",
      file,
    ],
    { cwd: REPO_ROOT, encoding: "utf8", env: childEnvironment() },
  );
  rmSync(folder, { recursive: true, force: true });
  return { status: compile.status, output: `${compile.stdout}\n${compile.stderr}` };
}

/** The interface name of each node type of tree types §2, such as `richBlock` to `RichBlock`. */
function findNodeInterfaces(types: string): Map<string, string> {
  const interfaces = new Map<string, string>();
  for (const match of types.matchAll(/^interface (\w+) extends \w+ \{\s*type: "(\w+)"/gm)) {
    const [, name, type] = match;
    if (name !== undefined && type !== undefined) interfaces.set(type, name);
  }
  return interfaces;
}

/**
 * TypeScript that declares each node of a JSON tree as a constant of its interface.
 * Children come first, so no object literal holds another node. Then TypeScript checks
 * each node against its own interface, with no excess property check on its children.
 */
function buildTreeDeclarations(tree: unknown, interfaces: Map<string, string>): string[] {
  const lines: string[] = [];
  const declare = (node: unknown): string => {
    assert.ok(typeof node === "object" && node !== null, "a tree node is not an object");
    const children: unknown[] | undefined =
      "children" in node && Array.isArray(node.children) ? node.children : undefined;
    const names = (children ?? []).map((child) => declare(child));
    const name = `node${lines.length}`;
    const fields = JSON.stringify({ ...node, children: undefined });
    const body =
      children === undefined ? fields : `{ ...${name}Fields, children: [${names.join(", ")}] }`;
    const type = "type" in node ? interfaces.get(String(node.type)) : undefined;
    if (type !== undefined && children !== undefined) {
      // The fields get their own literal, so the excess property check reaches them too.
      lines.push(
        `const ${name}Fields: Omit<${type}, "children"> = ${fields};`,
        `const ${name}: ${type} = ${body};`,
      );
    } else if (type !== undefined) {
      lines.push(`const ${name}: ${type} = ${body};`);
    } else {
      // An mdast node with no Tavola interface: a plain Node or Parent, with its other fields kept.
      lines.push(
        `const ${name}Fields = ${fields};`,
        `const ${name}: ${children === undefined ? "Node" : "Parent"} = ${children === undefined ? `${name}Fields` : body};`,
      );
    }
    return name;
  };
  declare(tree);
  return lines;
}

describe("schemas and tree types", () => {
  it("008/S-001 each schema accepts its valid examples and rejects its invalid ones", () => {
    buildSchemasPackage();
    const schemaNames = readdirSync(SPEC_SCHEMA_DIR)
      .filter((fileName) => fileName.endsWith(SCHEMA_SUFFIX))
      .map((fileName) => fileName.slice(0, -SCHEMA_SUFFIX.length));
    assert.equal(schemaNames.length, 7, "docs/spec/schemas does not hold seven schemas");
    assert.deepEqual(
      readdirSync(EXAMPLE_DIR).toSorted(),
      schemaNames.toSorted(),
      "the folders of schemas/examples are not the schema names",
    );
    const cases = schemaNames.map((schema) => {
      const own: unknown[] =
        JSON.parse(readFileSync(join(SPEC_SCHEMA_DIR, `${schema}${SCHEMA_SUFFIX}`), "utf8"))
          .examples ?? [];
      const files = readdirSync(join(EXAMPLE_DIR, schema));
      for (const name of files) {
        assert.match(
          name,
          /^(valid|invalid)-[a-z0-9-]+\.json$/,
          `${schema}/${name} has no valid- or invalid- prefix`,
        );
      }
      const read = (name: string): unknown =>
        JSON.parse(readFileSync(join(EXAMPLE_DIR, schema, name), "utf8"));
      return {
        schema,
        valid: [...own, ...files.filter((name) => name.startsWith("valid-")).map(read)],
        invalid: files
          .filter((name) => name.startsWith("invalid-"))
          .map((name) => ({ name, example: read(name) })),
      };
    });
    for (const { schema, valid, invalid } of cases) {
      assert.ok(valid.length > 0, `${schema} has no valid example`);
      assert.ok(invalid.length > 0, `${schema} has no invalid example`);
    }
    // The script prints one line of text for each example that the check gets wrong.
    const failures = runModuleScript(
      SCHEMAS_DIR,
      `import { findSchemaMismatches } from "@tavola/schemas";
       const failures = [];
       for (const { schema, valid, invalid } of ${JSON.stringify(cases)}) {
         valid.forEach((example, index) => {
           const keywords = findSchemaMismatches(schema, example).map((mismatch) => mismatch.keyword);
           if (keywords.length > 0) failures.push(\`\${schema} rejects valid example \${index + 1}: \${keywords}\`);
         });
         for (const { name, example } of invalid) {
           const keywords = findSchemaMismatches(schema, example.instance).map((mismatch) => mismatch.keyword);
           if (!keywords.includes(example.keyword)) failures.push(\`\${schema}/\${name}: no \${example.keyword} in [\${keywords}]\`);
         }
       }
       console.log(JSON.stringify(failures));`,
    );
    assert.deepEqual(failures, []);
  });

  it("008/S-002 the built @tavola/schemas imports no module and declares no runtime dependency", () => {
    buildSchemasPackage();
    const manifest = JSON.parse(readFileSync(join(SCHEMAS_DIR, "package.json"), "utf8"));
    assert.equal(manifest.name, "@tavola/schemas");
    assert.deepEqual(Object.keys(manifest.dependencies ?? {}), [], "it has runtime dependencies");
    assert.deepEqual(Object.keys(manifest.peerDependencies ?? {}), [], "it has peer dependencies");
    const byName = runModuleScript(
      SCHEMAS_DIR,
      `import { findSchemaMismatches } from "@tavola/schemas";
       console.log(JSON.stringify(findSchemaMismatches("policy", { "tavola-policy": 1, id: "plain" })));`,
    );
    assert.deepEqual(byName, [], "the check by package name failed");
    // A name that is not a schema must throw, so a cast name never matches by mistake (FR-005).
    const unknownNames = runModuleScript(
      SCHEMAS_DIR,
      `import { findSchemaMismatches } from "@tavola/schemas";
       console.log(JSON.stringify(["constructor", "__proto__", "toString", "chart.schema"].map((name) => {
         try { findSchemaMismatches(name, {}); return \`\${name}: no error\`; }
         catch (error) { return error instanceof RangeError ? "RangeError" : \`\${name}: \${error}\`; }
       })));`,
    );
    assert.deepEqual(unknownNames, ["RangeError", "RangeError", "RangeError", "RangeError"]);
    // Each static import of a built file is a relative path, so no file loads a builtin or a package.
    for (const file of readdirSync(join(SCHEMAS_DIR, "dist"), {
      recursive: true,
      encoding: "utf8",
    })) {
      if (!file.endsWith(".js")) continue;
      const code = readFileSync(join(SCHEMAS_DIR, "dist", file), "utf8");
      assert.doesNotMatch(code, /\bimport\s*\(/, `${file} has a dynamic import`);
      for (const match of code.matchAll(
        /^\s*(?:(?:import|export)\b[^;]*?\bfrom|import)\s*["']([^"']+)["']/gm,
      )) {
        assert.match(match[1] ?? "", /^\.\.?\//, `${file} imports ${match[1]}`);
      }
    }
    // A copy outside the workspace can resolve no package, so each import must be inside dist.
    const folder = mkdtempSync(join(tmpdir(), "tavola-schemas-dist-"));
    try {
      cpSync(join(SCHEMAS_DIR, "dist"), folder, { recursive: true });
      writeFileSync(join(folder, "package.json"), '{ "type": "module" }\n');
      const alone = runModuleScript(
        folder,
        `const { findSchemaMismatches } = await import("./index.js");
         console.log(JSON.stringify(findSchemaMismatches("front-matter", {}).map((m) => m.keyword)));`,
      );
      assert.ok(Array.isArray(alone) && alone.includes("required"), "the copy did not check");
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it("008/S-003 the spec's tree and diagnostic examples compile against the built types", () => {
    buildSchemasPackage();
    const treeTypes = readRepositoryText("docs/spec/tree-types.md");
    const typeBlock = findFencedBlock(treeTypes, "## 2. Types", "ts");
    const generated = readFileSync(join(SCHEMAS_DIR, "src/generated/tree.ts"), "utf8");
    assert.ok(
      generated.includes(typeBlock.replace(/^interface /gm, "export interface ")),
      "the built tree types are not the block of tree types §2",
    );
    const ignored = spawnSync(
      "git",
      ["check-ignore", "-q", "packages/schemas/src/generated/tree.ts"],
      {
        cwd: REPO_ROOT,
      },
    );
    assert.equal(ignored.status, 0, "Git does not ignore the built tree types");
    const interfaces = findNodeInterfaces(typeBlock);
    // Each interface with a type literal anywhere in its body must be in the map, in any field order.
    const typedInterfaces = typeBlock
      .split(/^(?=interface )/m)
      .filter((part) => part.startsWith("interface ") && /\btype: "\w+"/.test(part));
    assert.equal(
      interfaces.size,
      typedInterfaces.length,
      "an interface of tree types §2 was not read",
    );
    const tree: unknown = JSON.parse(findFencedBlock(treeTypes, "## 3. JSON example", "json"));
    const diagnostic = findFencedBlock(
      readRepositoryText("docs/spec/diagnostic.md"),
      "## Example",
      "json",
    );
    const entry = join(SCHEMAS_DIR, "dist/index.js");
    const source = [
      `import type { Diagnostic, Node, Parent, ${[...new Set(interfaces.values())].join(", ")} } from ${JSON.stringify(entry)};`,
      ...buildTreeDeclarations(tree, interfaces),
      `const diagnostic: Diagnostic = ${diagnostic};`,
      "export { diagnostic, node0 };",
    ].join("\n");
    const compiled = compileSource(source);
    assert.equal(compiled.status, 0, compiled.output);
    const broken = compileSource(
      `${source}\nconst wrong: Diagnostic = { ...diagnostic, severity: "info" };\nexport { wrong };`,
    );
    assert.notEqual(
      broken.status,
      0,
      "a wrong severity compiles, so the Diagnostic type checks nothing",
    );
    const wrongTree = JSON.parse(
      JSON.stringify(tree).replace('"type":"heading",', '"type":"heading","extra":1,'),
    );
    const brokenTree = compileSource(
      [
        source.split("\n")[0],
        ...buildTreeDeclarations(wrongTree, interfaces),
        "export { node0 };",
      ].join("\n"),
    );
    assert.notEqual(
      brokenTree.status,
      0,
      "an extra heading field compiles, so the tree types check nothing",
    );
  });
});
