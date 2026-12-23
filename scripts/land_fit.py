"""Local bird numbers for every 10 km square of Great Britain in six periods (METHODS PL, step 2).
python3 -I scripts/land_fit.py WORK SITE BBS_TRENDS.csv OUT.npz [sigma_km] [cap]"""
import sys, json, numpy as np, pandas as pd
from concurrent.futures import ProcessPoolExecutor
from pyproj import Transformer
W, SITE, TR, OUT = sys.argv[1:5]; SIG = float(sys.argv[5]) if len(sys.argv) > 5 else 25; CAP = float(sys.argv[6]) if len(sys.argv) > 6 else 99.5
WIN = [(1994, 1998), (1999, 2003), (2004, 2008), (2009, 2013), (2014, 2018), (2019, 2024)]; P = len(WIN); NEED = 40
walks = pd.read_parquet(f'{W}/walks.parquet'); cnt = pd.read_parquet(f'{W}/counts.parquet')
walks = walks[~walks.BBS_region.str[:4].isin(['ANTR', 'ARMA', 'DOWN', 'FERM', 'LDRY', 'TYRO', 'CHAN'])]
S = walks.drop_duplicates('square').sort_values('square').reset_index(drop=True); idx = pd.Series(S.index, index=S.square)
S['e'], S['n'] = [x / 1000 for x in Transformer.from_crs(4258, 27700, always_xy=True).transform(S.ETRS89Long.values, S.ETRS89Lat.values)]
SCOT = 'ABER ANGU ARGN ARGS AYRS BORD CAIT CENT DUMF FIFE INVE INVW KINC KIRK LANA LEWH LOTH MORA ORKN PERT ROSS SHET SKYE SUTH WIGT'.split(); WALES = 'BREC CAER CARD CARM CLWY GLAM GWEN MERI MONT PEMB'.split()
S['c'] = np.where(S.BBS_region.str[:4].isin(SCOT), 'S', np.where(S.BBS_region.str[:4].isin(WALES), 'W', 'E'))
per = np.zeros(2100, int) - 1
for p, (a, b) in enumerate(WIN): per[a:b + 1] = p
N = np.zeros((len(S), P), np.float32); np.add.at(N, (idx[walks.square].values, per[walks.year.values]), 1)                                     # years walked in each period
g = json.load(open(f'{SITE}/grid.json')); G = pd.DataFrame(g['rows'], columns=g['cols'])[['h', 'e', 'n']]; X = np.c_[G.e * 10 + 5, G.n * 10 + 5].astype(float) if G.e.max() < 100 else np.c_[G.e / 1000 + 5, G.n / 1000 + 5]
d2 = ((X[:, None, :] - S[['e', 'n']].values[None]) ** 2).sum(2).astype(np.float32)
# a Gaussian of 25 km, made wider where squares are few, until the thinnest period has 40 squares' worth of evidence (60 km at most)
sig = np.full(len(X), SIG, np.float32)
for _ in range(60):
    K = np.exp(-d2 / (2 * sig[:, None] ** 2)); near = K @ (N > 0).astype(np.float32); low = (near.min(1) < NEED) & (sig < 60)
    if not low.any(): break
    sig[low] += 1
K = np.exp(-d2 / (2 * sig[:, None] ** 2)); K[K < .002] = 0
def table(code):
    c = cnt[cnt.species_code == code]; c = c[c.square.isin(idx.index)]; top = np.percentile(c.n, CAP) if len(c) else 0
    Y = np.zeros((len(S), P), np.float32); np.add.at(Y, (idx[c.square].values, per[c.year.values]), np.minimum(c.n.values, top)); return Y, top
def fit(K, Y, N, steps=25):
    """Poisson model near each place: count = square x period. It compares each square with itself, so a change in which squares were walked does not look like a change in birds."""
    s = Y.sum(1) > 0; Kp, Yp, Np = K[:, s], Y[s], N[s]; tot = Yp.sum(1); KY = Kp @ Yp; b = np.ones((len(K), P), np.float32)
    for _ in range(steps):
        A = Kp * tot / np.maximum(b @ Np.T, 1e-6); new = KY / np.maximum(A @ Np, 1e-9); new = np.where(KY.sum(1, keepdims=True) > 0, new, 0)
        b = np.maximum(new / np.maximum(new.mean(1, keepdims=True), 1e-9), 1e-5)
    level = KY.sum(1) / np.maximum((b * (K @ N)).sum(1), 1e-9)          # birds on a walk, averaged over all squares ever walked near here
    return b * level[:, None]
def one(code): Y, top = table(code); return fit(K, Y, N), top
if __name__ == '__main__':
    tr = pd.read_csv(TR); codes = tr[tr.country == 'UK'][['code', 'species']].drop_duplicates(); codes['code'] = codes.code.str.strip(); codes['species'] = codes.species.str.strip('()')
    print(len(S), 'squares; squares per period', (N > 0).sum(0), '; kernel km', np.percentile(sig, [5, 50, 95, 100]))
    with ProcessPoolExecutor(4) as ex: R = list(ex.map(one, codes.code))
    np.savez_compressed(OUT, H=np.array([r[0] for r in R], np.float32), top=[r[1] for r in R], codes=np.array(list(codes.code), 'U'), names=np.array(list(codes.species), 'U'), hect=np.array(list(G.h), 'U'), X=X, sig=sig)
