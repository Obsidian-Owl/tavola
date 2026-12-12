#!/usr/bin/env python3
"""Id checks for the current docs.

- Each decision, U, O, C, EXP and X-ENG id cited in current docs exists in its record file.
- Each experiment step that the roadmap names is in the Milestone column of experiments.md.
- Each topic Decisions table uses the register or conflict log title.
- Each id in the Changes column of a conflict record cites that record: in its register row
  for a decision or U id, in its conflict row for a C id.
"""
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
# The roadmap MAY name an experiment for a step: in a table row of that step, or
# in the gate diagram as an edge `E01["EXP-01: …"] -.-> M0`. Each step that the
# roadmap names for an experiment must be in its Milestone column.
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
road_text = (A/'roadmap.md').read_text()
for line in road_text.splitlines():
    m = re.match(r'\|\s*(M\d|v1\.\d)\b[^|]*\|(.*)\|\s*$', line)
    if m:
        for i in expand(m.group(2)):
            road.setdefault(i, set()).add(m.group(1))
    e = re.match(r'\s*\w+\["((?:EXP-\d\d|X-ENG-\d))[^"]*"\]\s*-\.->\s*(M\d|V1\d)\b', line)
    if e:
        step = e.group(2) if e.group(2).startswith('M') else 'v1.' + e.group(2)[2]
        road.setdefault(e.group(1), set()).add(step)
mism = 0
for i, steps in sorted(road.items()):
    if i not in home:
        continue  # the unknown-id check above reports it
    extra = steps - home[i]
    if extra:
        mism += 1; print(f'milestone  {i:8} roadmap {", ".join(sorted(extra))}; experiments.md {", ".join(sorted(home[i]))}')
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
# Record citations: the Changes column of the conflict log names each decision id,
# U id or conflict id that a record changed, or "None". The register row of each
# decision or U id cites the record, and so does the conflict row of each C id.
def cells(line):
    return [c.strip() for c in re.split(r'(?<!\\)\|', line.strip().strip('|'))]
did_rx = r'(?:SYN|CMP|VIE|SEC|AGT|PKG|PPT|BRW|ENG)-\d\d|U\d{1,2}|C\d\d'
reg_rows, con_rows = {}, {}
for line in (A/'decision-register.md').read_text().splitlines():
    m = re.match(r'\|\s*((?:SYN|CMP|VIE|SEC|AGT|PKG|PPT|BRW|ENG)-\d\d|U\d{1,2})\s*\|', line)
    if m: reg_rows[m.group(1)] = line
col = None
cbad = 0
for line in (A/'conflict-log.md').read_text().splitlines():
    if line.startswith('| ID |') and 'Changes' in line:
        col = cells(line).index('Changes')
    m = re.match(r'\|\s*(C\d\d)\s*\|', line)
    if m: con_rows[m.group(1)] = line
for cid, line in sorted(con_rows.items()):
    c = cells(line)
    if col is None or len(c) <= col:
        cbad += 1; print(f'changes    {cid} has no Changes cell'); continue
    ids = re.findall(r'(?<![\w-])(' + did_rx + r')(?![\w-])', c[col])
    if not ids and c[col] != 'None':
        cbad += 1; print(f'changes    {cid} Changes cell "{c[col]}" names no id and is not "None"')
    for did in ids:
        is_c = re.fullmatch(r'C\d\d', did) is not None
        row = con_rows.get(did, '') if is_c else reg_rows.get(did, '')
        home = 'conflict' if is_c else 'register'
        if not re.search(r'(?<![\w-])' + cid + r'(?!\d)', row):
            cbad += 1; print(f'citation   {cid} changes {did}, but the {home} row of {did} does not cite {cid}')
print(f'record citations: conflicts {len(con_rows)}, missing {cbad}')
sys.exit(1 if bad or mism or tbad or cbad else 0)
