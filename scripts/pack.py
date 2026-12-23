"""Pack the two big site files into smaller ones the page loads (same numbers, smaller encoding).

birds.json -> birds.min.json: each species' list of [square, atlas bits] pairs becomes one string with a
base-32 character per 10 km square ('0' = not recorded). dens.json -> dens.min.json: the per-square
densities become one integer column per species (value x 10; the source is already rounded to 0.1).
dens.first.json is the same table cut down to the bird the opening map starts on (the first in FSP in
index.html), dens.flock.json holds the other birds in its picker, and
grid.min.json is grid.json without the climate columns, so the first map is not waiting for data it does not draw.
The page decodes both back into exactly the original structures. Run after export.py / make_v4.py:
    python3 scripts/pack.py
"""
import json, os, re
S = os.path.join(os.path.dirname(__file__), '..', 'site')
A = '0123456789abcdefghijklmnopqrstuv'
N = len(json.load(open(f'{S}/grid.json'))['rows'])

birds = json.load(open(f'{S}/birds.json'))
out = []
for o in birds:
    m = ['0'] * N
    c = o['c']
    for i in range(0, len(c), 2):
        assert 0 < c[i + 1] < 32 and m[c[i]] == '0', (o['s'], c[i], c[i + 1])
        m[c[i]] = A[c[i + 1]]
    out.append({k: v for k, v in o.items() if k != 'c'} | {'m': ''.join(m)})
json.dump(out, open(f'{S}/birds.min.json', 'w'), separators=(',', ':'))

d = json.load(open(f'{S}/dens.json'))
ids = sorted(map(int, d['cells']))
v = [[round(d['cells'][str(i)][k] * 10) for i in ids] for k in range(len(d['spp']))]
for col in v:
    assert all(isinstance(x, int) for x in col)
out = {k: x for k, x in d.items() if k != 'cells'} | {'ids': ids, 'v': v}
json.dump(out, open(f'{S}/dens.min.json', 'w'), separators=(',', ':'))
fsp = re.search(r"const FSP=\[(.*?)\];", open(f'{S}/index.html').read(), re.S).group(1)
names = re.findall(r"\['([^']+)',", fsp)
ks = [d['spp'].index(n) for n in names]
assert len(ks) > 1
for f, pick in (('first', ks[:1]), ('flock', ks[1:])):
    cut = {'spp': [d['spp'][k] for k in pick], 'ctry': d['ctry'], 'ids': ids, 'v': [v[k] for k in pick]}
    json.dump(cut, open(f'{S}/dens.{f}.json', 'w'), separators=(',', ':'))
rows = json.load(open(f'{S}/grid.json'))['rows']
json.dump({'rows': [r[:3] for r in rows]}, open(f'{S}/grid.min.json', 'w'), separators=(',', ':'))
for f in ('birds', 'dens'):
    print(f, os.path.getsize(f'{S}/{f}.json') // 1024, '->', os.path.getsize(f'{S}/{f}.min.json') // 1024, 'KB')
