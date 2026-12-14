#!/usr/bin/env python3
"""Compare rule ids in docs/spec/rules.md with rule ids used in current docs.

A Severity cell MAY name several severities, such as "warning; error in code" or
"error; note in a file of a newer minor version". A use of the rule matches if it
names any severity of that cell.
"""
import re, sys, pathlib
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
rules = root/'docs/spec/rules.md'
cats = ['syntax','asset','fence','meta','id','schema','ref','content','safety','limit','a11y','deck','theme','policy','export']
idre = re.compile(r'`((?:%s)\.[a-z0-9]+(?:-[a-z0-9]+)*)`' % '|'.join(cats))
reg = {}
aliases = set()
in_other = False
for line in rules.read_text().splitlines():
    if line.startswith('## Other names') or line.startswith('## Rule id aliases'): in_other = True
    if in_other:
        for m in idre.finditer(line): aliases.add(m.group(1))
        continue
    m = re.match(r'\|\s*`([a-z0-9.\-]+)`\s*\|\s*([^|]+?)\s*\|.*\|\s*\[([^\]]+)\]\(([^)]+)\)\s*\|\s*$', line)
    if m: reg[m.group(1)] = (set(re.findall(r'\b(error|warning|note)\b', m.group(2))), m.group(4).split('#')[0].split('/')[-1])
files = [p for p in (root/'docs').rglob('*.md') if 'archive' not in p.parts and p.name not in ('rules.md', 'conflict-log.md')]
files += [root/'AGENTS.md', root/'README.md']
files += list((root/'docs/spec/schemas').glob('*.json')) if (root/'docs/spec/schemas').exists() else []
used = {}
for p in files:
    if not p.exists(): continue
    for i, line in enumerate(p.read_text().splitlines(), 1):
        for m in idre.finditer(line):
            if m.group(1) in ('deck.slide-level',) or m.group(1).endswith('.json') or m.group(1).endswith('.md'): continue
            used.setdefault(m.group(1), []).append((p.relative_to(root).as_posix(), i, line))
problems = []
sevre = re.compile(r'\b(error|warning|note)\b')
print('== used but not in registry')
for k in sorted(used):
    if k not in reg:
        tag = ' (alias)' if k in aliases else ''
        problems.append(k); print(f'  {k}{tag}: ' + ', '.join(f'{f}:{n}' for f, n, _ in used[k][:4]))
print('== in registry but not used by home file')
for k, (sev, home) in sorted(reg.items()):
    homes = {f.split('/')[-1] for f, _, _ in used.get(k, [])}
    if home not in homes:
        problems.append(k); print(f'  {k} home={home} used in: {sorted(homes) or "-"}')
print('== severity mismatch (row mentions id and exactly one severity word)')
for k, occ in sorted(used.items()):
    if k not in reg: continue
    for f, n, line in occ:
        if not line.startswith('|'): continue
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        sev = [c for c in cells if c in ('error','warning','note','info')]
        if len(sev) == 1 and sev[0] not in reg[k][0] and line.count('`') <= 4:
            problems.append(k); print(f'  {k}: registry {"/".join(sorted(reg[k][0]))}, {f}:{n} says {sev[0]}')
print(f'registry {len(reg)} ids, used {len(used)} ids')
print('== inline severity mismatch: `id` (level) or `id`: level, or "the level `id`"')
pat = re.compile(r'`([a-z0-9]+\.[a-z0-9-]+)`(?:\s*\((error|warning|note)|:\s*(error|warning|note))')
pat2 = re.compile(r'\b(error|warning|note)\s+`([a-z0-9]+\.[a-z0-9-]+)`')
for k, occ in sorted(used.items()):
    if k not in reg: continue
    for f, n, line in occ:
        for m in pat.finditer(line):
            if m.group(1) == k and (m.group(2) or m.group(3)) not in reg[k][0]:
                problems.append(k); print(f'  {k}: registry {"/".join(sorted(reg[k][0]))}, {f}:{n} says {m.group(2) or m.group(3)}')
        for m in pat2.finditer(line):
            if m.group(2) == k and m.group(1) not in reg[k][0]:
                problems.append(k); print(f'  {k}: registry {"/".join(sorted(reg[k][0]))}, {f}:{n} says {m.group(1)}')

print(f'rule-id problems: {len(problems)}')
sys.exit(1 if problems else 0)
