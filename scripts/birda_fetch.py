"""Fetch daily eBird (via GBIF) record counts for UK, by species, region band, year, month.
Output: raw/ebird/counts.csv  columns: taxon,region,year,month,day,n
taxon 'ALL' = every eBird record (effort proxy). Cached per query in raw/ebird/cache/."""
import json,urllib.request,urllib.parse,os,sys,time,csv
from concurrent.futures import ThreadPoolExecutor
OUT=sys.argv[1]; C=f"{OUT}/cache"; os.makedirs(C,exist_ok=True)
DS=os.environ.get("DS","4fa7b334-ce0d-4e88-aaae-2e0c138d049e")   # default eBird; Birda = 6ff8b3b0-ef0f-4f79-a310-5a5615c6aa0b
TAXA={"ALL":None,"redwing":2490781,"fieldfare":2490737,"waxwing":2484605,"brambling":2494441,"blackcap":2492956,"swallow":9515886,"swift":5228676,"cuckoo":5231918,"house_martin":2489214,
 "willow_warbler":2493052,"sand_martin":2489160,"chiffchaff":2493091,"wheatear":5231240}
REG={"S":"49.8,51.5","M":"51.5,53","N":"53,55","SC":"55,61"}   # latitude bands (deg N)
# Spring run: 2000-2025, Jan-Jun. Full-year run (autumn departures, winter visitors): 2013-2025, all months.
YEARS=range(*map(int,os.environ["YEARS"].split("-"))) if "YEARS" in os.environ else range(2000,2026) if len(sys.argv)<3 else range(2013,2026); MONTHS=range(1,7) if len(sys.argv)<3 else range(1,13)
UA={"User-Agent":"nature-data-research/0.1"}
def one(k):
    t,r,y,m=k; f=f"{C}/{t}_{r}_{y}_{m}.json"
    if os.path.exists(f): return
    p=dict(datasetKey=DS,country="GB",year=y,month=m,decimalLatitude=REG[r],limit=0,facet="day",facetLimit=40)
    if TAXA[t]: p["taxonKey"]=TAXA[t]
    u="https://api.gbif.org/v1/occurrence/search?"+urllib.parse.urlencode(p)
    for i in range(6):
        try:
            d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60)); break
        except Exception as e: time.sleep(5*(i+1))
    else: print("FAIL",k,flush=True); return
    json.dump(d,open(f+".tmp","w")); os.replace(f+".tmp",f)
keys=[(t,r,y,m) for t in TAXA for r in REG for y in YEARS for m in MONTHS]
if len(sys.argv)>=3: keys=keys+[(t,r,y,m) for t in TAXA for r in REG for y in range(2000,2026) for m in range(1,7) if t in ('ALL','swallow','swift','cuckoo','house_martin','willow_warbler','sand_martin','chiffchaff','wheatear')]
keys=sorted(set(keys),key=keys.index)
with ThreadPoolExecutor(4) as ex: list(ex.map(one,keys))
rows=[];bad=0
for t,r,y,m in keys:
    f=f"{C}/{t}_{r}_{y}_{m}.json"
    if not os.path.exists(f): bad+=1; continue
    d=json.load(open(f)); tot=d["count"]; s=0
    for fc in d.get("facets",[]):
        for c in fc["counts"]: rows.append((t,r,y,m,int(c["name"]),c["count"])); s+=c["count"]
    if s!=tot: print("CHECK facet sum != count",t,r,y,m,s,tot)
w=csv.writer(open(f"{OUT}/{'counts_full.csv' if len(sys.argv)>=3 else 'counts.csv'}","w")); w.writerow(["taxon","region","year","month","day","n"]); w.writerows(rows)
print("queries",len(keys),"missing",bad,"rows",len(rows))
