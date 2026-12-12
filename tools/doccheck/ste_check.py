#!/usr/bin/env python3
"""Heuristic ASD-STE100 checker for Markdown prose.

Checks the measurable STE rules on prose, headings, table cells of any length
and Mermaid labels (it skips other code blocks and front matter):
  - descriptive sentences longer than 25 words
  - paragraphs (or list items) with more than 6 sentences. A table cell of an
    L3 record or a spec file MAY hold more (STANDARD §5); each sentence still
    counts against the 25-word limit
  - -ing word forms (review each: STE allows them only in technical names).
    TECH_ING and TECH_PHRASES list the technical names that the count skips,
    and it skips a word in a "verbatim quotation" (STANDARD §5)
  - likely passive voice: a be-verb and a past participle, also with "not",
    "never", "only" or a similar word between them; and a table cell that
    starts with a past participle, such as "Shown as text" (a reduced passive)

Usage: python3 -I tools/doccheck/ste_check.py [--max-examples N] file.md [file2.md ...]
Exit code 0 always; this is an advisory report.
"""
import re
import sys
from collections import Counter

MAX_DESCRIPTIVE = 25
MAX_PARA_SENTENCES = 6

ING_ALLOW = {
    "string", "strings", "thing", "things", "something", "anything", "nothing",
    "everything", "during", "bring", "spring", "king", "ring", "sing", "wing",
    "ceiling", "sibling", "siblings", "swing", "sting", "bling", "ping", "ming",
    "nothing", "morning", "evening", "wedding", "pudding", "lightning",
}
# Technical names and nouns that end in -ing (STANDARD §5). The -ing count
# skips them and reports how many it skipped. Add a word only for a technical
# name, such as "heading", "closing fence" or "native rendering".
TECH_ING = {
    "heading", "headings", "warning", "warnings", "packaging", "drawing",
    "rendering", "mapping", "mappings", "engineering", "embedding", "meaning",
    "meanings", "closing", "opening", "signing", "finding", "findings",
    "encoding", "ranking", "clobbering", "operating", "padding", "substring",
    "substrings", "hatchling", "cascading", "scoring", "versioning", "floating",
    "nesting", "phishing", "trailing",
}
# Product names with an -ing word in them. The -ing count skips the whole name.
TECH_PHRASES = re.compile(r"Chrome for Testing|Trusted publishing|Cross-Origin Resource Sharing|secret scanning|running headers?|programming interface|processing unit|browsing context|processing instruction", re.I)
ABBREV = re.compile(r"\b(e\.g|i\.e|etc|vs|cf|approx|incl|Fig|No|Dr|Mr|Ms|St|al)\.", re.I)
PARTICIPLE = (r"(\w+ed|built|made|shown|known|given|done|written|run|set|kept|held|seen|taken|"
              r"found|read|sent|split|drawn|chosen|left|put|meant|met|frozen|hidden|begun|thrown|cut|withdrawn|broken)")
PASSIVE = re.compile(
    r"\b(is|are|was|were|be|been|being|gets|got)\s+((not|never|only|also|always|still|then|now|first)\s+)?"
    r"(\w+ly\s+)?" + PARTICIPLE + r"\b",
    re.I,
)
# A table cell that starts with a past participle is a reduced passive, such as
# "Shown as text" or "Never skipped". Status words and adjectives do not count.
# The participle must end the cell or come before a preposition, an adverb or a stop.
REDUCED = re.compile(r"^((not|never|only|also|always)\s+)?" + PARTICIPLE +
                     r"(?=\s*$|\s*[.;,:(]|\s+(by|as|in|to|for|with|from|at|on|into|first|only|once|here|there|later|again)\b)",
                     re.I)
NOT_REDUCED = {
    "accepted", "changed", "closed", "superseded", "rejected", "withdrawn", "deferred", "designed",
    "embedded", "signed", "unsigned", "required", "supported", "fixed", "limited", "nested",
    "mixed", "based", "named", "quoted", "related", "trusted", "untrusted", "locked",
    "sandboxed", "cut", "need", "seed", "speed", "feed", "red", "bed", "shed", "read", "set", "run",
    "put", "left", "split", "hundred", "kindred", "sacred",
}
MERMAID_LABEL = re.compile(r'"([^"]+)"|\|([^|]+)\||^\s*acc(?:Title|Descr):\s*(.*)$')


