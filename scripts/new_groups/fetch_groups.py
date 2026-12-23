"""Species x 10 km square x year presence from GBIF density map tiles (zoom 6, unbinned, country=GB).
Without a year filter each pixel carries a count for every year, so one set of tiles gives a species' whole history.
Usage: fetch_groups.py GRID.json OUTDIR GROUP   (GROUP = butterflies|dragonflies|lichens|moths)"""
import json,sys,math,os,time,urllib.request as u,urllib.parse as p
from concurrent.futures import ThreadPoolExecutor as T
import mapbox_vector_tile as mvt
from pyproj import Transformer
G=json.load(open(sys.argv[1]));IDX={(r[1],r[2]):i for i,r in enumerate(G['rows'])}
out=sys.argv[2];grp=sys.argv[3];os.makedirs(out,exist_ok=True)
tf=Transformer.from_crs(4326,27700,always_xy=True)
Z=6;N=64
MOTHS="Macro-moth distribution records for the UK"
def get(url,raw=False):
    for i in range(6):
        try:
            b=u.urlopen(u.Request(url,headers={"User-Agent":"nature-data-research/0.1"}),timeout=60).read();return b if raw else json.loads(b)
        except Exception as e:err=e;time.sleep(2*(i+1))
    raise RuntimeError(url+" "+str(err))
def api(path,**k):return get("https://api.gbif.org/v1/"+path+"?"+p.urlencode(k,doseq=True))
def key(n,r):return api("species/match",name=n,rank=r)["usageKey"]
# (taxon keys, extra filters, max species, min records)
if grp=="butterflies":q=dict(taxonKey=[key(f,"FAMILY") for f in("Nymphalidae","Pieridae","Lycaenidae","Hesperiidae","Papilionidae","Riodinidae")]);cap,mn=80,1000
elif grp=="dragonflies":q=dict(taxonKey=key("Odonata","ORDER"));cap,mn=70,300
elif grp=="lichens":q=dict(taxonKey=key("Lecanoromycetes","CLASS"));cap,mn=350,500
else:q=dict(datasetKey=api("dataset/search",q=MOTHS,limit=1)["results"][0]["key"]);cap,mn=400,1000
f=api("occurrence/search",country="GB",limit=0,facet="speciesKey",facetLimit=cap,**q)["facets"][0]["counts"]
f=[(int(c["name"]),c["count"]) for c in f if c["count"]>=mn]
def nm(kc):
    s=api(f"species/{kc[0]}");v=[x["vernacularName"] for x in api(f"species/{kc[0]}/vernacularNames",limit=100)["results"] if x.get("language")=="eng"]
    return dict(key=kc[0],latin=s.get("canonicalName"),english=v[:8],records=kc[1])
def px(x,y,ext,X=[{}]):
    k=(x,y);d=X[0]
    if k not in d:
        lon=x/N*360-180;lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*y/N))));e,n=tf.transform(lon,lat);d[k]=IDX.get((int(e//10000),int(n//10000)))
    return d[k]
def tile(a):
    k,x,y=a
    b=get(f"https://api.gbif.org/v2/map/occurrence/density/{Z}/{x}/{y}.mvt?srs=EPSG:3857&taxonKey={k}&country=GB",True);r=[]
    if b:
        for l in mvt.decode(b,default_options={'y_coord_down':True}).values():
            for ft in l['features']:
                cx,cy=ft['geometry']['coordinates']
                if 0<=cx<l['extent'] and 0<=cy<l['extent']:r.append((x+(cx+.5)/l['extent'],y+(cy+.5)/l['extent'],ft['properties']))
    return k,r
def tx(o):return int((o+180)/360*N)
def ty(a):r=math.radians(a);return int((1-math.asinh(math.tan(r))/math.pi)/2*N)
TT=[(x,y) for x in range(tx(-8.7),tx(1.9)+1) for y in range(ty(61),ty(49.8)+1)]
with T(8) as ex:
    sp=list(ex.map(nm,f));print(grp,len(sp),"species",len(TT),"tiles each",flush=True)
    data={};t0=time.time();miss=0
    for k,r in ex.map(tile,[(s["key"],x,y) for s in sp for x,y in TT]):
        d=data.setdefault(k,{})
        for x,y,pr in r:
            c=px(x,y,512)
            if c is None:miss+=1;continue
            for yr,n in pr.items():
                if yr!="total":z=d.setdefault(yr,{});z[c]=z.get(c,0)+n
json.dump(dict(group=grp,species=sp,data=data),open(f"{out}/{grp}.json","w"),separators=(',',':'))
print(grp,"done",round(time.time()-t0),"s; pixels off the site grid",miss)
