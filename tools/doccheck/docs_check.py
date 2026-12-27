#!/usr/bin/env python3
"""Structure checks for the Tavola documentation standard (docs/STANDARD.md).

Checks every Markdown file in the repository (except node_modules, .git and the .stryker-tmp sandbox):
  - links: each relative link resolves to a file, and each #anchor to a heading
  - header: the header rule of docs/STANDARD.md section 3, for each layer:
      L0      summary box and Status line
      L1, L2  summary box, Status line and Read next
      L3      title, then one line: **Status:** ... **Purpose:** ... **Owner:** ...
      L4      Status line that starts with "archive"
  - budget: layers L0 to L2 stay inside their word budgets. A word is a token
      with a letter or a digit, so table pipes and list marks do not count.
      The L0 index docs/README.md also stays inside its character budget,
      because link targets cost characters but not words.
  - archive: L1 files, L2 files and docs/spec/ files do not link docs/archive/
      (docs/STANDARD.md section 4)
  - summary box (L0 to L2): the lines **What:**, **Who:** and **Decision:**.
      The text after the **Decision:** label has 200 characters or fewer.
      Link targets and backticks do not count; link text counts.
  - anchor advice (no failure): a link to pins.md with no section anchor, and a
      link from an L1 or L2 file to another L1 or L2 file with no section anchor.
      Links in a heading, a Read next line, a "Read next" section or a glossary
      "Homes:" line are exempt.

Usage: python3 -I tools/doccheck/docs_check.py [repo_root]
Exit code 1 if any check fails.
"""
import os
import re
import sys
import unicodedata
from urllib.parse import unquote

# Layer of each path. The first match wins. Paths are relative to the root.
LAYERS = [
    (r"^AGENTS\.md$", "L0"),
    (r"^README\.md$", "L0"),
    (r"^docs/README\.md$", "L0"),
    (r"^docs/architecture/README\.md$", "L1"),
    (r"^docs/architecture/(decision-register|conflict-log|experiments|open-items|traceability)\.md$", "L3"),
    (r"^docs/architecture/examples/", "EX"),
    (r"^docs/spec/", "L3"),
    (r"^docs/archive/", "L4"),
    (r"^docs/", "L2"),
    # Spec Kit preset templates: links resolve from a feature folder (TEMPLATE_HOME).
    (r"^(tools/speckit/[a-z-]+|\.specify/presets/[a-z-]+)/templates/", "TEMPLATE"),
    (r"^tools/", "TOOL"),
    # Factory files (docs/factory/README.md): agent prompts, Spec Kit files and templates.
    (r"^\.specify/memory/constitution\.md$", "L2"),
    (r"^\.claude/review/", "L2"),
    (r"^\.specify/", "TOOL"),
    (r"^\.claude/", "TOOL"),
    (r"^\.github/", "TOOL"),
]
BUDGET = {"L0": 500, "L1": 2500, "L2": 3500}
# Files with their own budget (docs/STANDARD.md section 7).
FILE_BUDGET = {"README.md": 150, "docs/README.md": 1500, "docs/glossary.md": 6600,
               "docs/architecture/pins.md": 5500, "docs/architecture/delivery-roadmap.md": 4500}
# A preset template becomes a file in this folder, so its links resolve from here.
# A link to a sibling feature file, such as plan.md, is not checked.
TEMPLATE_HOME = os.path.join("features", "000-template")
# Character budgets (docs/STANDARD.md section 7). Every character counts, link targets too.
CHAR_BUDGET = {"docs/README.md": 10000}
NO_ARCHIVE_LINKS = {"L1", "L2"}
NEEDS_SUMMARY = {"L0", "L1", "L2"}
NEEDS_STATUS = {"L0", "L1", "L2", "L3", "L4"}
NEEDS_READ_NEXT = {"L1", "L2"}
SUMMARY_LINES = ("> - **What:**", "> - **Who:**", "> - **Decision:**")
DECISION_LINE = re.compile(r"^>\s*-\s*\*\*Decision:\*\*(.*)$")
DECISION_MAX = 200  # characters after the label (docs/STANDARD.md section 3)
L3_LINE = re.compile(r"^\*\*Status:\*\*.*\*\*Purpose:\*\*.*\*\*Owner:\*\*")
REQUIRED_FILES = ["AGENTS.md", "docs/README.md", "docs/glossary.md", "docs/architecture/README.md"]
# A file may set its own layer with <!-- doc-layer: L2 --> in its first 5 lines.
LAYER_OVERRIDE = re.compile(r"<!--\s*doc-layer:\s*(L[0-4]|EX)\s*-->")

