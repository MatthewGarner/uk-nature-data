"""Weekly UK records behind the paper wood that the site did not hold yet (METHODS, section WD). Usage: wood_fetch.py OUT.json
Leaves: iNaturalist observations of eight woodland trees, counted by week for each 'Leaves' note that people have added
(37 breaking buds, 38 green, 39 coloured, 40 none). Butterflies: GBIF records by day of the year, 2000-2026."""
import json, sys, time, urllib.request, urllib.parse
def get(url, q):
    for k in range(5):
        try: r = json.load(urllib.request.urlopen(url + '?' + urllib.parse.urlencode(q, doseq=True), timeout=90)); time.sleep(.8); return r
        except Exception as e: err = e; time.sleep(3 * (k + 1))
    raise err
I = 'https://api.inaturalist.org/v1/'; G = 'https://api.gbif.org/v1/'; UK = 6857; INAT = '50c9509d-22c7-4a22-a47d-8c48425ef4a7'
TREES = ['Quercus robur', 'Quercus petraea', 'Fagus sylvatica', 'Betula pendula', 'Betula pubescens', 'Corylus avellana', 'Acer campestre', 'Carpinus betulus']
FLIES = {'Brimstone': 'Gonepteryx rhamni', 'Orange-tip': 'Anthocharis cardamines', 'Speckled Wood': 'Pararge aegeria', 'Silver-washed Fritillary': 'Argynnis paphia', 'Purple Emperor': 'Apatura iris'}
def days(q):
    d = get(G + 'occurrence/search', dict(q, country='GB', year='2000,2026', limit=0, facet='startDayOfYear', facetLimit=400)); return {int(c['name']): c['count'] for c in d['facets'][0]['counts']}
if __name__ == '__main__':
    out = {'leaf': {}, 'fly': {}}
    for t in TREES:
        r = [x for x in get(I + 'taxa', dict(q=t, rank='species', per_page=5))['results'] if x['name'] == t][0]; out['leaf'][t] = {'id': r['id']}
        for v in (37, 38, 39, 40):
            out['leaf'][t][v] = get(I + 'observations/histogram', dict(place_id=UK, taxon_id=r['id'], term_id=36, term_value_id=v, interval='week_of_year', date_field='observed'))['results']['week_of_year']
        print(t, r['id'], [sum(out['leaf'][t][v].values()) for v in (37, 38, 39, 40)])
    for n, s in FLIES.items():
        m = get(G + 'species/match', dict(name=s, kingdom='Animalia', strict='true')); k = m.get('acceptedUsageKey') or m['usageKey']
        out['fly'][n] = {'latin': s, 'key': k, 'all': days(dict(taxonKey=k)), 'inat': days(dict(taxonKey=k, datasetKey=INAT))}; print(n, k, m.get('species'), sum(out['fly'][n]['all'].values()), sum(out['fly'][n]['inat'].values()))
    out['life'] = days(dict(datasetKey=INAT))
    fam = [get(G + 'species/match', dict(name=f, rank='FAMILY', kingdom='Animalia', strict='true'))['usageKey'] for f in ('Papilionidae', 'Pieridae', 'Lycaenidae', 'Nymphalidae', 'Riodinidae', 'Hesperiidae')]
    out['flies'] = days(dict(taxonKey=fam)); json.dump(out, open(sys.argv[1], 'w')); print(sum(out['life'].values()), sum(out['flies'].values()))
