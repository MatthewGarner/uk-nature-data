"""Site files for lichens, dragonflies, butterflies and moths (METHODS NG).

Turns the exported group files into one small file per group, plus names.json for "find one".
Each species keeps its figures and one character per 10 km square:
  0 not recorded   1 found in the first period, not found again though the square was searched in the last
  2 found in the last period, not in the first though the square was searched then   3 found in both
  4 found, but the square was not searched well enough in the other period to say (or found only in between)
"Searched" is the export's rec mask: at least a quarter of the expected benchmark species found.
    python3 scripts/pack_new_groups.py GROUPS_DIR site
"""
import json, os, sys
SRC, SITE = sys.argv[1], sys.argv[2]
A = '0123456789abcdefghijklmnopqrstuv'
os.makedirs(f'{SITE}/ng', exist_ok=True)
N = len(json.load(open(f'{SITE}/grid.json'))['rows'])
names = []
for g in ['lichens', 'dragonflies', 'butterflies', 'moths']:
    d = json.load(open(f'{SRC}/{g}.json'))
    last = 1 << (len(d['periods']) - 1)
    rec = [A.index(c) for c in d['rec']]
    rec += [0] * (N - len(rec))
    out = {}
    for n, s in d['sp'].items():
        m = [A.index(c) for c in s['m']]
        assert len(m) <= N, n
        m += [0] * (N - len(m))   # the export drops trailing empty squares
        for i in (0, -1):   # the packed squares must add up to the export's own counts
            assert sum(bool(v & (1 if i == 0 else last)) for v in m) == s['n'][i], n
        q = ''
        for v, r in zip(m, rec):
            a, b = v & 1, v & last
            q += '0' if not v else '3' if a and b else '1' if a and r & last else '2' if b and r & 1 else '4'
        o = {'la': s['la'], 'pt': s['pt'], 'n': [s['n'][0], s['n'][-1]], 'm': q}
        if s['clear']: o['ok'] = 1
        if s['visitor']: o['mig'] = 1
        out[n] = o
        names.append([n, g])
    # the ten are chosen by the export's ranking, then put in the order of the figure on the card
    ratio = lambda n: out[n]['pt'][1] / max(out[n]['pt'][0], .001)
    up = sorted(d['gained'][:10], key=ratio, reverse=True)
    down = sorted(d['lost'][:10], key=ratio)
    json.dump({'per': [d['periods'][0], d['periods'][-1]], 'of': d['ranked_from'], 'known': d['known'], 'up': up, 'down': down, 'sp': out},
              open(f'{SITE}/ng/{g}.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(names, open(f'{SITE}/ng/names.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(names), 'species')
