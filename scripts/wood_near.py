"""What to plant in the paper wood near a place (METHODS, section WD). Usage: wood_near.py site/grid.json CACHE.json site/3d/near.json
For each 10 km square: how often each subject is recorded within the 3 x 3 squares round it (about 15 km each way), compared with the whole of Britain.
Counts: GBIF density map tiles, records 2010-2026. Each is a share of all records of its group there, so that well-watched places don't win."""
import json, math, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
import mapbox_vector_tile as mvt
from pyproj import Transformer
GRID, CACHE, OUT = sys.argv[1:4]
SP = {'snowdrop': 'Galanthus nivalis', 'celandine': 'Ficaria verna', 'primrose': 'Primula vulgaris', 'anemone': 'Anemone nemorosa', 'cuckooflower': 'Cardamine pratensis', 'bluebell': 'Hyacinthoides non-scripta',
      'chiffchaff': 'Phylloscopus collybita', 'willow-warbler': 'Phylloscopus trochilus', 'blackcap': 'Sylvia atricapilla', 'cuckoo': 'Cuculus canorus', 'brambling': 'Fringilla montifringilla', 'redwing': 'Turdus iliacus',
      'brimstone': 'Gonepteryx rhamni', 'silver-washed': 'Argynnis paphia', 'speckled-wood': 'Pararge aegeria',
      'velvet': 'Flammulina velutipes', 'elfcup': 'Sarcoscypha', 'dryad': 'Cerioporus squamosus', 'beefsteak': 'Fistulina hepatica', 'pennybun': 'Boletus edulis', 'flyagaric': 'Amanita muscaria', 'amethyst': 'Laccaria amethystina'}
GROUPS = {'plants': ['Plantae'], 'birds': ['Aves'], 'butterflies': ['Papilionidae', 'Pieridae', 'Lycaenidae', 'Nymphalidae', 'Riodinidae', 'Hesperiidae'], 'fungi': ['Fungi']}
IN = {k: g for g, ks in {'plants': list(SP)[:6], 'birds': list(SP)[6:12], 'butterflies': list(SP)[12:15], 'fungi': list(SP)[15:]}.items() for k in ks}
Z, N, YEARS = 6, 64, '2010,2026'
G = json.load(open(GRID))['rows']; IDX = {(r[1], r[2]): i for i, r in enumerate(G)}; tf = Transformer.from_crs(4326, 27700, always_xy=True)
def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'nature-data-research/0.1'}), timeout=60).read()
        except Exception as e: err = e; time.sleep(2 * (i + 1))
    raise RuntimeError(u + str(err))
def key(name):
    m = json.loads(get('https://api.gbif.org/v1/species/match?' + urllib.parse.urlencode(dict(name=name, strict='true')))); return m.get('acceptedUsageKey') or m['usageKey'], m.get('species') or m['scientificName']
def tile(a):
    k, x, y = a; b = get(f'https://api.gbif.org/v2/map/occurrence/density/{Z}/{x}/{y}.mvt?srs=EPSG:3857&taxonKey={k}&year={YEARS}&country=GB'); out = {}
    for lay in (mvt.decode(b, default_options={'y_coord_down': True}) if b else {}).values():
        for f in lay['features']:
            px, py = f['geometry']['coordinates']; lon = (x + (px + .5) / lay['extent']) / N * 360 - 180; lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y + (py + .5) / lay['extent']) / N)))); e, n = tf.transform(lon, lat); c = IDX.get((int(e // 10000), int(n // 10000)))
            if c is not None: out[c] = out.get(c, 0) + f['properties']['total']
    return out
if not os.path.exists(CACHE):
    with ThreadPoolExecutor(8) as J:
        names = {**{k: [v] for k, v in SP.items()}, **GROUPS}; keys = {k: [J.submit(key, v) for v in vs] for k, vs in names.items()}; keys = {k: [f.result() for f in fs] for k, fs in keys.items()}; print(keys)
        jobs = {k: [J.submit(tile, (q, x, y)) for q, _ in ks for x in range(30, 33) for y in range(18, 22)] for k, ks in keys.items()}; C = {}
        for k, fs in jobs.items():
            C[k] = {}
            for f in fs:
                for c, n in f.result().items(): C[k][c] = C[k].get(c, 0) + n
    json.dump(dict(keys=keys, n=C), open(CACHE, 'w'))
C = {k: {int(c): n for c, n in v.items()} for k, v in json.load(open(CACHE))['n'].items()}
near = [[j for dx in (-1, 0, 1) for dy in (-1, 0, 1) if (j := IDX.get((r[1] + dx, r[2] + dy))) is not None] for r in G]
# for each square and subject: E = records expected if it were as common here as in Britain as a whole, n = records found
#   E under 5 -> '-' too few records to say, shown as for the whole UK      n = 0 -> '0' not planted
#   otherwise r = (n + 5) / (E + 5), so that small numbers count for less:  under a third '1' (a quarter as many), under two thirds '2' (half), else '3' (as in the UK)
share = {k: sum(C[k].values()) / sum(C[IN[k]].values()) for k in SP}; rows = [''] * len(G)
for i in range(len(G)):
    eff = {g: sum(C[g].get(j, 0) for j in near[i]) for g in GROUPS}
    for k in SP:
        E = eff[IN[k]] * share[k]; n = sum(C[k].get(j, 0) for j in near[i]); r = (n + 5) / (E + 5); rows[i] += '-' if E < 5 else '0' if n == 0 else '1' if r < 1 / 3 else '2' if r < 2 / 3 else '3'
json.dump(dict(keys=list(SP), rows=rows, at=[[r[1], r[2]] for r in G]), open(OUT, 'w'), separators=(',', ':'))
T = json.load(open('site/places.json'))['town']; print({k: (sum(C[k].values()), len(C[k])) for k in C}); print(' ' * 14, *[k[:6] for k in SP])
for t in ('Ashford', 'London', 'Fort William', 'Aviemore', 'Stornoway', 'Lerwick', 'Norwich', 'Penzance', 'Carlisle', 'Aberystwyth'): print(f'{t:14}', '      '.join(rows[T[t]])) if t in T else None
for j, k in enumerate(SP): print(k, {c: sum(r[j] == c for r in rows) for c in '-0123'})
