"""Do the local hills add up to the BTO's own trends? (METHODS PL, checks)   python3 -I scripts/land_check.py land.npz SITE BBS_TRENDS.csv"""
import sys, json, numpy as np, pandas as pd
D = np.load(sys.argv[1]); H = D['H']; ct = json.load(open(sys.argv[2] + '/dens.json'))['ctry']; c = np.array([ct.get(str(i), '') for i in range(len(D['hect']))])          # squares are numbered as in grid.json
tr = pd.read_csv(sys.argv[3]); tr['code'] = tr.code.astype(str).str.strip(); tr = tr[tr.period == '1995 to 2024']; tr['change'] = pd.to_numeric(tr.change, errors='coerce')
rows = []
for k, code in enumerate(D['codes']):
    for name, l in [('England', 'E'), ('Scotland', 'S'), ('Wales', 'W')]:
        t = tr[(tr.code == code) & (tr.country == name)].change
        if len(t) and np.isfinite(t.iloc[0]): m = c == l; h = H[k][m].sum(0); h[0] > 0 < h[5] and rows.append((D['names'][k], name, h[5] / h[0], (1 + t.iloc[0] / 100) ** (25.5 / 29)))      # middle of the first period to the middle of the last
r = pd.DataFrame(rows, columns=['bird', 'country', 'ours', 'bto']); r['off'] = np.log(r.ours / r.bto)
for n, x in r.groupby('country'): print(n, len(x), 'r of logs %.3f' % np.corrcoef(np.log(x.ours), np.log(x.bto))[0, 1], 'median miss %.0f%%' % (100 * (np.exp(x.off.abs().median()) - 1)), 'same direction (BTO change over 10%%) %.0f%%' % (100 * np.mean((np.sign(np.log(x.ours)) == np.sign(np.log(x.bto)))[abs(np.log(x.bto)) > .1])))
print(r.reindex(r.off.abs().sort_values(ascending=False).index).head(20).round(2).to_string())