def prose_blocks(text):
    """Return (start_line, paragraph_text, is_cell) for prose paragraphs, list items and table cells."""
    lines = text.split("\n")
    i = 0
    # Skip front matter.
    if lines and lines[0].strip() == "---":
        j = 1
        while j < len(lines) and lines[j].strip() != "---":
            j += 1
        i = j + 1
    in_fence, fence, mermaid = False, "", False
    para, para_start = [], 0

    def flush():
        nonlocal para
        if para:
            yield_val = (para_start, " ".join(para), False)
            para = []
            return yield_val
        return None

    out = []
    while i < len(lines):
        raw = lines[i]
        s = raw.strip()
        m = re.match(r"^(`{3,}|~{3,})", s)
        if in_fence:
            if s.startswith(fence) and s.strip(fence[0]) == "":
                in_fence = False
            elif mermaid:
                for g in MERMAID_LABEL.findall(raw):
                    label = re.sub(r"<br\s*/?>", " ", next(x for x in g if x)).strip()
                    if label:
                        out.append((i + 1, label, "label"))
            i += 1
            continue
        if m:
            r = flush()
            if r: out.append(r)
            in_fence, fence = True, m.group(1)
            mermaid = s[len(fence):].strip().lower() == "mermaid"
            i += 1
            continue
        if s.startswith("|"):
            r = flush()
            if r: out.append(r)
            if not re.match(r"^\|?[\s:|-]+\|?$", s):  # skip separator rows
                header = i + 1 < len(lines) and re.match(r"^\|?[\s:|-]+\|?$", lines[i + 1].strip())
                for n, cell in enumerate(re.split(r"(?<!\\)\|", s.strip("|"))):
                    cell = re.sub(r"<br\s*/?>", " ", cell).strip()
                    if cell:  # the first cell names the row, so it is not a reduced passive
                        out.append((i + 1, cell, "header" if header else (True if n else "name")))
            i += 1
            continue
        if s.startswith("#"):
            r = flush()
            if r: out.append(r)
            out.append((i + 1, re.sub(r"^#+\s*", "", s), "heading"))
            i += 1
            continue
        if not s or s.startswith("<!--") or s.startswith("<a ") or re.match(r"^[-*_]{3,}$", s):
            r = flush()
            if r: out.append(r)
            i += 1
            continue
        raw = re.sub(r"^\s*>\s?", "", raw)  # quote boxes: treat their list items as items
        list_item = re.match(r"^(\s*)([-*+]|\d+[.)])\s+(.*)$", raw)
        if list_item:
            r = flush()
            if r: out.append(r)
            para, para_start = [list_item.group(3)], i + 1
            i += 1
            continue
        s = re.sub(r"^>\s?", "", s)
        if not para:
            para_start = i + 1
        para.append(s)
        i += 1
    r = flush()
    if r: out.append(r)
    return out


def clean(text):
    text = re.sub(r"!\[([^\]]*)\]\([^)]*\)", r"\1", text)   # images
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)    # links
    text = re.sub(r"`[^`]*`", "CODE", text)                 # inline code = one word
    text = re.sub(r"https?://\S+", "URL", text)
    text = re.sub(r"[*_]{1,3}", "", text)                   # emphasis markers
    return text


def sentences(text):
    t = ABBREV.sub(lambda m: m.group(0).replace(".", "§"), text)
    t = re.sub(r"(\d)\.(\d)", r"\1§\2", t)
    parts = re.split(r"(?<=[.!?])\s+(?=[\"'(\[A-Z0-9`])", t)
    return [p.replace("§", ".").strip() for p in parts if p.strip()]


def words(sentence):
    return re.findall(r"[A-Za-z0-9][A-Za-z0-9'’\-/.]*", sentence)


def check(path, max_examples):
    text = open(path, encoding="utf-8").read()
    long_s, long_p, passive = [], [], []
    ing = Counter()
    tech = 0
    total_sent, total_words = 0, 0
    record = bool(re.search(r"(^|/)docs/spec/|(decision-register|conflict-log|experiments|open-items|traceability)\.md$", path))
    for line, para, kind in prose_blocks(text):
        para, n_names = TECH_PHRASES.subn("NAME", para)
        tech += n_names
        is_cell = kind in (True, "header", "name")
        sents = sentences(clean(para))
        if len(sents) > MAX_PARA_SENTENCES and not (is_cell and record):
            long_p.append((line, len(sents)))
        if kind is True:
            first = REDUCED.match(clean(para).strip())
            if first and first.group(3).lower() not in NOT_REDUCED:
                passive.append((line, para))
        for s in sents:
            w = words(s)
            total_sent += 1
            total_words += len(w)
            if len(w) > MAX_DESCRIPTIVE:
                long_s.append((line, len(w), s))
            quoted = {q.lower() for q in re.findall(r"[A-Za-z]+ing\b", " ".join(re.findall(r'"([^"]*)"', s)))}
            for tok in w:
                lw = tok.lower().strip(".,;:'’")
                if lw.endswith("ing") and len(lw) > 4 and lw not in ING_ALLOW and "-" not in lw:
                    if lw in TECH_ING or lw in quoted:
                        tech += 1
                    else:
                        ing[lw] += 1
            if PASSIVE.search(s):
                passive.append((line, s))
    print(f"\n=== {path}")
    if total_sent == 0:
        print("  no prose found")
        return
    print(f"  sentences: {total_sent}, mean length: {total_words / total_sent:.1f} words")
    print(f"  sentences > {MAX_DESCRIPTIVE} words: {len(long_s)} ({100 * len(long_s) / total_sent:.1f}%)")
    print(f"  paragraphs/list items > {MAX_PARA_SENTENCES} sentences: {len(long_p)}")
    print(f"  -ing forms (review; allowed only in technical names): {sum(ing.values())} total; {tech} technical names skipped")
    if ing:
        print("    top: " + ", ".join(f"{w}×{n}" for w, n in ing.most_common(25)))
    print(f"  likely passive voice: {len(passive)}")
    for line, n, s in long_s[:max_examples]:
        print(f"    L{line} [{n}w] {s[:160]}{'…' if len(s) > 160 else ''}")
    for line, n in long_p[:max_examples]:
        print(f"    L{line} paragraph has {n} sentences")
    for line, s in passive[:max_examples]:
        print(f"    L{line} passive? {s[:140]}{'…' if len(s) > 140 else ''}")


def main(argv):
    max_examples = 8
    files = []
    it = iter(argv)
    for a in it:
        if a == "--max-examples":
            max_examples = int(next(it))
        else:
            files.append(a)
    for f in files:
        check(f, max_examples)


if __name__ == "__main__":
    main(sys.argv[1:])
