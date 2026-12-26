"""Tree cover of Britain since the ice, from the published REVEALS reconstruction (METHODS section IC).
Usage: python3 make.py REVEALS_DIR OUT.json
REVEALS_DIR holds, from https://doi.org/10.1594/PANGAEA.937075 (CC BY 4.0): the unzipped LANDCLIMII.RV.results.JUN2021.zip,
LandClimII_metadata.xlsx and GC_quality_by_TW.xlsx. Only cells the authors grade 1 (high quality) in a window are used. Prints the checks quoted in METHODS."""
import csv, glob, json, math, sys
import openpyxl
D, OUT = sys.argv[1], sys.argv[2]
ENDS = [-70, 100, 350] + list(range(700, 11701, 500))            # years before 1950; 25 windows
# drawn as trees, in the site's own names. Everything else in the 31 types is "other trees" or open ground
TREES = {'Birch': 'Betula', 'Pine': 'Pinus', 'Hazel': 'Corylus.avellana', 'Willow': 'Salix', 'Elm': 'Ulmus', 'Oak': 'Quercus.deciduous', 'Alder': 'Alnus.glutinosa', 'Lime': 'Tilia', 'Ash': 'Fraxinus', 'Beech': 'Fagus.sylvatica'}
OPEN = ['Calluna.vulgaris', 'Ericaceae', 'Artemisia', 'Amanranthaceae.Chenopodiaceae', 'Cyperaceae', 'Filipendula', 'Poaceae', 'Plantago.lanceolata.type', 'Rumex.acetosa.t', 'Cerealia.t', 'Secale']
FARM = ['Cerealia.t', 'Secale', 'Plantago.lanceolata.type']
# 1-degree cells, by the middle of the cell. Cells mostly on the island of Ireland or straddling the North Channel are left out
def region(lon, lat):
    if lon < -5 and lat < 55: return None
    if (lon, lat) == (-6.5, 55.5): return None
    if 50 <= lat < 55 and lon < 2: return 'south'
    if 55 <= lat < 59 and -7 < lon < -1: return 'north'
    return None
cells = {}
for k in range(1, 26):
    m = {}
    for kind, stem in (('means', 'estimates'), ('standarderrors', 'standarderrors')):
        for r in csv.DictReader(open(glob.glob(f'{D}/**/TW{k}.RV.{stem}.jun21.csv', recursive=True)[0])):
            if '#N/A' in (r['lonDD'], r['latDD']): continue           # empty spreadsheet rows
            lon, lat = float(r['lonDD']), float(r['latDD']); reg = region(lon, lat)
            if reg: m.setdefault((reg, lon, lat), {})[kind] = {a.strip(): float(b) if b not in ('', '#N/A') else 0. for a, b in r.items() if a not in ('LCGRID_ID', 'lonDD', 'latDD')}
    cells[k] = m
w = openpyxl.load_workbook(D + '/GC_quality_by_TW.xlsx', data_only=True)['GC_quality_by_TW']
good = {(k + 1, float(r[1]), float(r[2])) for r in list(w.iter_rows(values_only=True))[1:] if r[1] is not None for k in range(25) if r[3 + k] == 1}
types = list(next(iter(cells[1].values()))['means'])[:31]
assert len(types) == 31 and set(OPEN) | set(TREES.values()) <= set(types)
def window(reg, k, only=None, every=False):
    rows = [(c, v) for c, v in cells[k].items() if c[0] == reg and (every or (k, c[1], c[2]) in good) and sum(v['means'][t] for t in types) > 50 and (only is None or c in only)]
    n = len(rows); mean = lambda t: sum(v['means'][t] for _, v in rows) / n
    return n, {t: mean(t) for t in types}, {t: sum(v['standarderrors'][t] ** 2 for _, v in rows) ** .5 / n for t in types}, {c for c, _ in rows}
out = {'trees': list(TREES), 'ends': ENDS, 'regions': {}}

for reg in ('south', 'north'):
    rows = []; always = set.intersection(*(window(reg, k)[3] for k in range(1, 22)))
    print('\n' + reg, 'cells with data in all of the 21 youngest windows:', len(always)); print('from  to   cells ' + ' '.join(t[:6].rjust(6) for t in TREES) + '  other   OPEN  farm | trees: every cell, same cells only')
    for k in range(25, 0, -1):
        n, v, se, _ = window(reg, k); tr = [v[t] for t in TREES.values()]; op = sum(v[t] for t in OPEN); other = 100 - sum(tr) - op
        rows.append({'cells': n, 'trees': [round(x, 1) for x in tr], 'other': round(max(other, 0), 1), 'open': round(op, 1), 'farm': round(sum(v[t] for t in FARM), 1)})
        w = window(reg, k, always) if k < 22 and always else None
        print(f'{ENDS[k]:5d} {ENDS[k-1]:5d} {n:3d}  ' + ' '.join(f'{x:6.1f}' for x in tr) + f' {other:6.1f} {op:6.1f} {rows[-1]["farm"]:5.1f}' + f' | {100 - sum(window(reg, k, every=True)[1][t] for t in OPEN):5.1f}' + (f' {100 - sum(w[1][t] for t in OPEN):5.1f}' if w else ''))
    out['regions'][reg] = rows
s = openpyxl.load_workbook(D + '/LandClimII_metadata.xlsx', data_only=True)['LANDCLIMII metadata file']; it = s.iter_rows(values_only=True); h = next(it)
sites = {'south': set(), 'north': set()}
for r in it:
    q = dict(zip(h, r)); lon, lat = q['londd'], q['latdd']
    if lon is None: continue
    reg = region(math.floor(lon) + .5, math.floor(lat) + .5)
    if reg: sites[reg].add(q['csvfilename'])
out['sites'] = {k: len(v) for k, v in sites.items()}; print(out['sites'])
json.dump(out, open(OUT, 'w'), separators=(',', ':'))
