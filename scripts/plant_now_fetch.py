"""Daily record counts 2015-2026 for the flower-clock plants from iNaturalist (research grade) + iRecord verified vascular plants (via GBIF).
Output: raw/plantnow/counts.csv taxon,year,month,day,n ; taxon 'ALL' = all vascular-plant records in those two datasets (effort proxy).
Method: METHODS.md section F2."""
import json,urllib.request,urllib.parse,os,sys,time,csv
from concurrent.futures import ThreadPoolExecutor
OUT=sys.argv[1];C=f"{OUT}/cache";os.makedirs(C,exist_ok=True)
DS=["50c9509d-22c7-4a22-a47d-8c48425ef4a7","0a013f89-5381-4578-9d82-5f28fd5f1ef6"]
UA={"User-Agent":"nature-data-research/0.1"}
def api(p):
    u="https://api.gbif.org/v1/"+p
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception: time.sleep(5*(i+1))
FL=json.load(open(sys.argv[2]))
TX={"ALL":7707728}   # Tracheophyta
for f in FL:
    m=api("species/match?"+urllib.parse.urlencode(dict(name=f['t'],kingdom='Plantae')))
    if m and m.get('usageKey'): TX[f['t']]=m.get('acceptedUsageKey',m['usageKey'])
    else: print('nomatch',f['t'])
def one(k):
    t,y,m=k;f=f"{C}/{t.replace(' ','_')}_{y}_{m}.json"
    if os.path.exists(f):return
    q=[("country","GB"),("year",y),("month",m),("limit",0),("facet","day"),("facetLimit",40),("taxonKey",TX[t])]+[("datasetKey",d) for d in DS]
    d=api("occurrence/search?"+urllib.parse.urlencode(q))
    if d is None: print("FAIL",k,flush=True);return
    json.dump(d,open(f+".tmp","w"));os.replace(f+".tmp",f)
keys=[(t,y,m) for t in TX for y in range(2015,2027) for m in range(1,11)]
with ThreadPoolExecutor(4) as ex: list(ex.map(one,keys))
rows=[]
for t,y,m in keys:
    f=f"{C}/{t.replace(' ','_')}_{y}_{m}.json"
    if not os.path.exists(f):continue
    for fc in json.load(open(f)).get("facets",[]):
        for c in fc["counts"]: rows.append((t,y,m,int(c["name"]),c["count"]))
w=csv.writer(open(f"{OUT}/counts.csv","w"));w.writerow(["taxon","year","month","day","n"]);w.writerows(rows)
json.dump(TX,open(f"{OUT}/taxa.json","w"),indent=1);print("rows",len(rows))