LINK = re.compile(r"(?<!!)\[[^\]]*\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)")
HTML_ID = re.compile(r"<a\s+(?:id|name)=\"([^\"]+)\"")


def layer_of(rel, text):
    head = "\n".join(text.split("\n")[:5])
    m = LAYER_OVERRIDE.search(head)
    if m:
        return m.group(1)
    for pat, layer in LAYERS:
        if re.search(pat, rel):
            return layer
    return "L2"


def decision_length(top):
    """Characters of the Decision line after its label, or None if there is none.

    A continuation line of the same box item (a '>' line that does not start a new
    item) belongs to the Decision line. Link targets and backticks do not count.
    """
    lines = top.split("\n")
    for i, line in enumerate(lines):
        m = DECISION_LINE.match(line)
        if not m:
            continue
        parts = [m.group(1)]
        for nxt in lines[i + 1:]:
            if not nxt.startswith(">") or re.match(r"^>\s*-\s", nxt) or not nxt[1:].strip():
                break
            parts.append(nxt[1:])
        value = " ".join(p.strip() for p in parts).strip()
        value = re.sub(r"(?<!!)\[([^\]]*)\]\([^)]*\)", r"\1", value)
        value = value.replace("`", "")
        return len(value)
    return None


def strip_code(text):
    """Remove fenced code blocks and inline code, keep line count."""
    out, in_fence, fence = [], False, ""
    for line in text.split("\n"):
        s = line.strip()
        m = re.match(r"^(`{3,}|~{3,})", s)
        if in_fence:
            if s.startswith(fence) and s.strip(fence[0]) == "":
                in_fence = False
            out.append("")
            continue
        if m:
            in_fence, fence = True, m.group(1)
            out.append("")
            continue
        out.append(re.sub(r"`[^`]*`", "", line))
    return "\n".join(out)


def slug(heading, seen):
    """GitHub heading anchor."""
    h = re.sub(r"<[^>]+>", "", heading)
    h = re.sub(r"!?\[([^\]]*)\]\([^)]*\)", r"\1", h)
    h = h.strip().lower()
    h = "".join(
        c for c in h
        if c in " -_" or unicodedata.category(c)[0] in ("L", "N")
    )
    h = h.replace(" ", "-")
    n = seen.get(h, 0)
    seen[h] = n + 1
    return h if n == 0 else f"{h}-{n}"


def headings(text):
    """(line, level, title, anchor) for each ATX heading outside code fences.

    A fence closes only with the same character, at least as many times as it
    opened, so a longer outer fence keeps the inner fences and headings inside it.
    """
    seen, out, fence = {}, [], ""
    for i, line in enumerate(text.split("\n"), 1):
        m = re.match(r"^\s{0,3}(`{3,}|~{3,})(.*)$", line)
        if fence:
            if m and m.group(1)[0] == fence[0] and len(m.group(1)) >= len(fence) and not m.group(2).strip():
                fence = ""
            continue
        if m:
            fence = m.group(1)
            continue
        h = re.match(r"^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$", line)
        if h:
            title = h.group(2)
            out.append((i, len(h.group(1)), title, slug(title.replace("`", ""), seen)))
    return out


def anchors(text):
    """Heading anchors (GitHub style) and explicit HTML ids, outside code fences."""
    out = {a for _, _, _, a in headings(text)}
    for line in strip_code(text).split("\n"):
        out.update(HTML_ID.findall(line))
    return out


def md_files(root):
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in (".git", "node_modules", ".stryker-tmp")]
        for f in files:
            if f.endswith(".md"):
                yield os.path.join(d, f)


