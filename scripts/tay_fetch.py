"""Places with beaver signs in the three NatureScot surveys of the Tay catchment (METHODS K2). Usage: tay_fetch.py OUT.json
Read from GBIF's point tiles at zoom 11, one dataset at a time: each point is a spot about 20 m across, with its number of records."""
import json, math, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
import mapbox_vector_tile as mvt
DS = {'2012': '04e0550a-e142-4658-9575-3e46fb6675b7', '2017-18': '4f03bd51-a00c-4060-9eb6-b8db70c8a07b', '2020-21': '8afcdd21-d810-4f0b-861f-b4fbbbe9c27b'}
Z = 11; BOX = (55.9, -5.1, 57.2, -2.5)
def xy(la, lo): return int((lo + 180) / 360 * 2**Z), int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * 2**Z)
def get(u):
    for i in range(7):
        try: return urllib.request.urlopen(u, timeout=40).read()
        except Exception as e: err = e; time.sleep(1.5 * (i + 1))
    raise err
def tile(a):
    k, X, Y = a; b = get(f'https://api.gbif.org/v2/map/occurrence/density/{Z}/{X}/{Y}.mvt?srs=EPSG:3857&datasetKey={k}'); o = []
    for l in (mvt.decode(b, default_options={'y_coord_down': True}) if b else {}).values():
        for f in l['features']:
            x, y = f['geometry']['coordinates']; e = l['extent']
            if 0 <= x < e and 0 <= y < e:
                o.append([round(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (Y + (y + .5) / e) / 2**Z)))), 5), round((X + (x + .5) / e) / 2**Z * 360 - 180, 5), f['properties']['total']])
    return o
x0, y0 = xy(BOX[2], BOX[1]); x1, y1 = xy(BOX[0], BOX[3]); out = {}
with ThreadPoolExecutor(8) as ex:
    for n, k in DS.items():
        out[n] = [p for r in ex.map(tile, [(k, X, Y) for X in range(x0, x1 + 1) for Y in range(y0, y1 + 1)]) for p in r]
        c = json.loads(get(f'https://api.gbif.org/v1/occurrence/search?datasetKey={k}&limit=0&facet=occurrenceStatus&facet=year&facet=coordinateUncertaintyInMeters&facet=basisOfRecord&facetLimit=6'))
        print(n, 'places', len(out[n]), 'records', sum(p[2] for p in out[n]), 'of', c['count'], [(f['field'], [(q['name'], q['count']) for q in f['counts']]) for f in c['facets']], flush=True)
json.dump(out, open(sys.argv[1], 'w'))
