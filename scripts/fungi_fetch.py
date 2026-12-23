"""UK records of fungi by day of the year, for the season wheel (METHODS FU). Usage: fungi_fetch.py OUT.json
Two pools, 2000-2026: 'all' = every field record or specimen in GBIF; 'inat' = iNaturalist research grade only.
Effort for 'all' = the same pool's records of non-lichen fungi; effort for 'inat' = iNaturalist records of all wildlife."""
import json, sys, time, urllib.request, urllib.parse
from concurrent.futures import ThreadPoolExecutor
G='https://api.gbif.org/v1/'; INAT='50c9509d-22c7-4a22-a47d-8c48425ef4a7'
BOR=['HUMAN_OBSERVATION','OBSERVATION','PRESERVED_SPECIMEN','OCCURRENCE']      # leaves out soil and water DNA samples
SP={"Scarlet Elfcup":["Sarcoscypha austriaca","Sarcoscypha coccinea"],"Jelly Ear":["Auricularia auricula-judae"],"Velvet Shank":["Flammulina velutipes"],
"Yellow Brain":["Tremella mesenterica"],"St George's Mushroom":["Calocybe gambosa"],"Morel":["Morchella esculenta"],"Dryad's Saddle":["Cerioporus squamosus"],
"Chicken of the Woods":["Laetiporus sulphureus"],"Fairy Ring Champignon":["Marasmius oreades"],"Chanterelle":["Cantharellus cibarius"],"Penny Bun":["Boletus edulis"],
"Fly Agaric":["Amanita muscaria"],"Death Cap":["Amanita phalloides"],"Giant Puffball":["Calvatia gigantea"],"Stinkhorn":["Phallus impudicus"],"Parasol":["Macrolepiota procera"],
"Shaggy Inkcap":["Coprinus comatus"],"Field Mushroom":["Agaricus campestris"],"Amethyst Deceiver":["Laccaria amethystina"],"Scarlet Waxcap":["Hygrocybe coccinea"],
"Parrot Waxcap":["Gliophorus psittacinus"],"Blackening Waxcap":["Hygrocybe conica"],"Honey Fungus":["Armillaria mellea"],"Sulphur Tuft":["Hypholoma fasciculare"],
"Wood Blewit":["Lepista nuda"],"Porcelain Fungus":["Mucidula mucida"],"Candlesnuff Fungus":["Xylaria hypoxylon"],"Beefsteak Fungus":["Fistulina hepatica"],
"Wood Hedgehog":["Hydnum repandum"],"Oyster Mushroom":["Pleurotus ostreatus"],"Common Puffball":["Lycoperdon perlatum"],"The Blusher":["Amanita rubescens"],"Collared Earthstar":["Geastrum triplex"],"Orange Peel Fungus":["Aleuria aurantia"]}
LICHEN=['Lecanoromycetes','Arthoniomycetes','Lichinomycetes']
def get(path,q):
    url=G+path+'?'+urllib.parse.urlencode(q,doseq=True)
    for k in range(5):
        try: return json.load(urllib.request.urlopen(url,timeout=90))
        except Exception as e: err=e; time.sleep(2*(k+1))
    raise err
def key(n,**k):
    r=get('species/match',dict(name=n,kingdom='Fungi',strict='true',**k)); assert r['matchType'] in('EXACT','FUZZY'),(n,r); return r.get('acceptedUsageKey') or r['usageKey'],r
def days(q):                                              # records by day of the year, all years together
    d=get('occurrence/search',dict(q,country='GB',year='2000,2026',limit=0,facet='startDayOfYear',facetLimit=400))
    return {int(c['name']):c['count'] for c in d['facets'][0]['counts']}
if __name__=='__main__':
    out={'sp':{},'keys':{}}
    base={'all':dict(basisOfRecord=BOR),'inat':dict(datasetKey=INAT)}
    jobs={}
    with ThreadPoolExecutor(6) as J:
        for n,sci in SP.items():
            ks=[]
            for s in sci:
                k,r=key(s); ks.append(k); out['keys'].setdefault(n,[]).append([s,k,r.get('species'),r['status']])
            jobs[n]={p:J.submit(days,dict(b,taxonKey=ks)) for p,b in base.items()}
        lk=[key(c,rank='CLASS')[0] for c in LICHEN]
        eff={'fungi':J.submit(days,dict(base['all'],taxonKey=5)),'lichen':J.submit(days,dict(base['all'],taxonKey=lk)),'inat':J.submit(days,dict(base['inat']))}
        for n in jobs: out['sp'][n]={p:f.result() for p,f in jobs[n].items()}
        for n in eff: out[n]=eff[n].result()
    json.dump(out,open(sys.argv[1],'w'))
    for n,k in out['keys'].items(): print(n,k,sum(out['sp'][n]['all'].values()),sum(out['sp'][n]['inat'].values()))
    print({k:sum(out[k].values()) for k in eff})
