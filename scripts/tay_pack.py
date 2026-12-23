"""The River Tay beaver map (METHODS K2). Usage: tay_pack.py tay.json site/tay.json
Signs: tay_fetch.py output. Water: Overture Maps base/water, which is OpenStreetMap data (ODbL).
Out, all in tenths of a kilometre from the frame's lower left corner: w lines (rivers), l shapes (lochs, wide rivers, sea),
c = x, y, mask for each place with signs; mask bit 1 = 2012, 2 = 2017-18, 4 = 2020-21."""
import json, sys
import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, shapely
from pyproj import Transformer
from shapely.geometry import box
RELEASE = '2026-12-16.0'; FRAME = (232000, 686000, 352000, 768000)          # British National Grid, metres
tr = Transformer.from_crs(4326, 27700, always_xy=True).transform
back = Transformer.from_crs(27700, 4326, always_xy=True).transform
cs = [back(x, y) for x in FRAME[::2] for y in FRAME[1::2]]; W, S, E, N = min(c[0] for c in cs), min(c[1] for c in cs), max(c[0] for c in cs), max(c[1] for c in cs)
D = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme=base/type=water/', filesystem=fs.S3FileSystem(anonymous=True, region='us-west-2'), format='parquet')
f = (pc.field('bbox', 'xmax') > W) & (pc.field('bbox', 'xmin') < E) & (pc.field('bbox', 'ymax') > S) & (pc.field('bbox', 'ymin') < N) & pc.field('subtype').isin(['river', 'lake', 'water', 'reservoir', 'ocean'])
rows = D.to_table(columns=['geometry', 'subtype', 'names'], filter=f).to_pylist()
F = box(*FRAME); q = lambda cs: [v for x, y in cs for v in (round((x - FRAME[0]) / 100), round((y - FRAME[1]) / 100))]
lines, shapes = [], []
wb = box(W - .05, S - .05, E + .05, N + .05)
for r in rows:
    g = shapely.make_valid(shapely.from_wkb(r['geometry'])).intersection(wb)
    if g.is_empty: continue
    g = shapely.make_valid(shapely.transform(g, tr, interleaved=False)).intersection(F)
    for p in getattr(g, 'geoms', [g]):
        if p.geom_type == 'LineString' and r['subtype'] == 'river': lines.append(p)
        elif p.geom_type == 'Polygon' and p.area > (2e5 if r['subtype'] != 'ocean' else 0): shapes.append(p.simplify(90))
m = shapely.line_merge(shapely.unary_union(lines)); lines = [l.simplify(120) for l in getattr(m, 'geoms', [m]) if l.length > 2500]
pts = {}
for bit, (y, ps) in zip((1, 2, 4), json.load(open(sys.argv[1])).items()):
    for la, lo, _ in ps:
        x, n = tr(round(lo, 2), round(la, 2)); assert FRAME[0] < x < FRAME[2] and FRAME[1] < n < FRAME[3], (y, la, lo)
        k = (round(lo, 2), round(la, 2)); pts[k] = pts.get(k, 0) | bit
c = [v for (lo, la), b in sorted(pts.items()) for v in (*q([tr(lo, la)]), b)]
towns = {'Perth': (311700, 723600), 'Pitlochry': (294000, 758100), 'Dunkeld': (302700, 742600), 'Crieff': (286500, 721600), 'Forfar': (345600, 750500), 'Dundee': (340200, 730300), 'Killin': (257200, 732900), 'Stirling': (279500, 693500)}
waters = {'Loch Tay': (268500, 733500), 'Loch Earn': (263500, 726500), 'River Earn': (297500, 712800), 'River Isla': (331000, 742500), 'River Tay': (314500, 732000), 'River Tummel': (288500, 762500), 'River Forth': (263500, 692000)}
out = dict(size=[(FRAME[2] - FRAME[0]) // 100, (FRAME[3] - FRAME[1]) // 100], w=[q(l.coords) for l in lines], l=[q(p.exterior.coords) for p in shapes], c=c,
           t=[[n, *q([p])] for n, p in towns.items()], r=[[n, *q([p])] for n, p in waters.items()], when=['2012', '2017–18', '2020–21'],
           fam=[['2012', 39], ['2017–18', 114], ['2020–21', 251], ['2024–26', 349]])
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False)
B = c[2::3]; print(len(lines), 'rivers', len(shapes), 'shapes', len(B), 'places; with signs in each survey', [sum(b >> i & 1 for b in B) for i in range(3)], 'first signs', [sum((b & -b) == 1 << i for b in B) for i in range(3)])
