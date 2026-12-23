"""Season petals for fungi (METHODS FU). Usage: fungi_season.py days.json site/fungi.json
Same shape as flowers.json: t Latin name, v English name, w 53 weekly values (share of effort, own maximum = 1), pk peak week,
plus n records, on [first, last] week at half the peak or more."""
import json, sys, numpy as np
D = json.load(open(sys.argv[1]))
SHOW = ["Scarlet Elfcup","Jelly Ear","Velvet Shank","Yellow Brain","St George's Mushroom","Dryad's Saddle","Giant Puffball","Beefsteak Fungus","Penny Bun",
        "Death Cap","Parasol","Fly Agaric","Shaggy Inkcap","Porcelain Fungus","Honey Fungus","Amethyst Deceiver","Orange Peel Fungus","Parrot Waxcap","Scarlet Waxcap",
        "Candlesnuff Fungus","Oyster Mushroom"]
A = lambda x: np.array([x.get(str(i), 0) for i in range(1, 366)], float)
# records that carry only a month or a year are stamped with its first day, so the first of every month is left out (both leap and ordinary years)
drop = np.zeros(365, bool)
for f in (1, 32, 60, 61, 91, 92, 121, 122, 152, 153, 182, 183, 213, 214, 244, 245, 274, 275, 305, 306, 335, 336): drop[f - 1] = True
drop[364] = True
def weeks(v): v = np.where(drop, 0, v); return np.array([v[7*w:7*w+7].sum() for w in range(52)])
def curve(v, e): r = weeks(v) / weeks(e); r = (np.roll(r, 1) + r + np.roll(r, -1)) / 3; return r / r.max()
def gap(a, b): d = abs(a - b) % 52; return min(d, 52 - d)
fungi, life = A(D['fungi']) - A(D['lichen']), A(D['inat'])
out = []; bad = []
for n, p in D['sp'].items():
    c = curve(A(p['all']), fungi); pk = int(c.argmax()); ni = sum(p['inat'].values()); g = None
    if ni >= 40: g = gap(pk, int(curve(A(p['inat']), life).argmax()))
    ok = g is not None and g <= 6
    a = b = pk
    while c[(b + 1) % 52] >= .5: b += 1
    while c[(a - 1) % 52] >= .5: a -= 1
    print(f"{'show' if n in SHOW else '    '} {n:24s} records {sum(p['all'].values()):6d}  peak week {pk+1:2d}  second check {'-' if g is None else g:>2} wk apart (n={ni})  half-peak weeks {a%52+1}-{b%52+1}")
    if n in SHOW:
        if not ok: bad.append(n)
        c = c.round(3); w = c.tolist(); w.append(round((w[51] + w[0]) / 2, 3))
        out.append(dict(t=D['keys'][n][0][0], v=n, w=w, pk=pk + 1, on=[a % 52 + 1, b % 52 + 1], n=sum(p['all'].values())))
assert not bad, bad
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False); print(len(out), 'fungi')