def main(root):
    root = os.path.abspath(root)
    files = sorted(md_files(root))
    texts = {f: open(f, encoding="utf-8").read() for f in files}
    anchor_cache = {}
    problems = {"link": [], "archive": [], "header": [], "budget": []}
    archive_dir = os.path.join(root, "docs", "archive")
    advice = []
    for f in files:
        rel = os.path.relpath(f, root)
        text = texts[f]
        layer = layer_of(rel, text)
        body = strip_code(text)
        # Links.
        section = ""
        for lineno, line in enumerate(body.split("\n"), 1):
            if line.startswith("#"):
                section = line.lstrip("#").strip()
            # A heading may name a whole topic file, and a Read next line or section lists files.
            # A glossary "Homes:" line names the topic files of its section.
            exempt = line.startswith("#") or section.endswith("Read next") or "**Read next:**" in line \
                or line.startswith("Homes: ")
            for target in LINK.findall(line):
                if re.match(r"^[a-z][a-z0-9+.-]*:", target, re.I):
                    continue  # http:, mailto: and other schemes
                path, _, frag = target.partition("#")
                if layer == "TEMPLATE" and path and "/" not in path:
                    continue  # a sibling feature file, which exists only in a feature folder
                here = os.path.join(root, TEMPLATE_HOME) if layer == "TEMPLATE" else os.path.dirname(f)
                dest = os.path.normpath(os.path.join(here, unquote(path))) if path else f
                if not os.path.exists(dest):
                    problems["link"].append(f"{rel}:{lineno} missing file: {target}")
                    continue
                if (layer in NO_ARCHIVE_LINKS or rel.startswith("docs/spec/")) \
                        and (dest == archive_dir or dest.startswith(archive_dir + os.sep)):
                    problems["archive"].append(f"{rel}:{lineno} links docs/archive/: {target}")
                if not frag and dest.endswith(os.path.join("architecture", "pins.md")) and dest != f \
                        and not rel.startswith("docs/archive/"):
                    advice.append(f"{rel}:{lineno} link to pins.md has no section anchor")
                elif not frag and dest.endswith(".md") and dest != f and layer in ("L1", "L2") \
                        and not exempt:
                    drel = os.path.relpath(dest, root)
                    dlayer = layer_of(drel, texts.get(dest) or open(dest, encoding="utf-8").read())
                    if dlayer in ("L1", "L2"):
                        advice.append(f"{rel}:{lineno} link to {drel} has no section anchor")
                if frag and dest.endswith(".md"):
                    if dest not in anchor_cache:
                        t = texts.get(dest) or open(dest, encoding="utf-8").read()
                        anchor_cache[dest] = anchors(t)
                    if unquote(frag).lower() not in anchor_cache[dest]:
                        problems["link"].append(f"{rel}:{lineno} missing anchor: {target}")
        # Header block.
        top = "\n".join(l for l in text.split("\n")[:25] if not LAYER_OVERRIDE.search(l))
        if layer in NEEDS_SUMMARY and not re.search(r"^>\s*\*\*Summary\*\*", top, re.M):
            problems["header"].append(f"{rel} ({layer}): no '> **Summary**' box near the top")
        if layer in NEEDS_STATUS and not re.search(r"^\*\*Status:\*\*", top, re.M):
            problems["header"].append(f"{rel} ({layer}): no '**Status:**' line near the top")
        if layer in NEEDS_SUMMARY:
            for label in SUMMARY_LINES:
                if not re.search("^" + re.escape(label), top, re.M):
                    problems["header"].append(f"{rel} ({layer}): the Summary box has no '{label}' line")
        if layer in NEEDS_SUMMARY:
            n_dec = decision_length(top)
            if n_dec is not None and n_dec > DECISION_MAX:
                problems["header"].append(
                    f"{rel} ({layer}): the Decision line has {n_dec} characters after the label, "
                    f"limit {DECISION_MAX} (STANDARD §3)")
        if layer in NEEDS_READ_NEXT and not re.search(r"\*\*Read next:\*\*", top):
            problems["header"].append(f"{rel} ({layer}): no '**Read next:**' near the top")
        if layer == "L3":
            lines = [l for l in text.split("\n") if l.strip() and not LAYER_OVERRIDE.search(l)]
            if len(lines) < 2 or not lines[0].startswith("# ") or not L3_LINE.match(lines[1]):
                problems["header"].append(
                    f"{rel} (L3): the line after the title must be "
                    "'**Status:** ... **Purpose:** ... **Owner:** ...'")
        if layer == "L4" and not re.search(r"^\*\*Status:\*\*\s*archive", top, re.M):
            problems["header"].append(f"{rel} (L4): Status line must start with 'archive'")
        # Budget.
        limit = FILE_BUDGET.get(rel, BUDGET.get(layer))
        if limit:
            n = sum(1 for w in text.split() if re.search(r"\w", w))
            if n > limit:
                problems["budget"].append(f"{rel} ({layer}): {n} words, budget {limit}")
        if rel in CHAR_BUDGET and len(text) > CHAR_BUDGET[rel]:
            problems["budget"].append(f"{rel} ({layer}): {len(text)} characters, budget {CHAR_BUDGET[rel]}")
    for req in REQUIRED_FILES:
        if not os.path.exists(os.path.join(root, req)):
            problems["header"].append(f"{req}: required file is missing")
    failed = False
    for kind, items in problems.items():
        print(f"{kind} check: {len(items)} problem(s)")
        for p in items:
            print(f"  {p}")
        failed |= bool(items)
    print(f"anchor advice: {len(advice)} link(s) with no section anchor (STANDARD §4)")
    for a in advice:
        print(f"  {a}")
    print(f"{len(files)} Markdown files checked.")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
