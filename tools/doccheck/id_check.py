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
sys.exit(1 if bad else 0)
