"""Which 10 km squares have recent records (METHODS R1). GBIF occurrence pages (300 per call), GB only, coordinate uncertainty <= 5 km
(or not given for eBird/Birda checklists, whose points are site locations), converted to OSGB 10 km squares with pyproj (EPSG:27700).
Winter birds: Dec-Feb, winters 2020/21-2025/26, datasets eBird + Birda + iNaturalist + Observation.org.
Plants: Jan-Dec 2020-2026, datasets iNaturalist research grade + iRecord verified vascular plants.
Usage: recent_squares.py grid.json OUT.json"""
import json,sys,urllib.request,urllib.parse,time,os
from pyproj import Transformer
G=json.load(open(sys.argv[1]));IDX={(r[1],r[2]):i for i,r in enumerate(G['rows'])}
tf=Transformer.from_crs(4326,27700,always_xy=True);UA={"User-Agent":"nature-data-research/0.1"}
BIRD_DS=["4fa7b334-ce0d-4e88-aaae-2e0c138d049e","6ff8b3b0-ef0f-4f79-a310-5a5615c6aa0b","50c9509d-22c7-4a22-a47d-8c48425ef4a7","8a863029-f435-446a-821e-275f4f641165"]
PLANT_DS=["50c9509d-22c7-4a22-a47d-8c48425ef4a7","0a013f89-5381-4578-9d82-5f28fd5f1ef6"]
def api(q):
    u="https://api.gbif.org/v1/occurrence/search?"+urllib.parse.urlencode(q)
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90))
        except Exception as e: time.sleep(5*(i+1))
    raise RuntimeError(u)
def match(name,kingdom):
    m=json.load(urllib.request.urlopen(urllib.request.Request("https://api.gbif.org/v1/species/match?"+urllib.parse.urlencode(dict(name=name,kingdom=kingdom)),headers=UA)))
    return m.get('acceptedUsageKey',m.get('usageKey'))
def squares(key,windows,ds):
    out={};n=0;skip=0
    for w in windows:
        off=0
        while True:
            q=[("country","GB"),("taxonKey",key),("hasCoordinate","true"),("limit",300),("offset",off)]+w+[("datasetKey",d) for d in ds]
            r=api(q)
            for o in r['results']:
                u=o.get('coordinateUncertaintyInMeters')
                if u is not None and u>5000: skip+=1;continue
                e,nn=tf.transform(o['decimalLongitude'],o['decimalLatitude']);c=IDX.get((int(e//10000),int(nn//10000)))
                if c is not None: out[c]=out.get(c,0)+1;n+=1
            off+=300
            if r['endOfRecords'] or off>=99900: break
    return out,n,skip
res=json.load(open(sys.argv[2])) if os.path.exists(sys.argv[2]) else {}
save=lambda:json.dump(res,open(sys.argv[2],'w'))
BIRDS={'Blackcap':'Sylvia atricapilla','Chiffchaff':'Phylloscopus collybita','Firecrest':'Regulus ignicapilla','Stonechat':'Saxicola rubicola'}
WIN=[[("year",f"{y}"),("month","12")] for y in range(2020,2026)]+[[("year","2021,2026"),("month","1,2")]]
for n,l in BIRDS.items():
    if n in res: continue
    k=match(l,'Animalia');sq,c,sk=squares(k,WIN,BIRD_DS);res[n]={'sq':sq,'n':c,'skip':sk};print(n,len(sq),'squares',c,'records',sk,'skipped',flush=True);save()
PL=json.load(open(sys.argv[3])) if len(sys.argv)>3 else []
for l in PL:
    if l in res: continue
    k=match(l,'Plantae');sq,c,sk=squares(k,[[("year","2020,2026")]],PLANT_DS);res[l]={'sq':sq,'n':c,'skip':sk};print(l,len(sq),'squares',c,'records',sk,'skipped',flush=True);save()
json.dump(res,open(sys.argv[2],'w'))
