#!/usr/bin/env python3
"""Check that every decision, U, O, C, EXP, X-ENG and REV id cited in current docs exists in its record file."""
import re, sys, pathlib
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
A = root/'docs/architecture'
def first_col(path, pat):
    ids = set()
    for line in path.read_text().splitlines():
        m = re.match(r'\|\s*(?:\[)?(' + pat + r')(?:\])?', line)
        if m: ids.add(m.group(1))
    return ids
dec = first_col(A/'decision-register.md', r'(?:SYN|CMP|VIE|SEC|AGT|PKG|PPT|BRW|ENG)-\d\d|U\d+')
opn = first_col(A/'open-items.md', r'O\d+')
con = first_col(A/'conflict-log.md', r'C\d\d')
exp = first_col(A/'experiments.md', r'EXP-\d\d|X-ENG-\d')
pats = {
 'decision': (re.compile(r'\b((?:SYN|CMP|VIE|SEC|AGT|PKG|PPT|BRW|ENG)-\d\d)\b'), dec),
 'user': (re.compile(r'(?<![\w-])(U\d{1,2})\b'), dec),
 'open': (re.compile(r'(?<![\w-])(O\d{1,2})\b'), opn),
 'conflict': (re.compile(r'(?<![\w-])(C\d\d)\b'), con),
 'experiment': (re.compile(r'\b(EXP-\d\d|X-ENG-\d)\b'), exp),
}
files = [p for p in (root/'docs').rglob('*') if p.suffix in ('.md', '.json') and 'archive' not in p.parts]
files += [root/'AGENTS.md', root/'README.md']
bad = 0
for p in sorted(files):
    if not p.exists(): continue
    for i, line in enumerate(p.read_text().splitlines(), 1):
        for kind, (rx, known) in pats.items():
            for m in rx.finditer(line):
                if m.group(1) not in known:
                    bad += 1
                    print(f'{kind:10} {m.group(1):8} {p.relative_to(root)}:{i}')
print(f'decisions {len(dec)}, open {len(opn)}, conflicts {len(con)}, experiments {len(exp)}; unknown refs {bad}')

# Experiment milestones: the Milestone column of experiments.md is the home.
# Each experiment that the roadmap names must sit in the same milestone there.
def expand(text):
    ids = set(re.findall(r'\b(?:EXP-\d\d|X-ENG-\d)\b', text))
    for a, b in re.findall(r'X-ENG-(\d) to X-ENG-(\d)', text):
        ids |= {f'X-ENG-{i}' for i in range(int(a), int(b) + 1)}
    return ids
home = {}
for line in (A/'experiments.md').read_text().splitlines():
    m = re.match(r'\|\s*(EXP-\d\d|X-ENG-\d)\s*\|.*\|\s*([^|]*?)\s*\|\s*$', line)
    if m:
        home[m.group(1)] = set(re.findall(r'M\d|v1\.\d', m.group(2)))
road = {}
for line in (A/'roadmap.md').read_text().splitlines():
    m = re.match(r'\|\s*(M\d|v1\.\d)\b[^|]*\|(.*)\|\s*$', line)
    if m:
        for i in expand(m.group(2)):
            road.setdefault(i, set()).add(m.group(1))
mism = 0
for i, ms in sorted(home.items()):
    if i.startswith('EXP-') and i not in road:
        mism += 1; print(f'milestone  {i:8} not in the roadmap; experiments.md says {", ".join(sorted(ms))}')
    elif i in road and road[i] != ms:
        mism += 1; print(f'milestone  {i:8} roadmap {", ".join(sorted(road[i]))}; experiments.md {", ".join(sorted(ms))}')
print(f'experiment milestones checked: {len(home)}; mismatches {mism}')

# Decision titles (E11): each topic Decisions table uses the register or conflict log title.
def titles(path, pat):
    t = {}
    for line in path.read_text().splitlines():
        m = re.match(r'\|\s*(' + pat + r')\s*\|\s*([^|]+?)\s*\|', line)
        if m: t[m.group(1)] = m.group(2)
    return t
title = titles(A/'decision-register.md', r'(?:SYN|CMP|VIE|SEC|AGT|PKG|PPT|BRW|ENG)-\d\d|U\d+')
title.update(titles(A/'conflict-log.md', r'C\d\d'))
tbad = 0
for p in sorted(A.glob('*.md')):
    text = p.read_text()
    m = re.search(r'\n## (?:\d+\. )?Decisions\n(.*?)(?=\n## |\Z)', text, re.S)
    if not m: continue
    start = text[:m.start()].count('\n') + 2
    for k, line in enumerate(m.group(1).splitlines()):
        if not line.startswith('|') or re.match(r'^\|[\s:|-]+\|$', line): continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        ids = re.findall(r'(?<![\w-])((?:SYN|CMP|VIE|SEC|AGT|PKG|PPT|BRW|ENG)-\d\d|U\d+|C\d\d)(?![\w-])', cells[0])
        if not ids: continue
        where = f'{p.relative_to(root)}:{start + k}'
        if len(ids) > 1:
            tbad += 1; print(f'title      {where} one id for each row, not {", ".join(ids)}')
        elif title.get(ids[0]) != cells[1]:
            tbad += 1; print(f'title      {where} {ids[0]} "{cells[1]}" should be "{title.get(ids[0])}"')
print(f'decision titles: mismatches {tbad}')
sys.exit(1 if bad or mism or tbad else 0)
