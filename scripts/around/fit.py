"""Birds met on a survey walk in each 10 km square, 1994-98 and 2019-24 (METHODS AR).
python3 -I scripts/around/fit.py WORK SITE         writes WORK/meet.json
python3 -I scripts/around/fit.py WORK SITE test    predicts squares left out of the fit, and prints how well"""
import sys, os, json, numpy as np, pandas as pd
WORK, SITE = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__))
PERIODS = {'then': range(1994, 1999), 'now': [2019, 2021, 2022, 2023, 2024]}        # hardly any walks in 2020
REACH = np.array([30, 40, 55, 75, 100, 140]); ENOUGH = 60        # km (standard deviation of the bell curve); walks' worth of evidence
dens = json.load(open(f'{SITE}/dens.json')); grid = json.load(open(f'{SITE}/grid.json'))['rows']; code = json.load(open(f'{HERE}/codes.json')); S = dens['spp']
ids = [int(i) for i in dens['cells']]; M = np.array([dens['cells'][str(i)] for i in ids]); XY = np.array([[grid[i][1] * 10 + 5, grid[i][2] * 10 + 5] for i in ids], float); cell = {grid[i][0]: k for k, i in enumerate(ids)}
counts = pd.read_parquet(f'{WORK}/counts.parquet'); walks = pd.read_parquet(f'{WORK}/walks.parquet')[['square', 'year']].drop_duplicates()
hectad = lambda s: s[:3] + s[4]


def period(years):
    """The squares walked: which cell each is in, how many years it was walked, and birds of each kind added up over those years."""
    w = walks[walks.year.isin(years)]; n = w.groupby('square').year.nunique(); n = n[[hectad(s) in cell for s in n.index]]
    c = counts[counts.year.isin(years) & counts.square.isin(set(n.index))].merge(w, on=['square', 'year']).groupby(['square', 'species_code']).n.sum().unstack(fill_value=0).reindex(n.index, fill_value=0)
    return np.array([cell[hectad(s)] for s in n.index]), n.values.astype(float), c


pattern = lambda j: M[:, j] + .03 * M[:, j].mean()        # the BTO's 2007-09 pattern for one bird, never quite nought
data = {p: period(y) for p, y in PERIODS.items()}
if len(sys.argv) > 3:
    rng = np.random.default_rng(2)
    for p, (k, n, c) in data.items():
        D2 = ((XY[k][:, None] - XY[k][None]) ** 2).sum(2); fold = rng.integers(0, 10, len(k)); K = np.exp(-.5 * D2 / 900) * (fold[:, None] != fold[None]); out = []
        for j, s in enumerate(S):
            y = c[code[s]].values.astype(float); q = pattern(j)[k]; base = y.sum() / n.sum(); nq = n * q
            dev = lambda m: 2 * np.sum(np.where(y > 0, y * np.log(np.maximum(y, 1e-9) / (n * m)), 0) - (y - n * m))
            plain = (K @ y + .5 * base) / (K @ n + .5); ours = q * (K @ y + .5 * y.sum() / nq.sum() * q.mean()) / (K @ nq + .5 * q.mean()); d0 = dev(np.full(len(y), base))
            out.append((1 - dev(plain) / d0, 1 - dev(ours) / d0))
        a = np.array(out); print(p, len(k), 'squares; median share of deviance explained: plain local average %.3f, this method %.3f; better for %d of %d birds' % (*np.median(a, 0), (a[:, 1] > a[:, 0]).sum(), len(S)))
    sys.exit()
near = {p: ((XY[:, None] - XY[k][None]) ** 2).sum(2) for p, (k, _, _) in data.items()}
weight = np.minimum(*[np.array([np.exp(-.5 * near[p] / h ** 2) @ n for h in REACH]) for p, (_, n, _) in data.items()])        # the poorer period decides, so both use the same reach
h = REACH[np.where((weight >= ENOUGH).any(0), (weight >= ENOUGH).argmax(0), len(REACH) - 1)]; print('reach in km:', dict(zip(*np.unique(h, return_counts=True)))); res = {}
for p, (k, n, c) in data.items():
    K = np.exp(-.5 * near[p] / h[:, None] ** 2); A = []
    for j, s in enumerate(S):
        y = c[code[s]].values.astype(float); q = pattern(j); nq = n * q[k]; A.append(q * (K @ y + .5 * y.sum() / nq.sum() * q.mean()) / (K @ nq + .5 * q.mean()))
    res[p] = [[int(round(v * 100)) for v in r] for r in np.array(A).T]
json.dump(dict(spp=S, at=[[grid[k][1], grid[k][2]] for k in ids], ids=ids, **res), open(f'{WORK}/meet.json', 'w'), separators=(',', ':'))
