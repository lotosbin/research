#!/usr/bin/env python3
import os, sys, re, json
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = os.path.join(ROOT, 'index.html')
sys.path.insert(0, os.path.dirname(__file__))
import ext_data_p1 as p1
import ext_data_p2 as p2
import ext_data_p3 as p3

items = {}
items.update(p1.E)
items.update(p2.E2)
items.update(p3.E3)

s = open(P, encoding='utf-8').read()
start = s.find('const EXT = {')
assert start >= 0
meta = s.find('const META =', start)
assert meta >= 0
prefix = s[start:meta]
close_rel = prefix.rfind('\n};')
assert close_rel >= 0
close_at = start + close_rel

existing = set(re.findall(r'^  ([A-Za-z_][A-Za-z0-9_]*)\s*:', prefix, re.M))
assert {'lat', 'count'} <= existing

new_items = []
for key in items:
    if key in existing:
        continue
    title, html = items[key]
    html = html.replace('\\', '\\\\')
    html = html.replace('`', '\\`')
    html = html.replace('${', '\\${')
    html = '\n'.join(line.rstrip() for line in html.strip().splitlines())
    new_items.append(
        '  ' + key + ': {\n' +
        '    t: ' + json.dumps(title, ensure_ascii=False) + ',\n' +
        '    h: `' + html + '`\n' +
        '  }'
    )

assert len(existing) + len(new_items) == 69, (len(existing), len(new_items))

inserted = ',\n' + ',\n'.join(new_items) + '\n};'
s = s[:close_at] + inserted + s[close_at + len('\n};'):]
open(P, 'w', encoding='utf-8').write(s)
print('merged', len(new_items), 'new entries; existing', len(existing), 'total', len(existing)+len(new_items))
