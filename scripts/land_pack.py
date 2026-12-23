"""Everything site/3d/land.js needs: hill heights, the coast and town names (METHODS PL, step 3).
python3 -I scripts/land_pack.py WORK SITE BBS_TRENDS.csv COUNTRIES_10M.json [boots]     COUNTRIES_10M.json is world-atlas 2 (Natural Earth, public domain)
Writes SITE/3d/land.json and SITE/3d/land-coast.webp"""
import os; os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')      # one thread for each of the four workers
import sys, json, base64, numpy as np
from concurrent.futures import ProcessPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
WORK, SITE, TR, WORLD = sys.argv[1:5]; BOOT = int(sys.argv[5]) if len(sys.argv) > 5 else 100
sys.argv = ['land_fit.py', WORK, SITE, TR, '']
import land_fit as F
BIRDS = ['Cuckoo', 'Willow Warbler', 'Goldfinch', 'Chiffchaff', 'Blackcap', 'Nuthatch', 'Buzzard', 'Woodpigeon', 'Starling', 'Swift', 'Greenfinch', 'Turtle Dove', 'Curlew', 'Lapwing', 'House Martin', 'Blue Tit', 'Robin']
STEP, NX, NY = 20, 35, 63                       # the hills are kept every 20 km, from the corner of the national grid
tr = F.pd.read_csv(TR); CODE = {s.strip('()'): str(c).strip() for s, c in zip(tr.species.astype(str), tr.code)}
gx, gy = np.meshgrid(np.arange(NX) * STEP, np.arange(NY) * STEP); Q = np.c_[gx.ravel(), gy.ravel()].astype(np.float32)
near = np.sqrt(((Q[:, None] - F.X[None]) ** 2).sum(2)).min(1); use = np.where(near < 45)[0]      # a margin of sea, so the coast can be read between points
def kernel(X):
    d2 = ((X[:, None, :] - F.S[['e', 'n']].values[None]) ** 2).sum(2).astype(np.float32); sig = np.full(len(X), F.SIG, np.float32); has = (F.N > 0).astype(np.float32)
    for _ in range(60):
        K = np.exp(-d2 / (2 * sig[:, None] ** 2)); low = ((K @ has).min(1) < F.NEED) & (sig < 60)
        if not low.any(): break
        sig[low] += 1
    K[K < .002] = 0; return K
KQ = kernel(Q[use])
def bird(name):
    Y, top = F.table(CODE[name]); h = F.fit(KQ, Y, F.N); land = F.fit(F.K, Y, F.N)
    r = np.random.default_rng(1); up = np.zeros(len(use)); coarse = []                        # walk squares drawn again at random: does the hill still end higher, or lower, than it began?
    nat = []
    w = near[use] < 12
    for _ in range(BOOT):
        s = r.integers(0, len(F.S), len(F.S)); q = F.fit(KQ[:, s], Y[s], F.N[s], 12); up += q[:, 5] > q[:, 0]; nat.append(q[w].mean(0))
    up /= max(BOOT, 1); nat = np.array(nat)
    return name, h, land.mean(0), up, (np.percentile(nat[:, 5] / nat[:, 0], [2.5, 97.5]) if BOOT else [0, 0]), land.max(0), top
def coast():
    import cv2, shapely.geometry as G
    from pyproj import Transformer
    t = json.load(open(WORLD)); sc, tl = t['transform']['scale'], t['transform']['translate']
    arcs = [np.cumsum(np.array(a), 0) * sc + tl for a in t['arcs']]; line = lambda ids: np.concatenate([(arcs[i] if i >= 0 else arcs[~i][::-1])[(1 if k else 0):] for k, i in enumerate(ids)])
    to = Transformer.from_crs(4326, 27700, always_xy=True); K = 4; W, H = 700, 1260; im = np.zeros((H * K, W * K), np.uint8)
    for g in t['objects']['countries']['geometries']:
        if g['properties']['name'] not in ('United Kingdom', 'Isle of Man'): continue
        for poly in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']]):
            p = line(poly[0]); e, n = [x / 1000 for x in to.transform(p[:, 0], p[:, 1])]
            if e.mean() < 190 and 280 < n.mean() < 620 and g['properties']['name'] != 'Isle of Man' and G.Polygon(np.c_[e, n]).area > 5000: continue       # Northern Ireland: see METHODS
            cv2.fillPoly(im, [np.int32(np.c_[(e + 10) * K, n * K])], 255)                       # row 0 is the south; 10 km of sea west of the grid
    d = cv2.distanceTransform(im, cv2.DIST_L2, 5) / K - cv2.distanceTransform(255 - im, cv2.DIST_L2, 5) / K
    d = cv2.resize(d.astype(np.float32), (W // 5 * 2, H // 5 * 2), interpolation=cv2.INTER_AREA)               # one pixel is 2.5 km
    v = np.where(d > 0, 128 + d * 5, 128 + d * 5 / 2.2); cv2.imwrite(f'{SITE}/3d/land-coast.webp', np.clip(v, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 101])      # 1 step = 0.2 km inland, 0.44 km out at sea
if __name__ == '__main__':
    coast()
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(bird, BIRDS))
    out = dict(step=STEP, size=[NX, NY], periods=['1994–98', '1999–2003', '2004–08', '2009–13', '2014–18', '2019–24'], birds={})
    for name, h, mean, up, ci, mx, top in R:
        full = np.zeros((6, NX * NY), np.float32); full[:, use] = h.T; peak = full[:, near < 12].max(); q = np.clip(np.round(np.sqrt(full / peak) * 255), 0, 255).astype(np.uint8)       # square roots keep the low ground exact
        sure = np.zeros(NX * NY, np.uint8) + 1; sure[use] = np.where(up > .975, 2, np.where(up < .025, 0, 1))
        out['birds'][name] = dict(peak=round(float(peak), 3), mean=[round(float(x), 4) for x in mean], range=[round(float(x), 3) for x in ci], h=base64.b64encode(q.tobytes()).decode(), sure=''.join(map(str, sure)))
        print(f'{name:16s} peak {peak:6.2f} mean', np.round(mean, 2), 'change %.2f (%.2f to %.2f)' % (mean[5] / mean[0], *ci), 'clear on %.0f%% of land' % (100 * np.mean(abs(up[near[use] < 12] - .5) > .475)), 'cap', top)
    tj = json.load(open(f'{SITE}/places.json'))['town']; ge = json.load(open(f'{SITE}/grid.json'))['rows']; towns = []
    for t, i in tj.items():                 # the biggest place in each neighbourhood, to say where a tap has landed
        e, n = ge[i][1], ge[i][2]
        if all((e - a) ** 2 + (n - b) ** 2 >= 4 for _, a, b in towns): towns.append([t, e, n])
    out['towns'] = towns; print(len(towns), 'towns')
    json.dump(out, open(f'{SITE}/3d/land.json', 'w'), separators=(',', ':'), ensure_ascii=False)
