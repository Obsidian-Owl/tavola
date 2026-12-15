import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { loadLexicon, splitWords } from "../src/lexicon.ts";
import { Fixture } from "./fixture.ts";

const REPOSITORY = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

describe("lexicon", () => {
  it("reads every rule table of the real glossary and names doc", () => {
    const lexicon = loadLexicon(REPOSITORY);
    assert.ok(lexicon.verbs.has("parse"));
    assert.ok(lexicon.factoryVerbs.has("check"));
    assert.ok(lexicon.vagueVerbs.has("handle"));
    assert.ok(lexicon.genericNames.has("data"));
    assert.ok(lexicon.genericModules.has("utils"));
    assert.ok(lexicon.shortNames.has("ctx"));
    assert.equal(lexicon.bannedWords.get("doc"), "document");
    assert.ok(lexicon.shortForms.has("csv"));
    assert.equal(lexicon.synonyms.get("presentation"), "deck");
    assert.ok(lexicon.terms.has("lexicon"));
  });

  it("stops with the file when a rule table is missing", () => {
    const fixture = new Fixture({
      "docs/glossary.md": "# Glossary\n",
      "docs/factory/names.md": "# Names\n",
    });
    assert.throws(() => loadLexicon(fixture.root), /docs\/factory\/names\.md: no table "Verb"/);
  });

  it("splits each case into lower-case words", () => {
    assert.deepEqual(splitWords("CSVTable"), ["csv", "table"]);
    assert.deepEqual(splitWords("parseUrl"), ["parse", "url"]);
    assert.deepEqual(splitWords("MAX_BYTES"), ["max", "bytes"]);
    assert.deepEqual(splitWords("delivery-roadmap"), ["delivery", "roadmap"]);
  });
});
