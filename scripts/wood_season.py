"""Weekly curves for the paper wood (METHODS, section WD). Usage: wood_season.py RAW_JSON ATLAS_JSON site
Writes site/3d/wood.json: for each subject, how much of it to show in each of 52 weeks (0 to 1), and where its drawing is on the sheet."""
import sys, json, numpy as np
raw, atlas, site = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]
smooth = lambda v: (np.roll(v, 1, -1) + v + np.roll(v, -1, -1)) / 3
petal = lambda v, drop=.3: np.clip(((v - v.min()) / (v.max() - v.min()) - drop) / (1 - drop), 0, 1)       # as in F: take off the year-round level and the lowest 30%
def months(a, b):                                                # weeks inside the flowering months given in the Plant Atlas, easing in and out over two weeks
    day = np.arange(52) * 7 + 3.5; s, e = (a - 1) * 30.44, b * 30.44; f = lambda s, e: np.clip(np.minimum(day - s, e - day) / 14 + .5, 0, 1); return f(s, e) if a <= b else np.maximum(f(s, 400), f(-60, e))
drop = np.zeros(365, bool); drop[[d - 1 for d in (1, 32, 60, 61, 91, 92, 121, 122, 152, 153, 182, 183, 213, 214, 244, 245, 274, 275, 305, 306, 335, 336, 365)]] = True   # as in FU
def weeks(x): v = np.array([x.get(str(i), 0) for i in range(1, 366)], float); v[drop] = 0; return v[:364].reshape(52, 7).sum(1)
FL = dict(snowdrop='Snowdrop', celandine='Lesser Celandine', primrose='Primrose', anemone='Wood Anemone', bluebell='Bluebell', cuckooflower='Cuckooflower')
FU = dict(elfcup='Scarlet Elfcup', velvet='Velvet Shank', dryad="Dryad's Saddle", beefsteak='Beefsteak Fungus', pennybun='Penny Bun', flyagaric='Fly Agaric', amethyst='Amethyst Deceiver')
BI = ['chiffchaff', 'willow-warbler', 'blackcap', 'cuckoo', 'redwing', 'brambling']; BU = {'brimstone': 'Brimstone', 'speckled-wood': 'Speckled Wood', 'silver-washed': 'Silver-washed Fritillary'}
flowers = {r['v']: r for r in json.load(open(site + '/flowers.json'))}; fungi = {r['v']: r for r in json.load(open(site + '/fungi.json'))}; typ = json.load(open(site + '/birdyear.json'))['typ']; out = {}
for k, n in FL.items(): v = petal(np.array(flowers[n]['w'][:52])) * months(*flowers[n]['fm']); out[k] = v / v.max()
for k, n in FU.items(): out[k] = petal(np.array(fungi[n]['w'][:52]))
for k in BI: out[k] = petal(np.array(typ[k.replace('-', '_')]), .15)
for k, n in BU.items():
    f = raw['fly'][n]; a, b = (smooth(weeks(f[p]) / weeks(raw[e])) for p, e in (('inat', 'life'), ('all', 'life'))); out[k] = petal(a)
    print(f"{n:26s} peak week {a.argmax()+1}, second check {b.argmax()+1}; weeks at half or more {[i+1 for i in range(52) if out[k][i] >= .5]}")
t = np.array([[sum(v[str(k)].get(str(w), 0) for v in raw['leaf'].values()) for w in range(1, 53)] for k in (37, 38, 39, 40)], float); s = smooth(smooth(t)); bud, green, gold, bare = s / s.sum(0)
leaf = green + gold + .35 * bud; leaf = np.clip((leaf - .1) / (leaf.max() - .1), 0, 1); turn = gold / (green + gold + 1e-9); turn[(np.arange(52) < 30)] = 0; turn = np.clip((turn - .13) / .75, 0, 1); turn = np.where(np.arange(52) >= 30, np.maximum.accumulate(turn), 0)
print('leaf notes', int(t.sum())); print('leaf', leaf.round(2).tolist()); print('turn', turn.round(2).tolist())
json.dump({'on': {k: v.round(3).tolist() for k, v in out.items()}, 'leaf': leaf.round(3).tolist(), 'turn': turn.round(3).tolist(), 'at': atlas}, open(site + '/3d/wood.json', 'w'), separators=(',', ':'))
for k, v in out.items(): print(f'{k:15s}', ''.join(' .:-=+*#%@'[int(x * 9.99)] for x in v))
