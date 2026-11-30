"""Comebacks (METHODS K1): 10 km squares with GBIF records of six returning species, by period.
GBIF v2 density map tiles (zoom 6, EPSG:3857, 512 px tiles, ~0.4 km pixels at UK latitudes), country=GB.
Each pixel bin is converted from its centre to OSGB (EPSG:27700) and assigned to the site's 10 km square.
Effort control: the same for every bird (Aves) or mammal (Mammalia) record, so each species can be read as a share of recorded squares.
Usage: comebacks.py site/grid.json OUT.json"""
import json,sys,math,urllib.request,urllib.parse,time
import mapbox_vector_tile as mvt
from pyproj import Transformer
G=json.load(open(sys.argv[1]));IDX={(r[1],r[2]):i for i,r in enumerate(G['rows'])}
tf=Transformer.from_crs(4326,27700,always_xy=True);UA={"User-Agent":"nature-data-research/0.1"}
Z=6;N=2**Z
def tx(lon):return int((lon+180)/360*N)
def ty(lat):r=math.radians(lat);return int((1-math.log(math.tan(r)+1/math.cos(r))/math.pi)/2*N)
TX=range(tx(-8.7),tx(1.9)+1);TY=range(ty(61),ty(49.8)+1)
PER={'1990s':'1990,1999','2000s':'2000,2009','2010s':'2010,2019','2020s':'2020,2026'}
SP={'Red Kite':5229168,'White-tailed Eagle':None,'Crane':None,'White Stork':None,'Beaver':None,'Pine Marten':None,'birds':212,'mammals':359}
LAT={'White-tailed Eagle':'Haliaeetus albicilla','Crane':'Grus grus','White Stork':'Ciconia ciconia','Beaver':'Castor fiber','Pine Marten':'Martes martes'}
def get(u):
    for i in range(6):
        try:return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=120).read()
        except Exception as e:time.sleep(4*(i+1));err=e
    raise RuntimeError(u+str(err))
for n,l in LAT.items():
    m=json.loads(get("https://api.gbif.org/v1/species/match?"+urllib.parse.urlencode(dict(name=l,strict='true'))));SP[n]=m['usageKey'];print(n,m['usageKey'],m['scientificName'],flush=True)
out={'keys':SP,'periods':list(PER)}
for n,k in SP.items():
    out[n]={}
    for p,yr in PER.items():
        sq={}
        for x in TX:
            for y in TY:
                b=get(f"https://api.gbif.org/v2/map/occurrence/density/{Z}/{x}/{y}.mvt?srs=EPSG:3857&taxonKey={k}&year={yr}&country=GB")
                if not b:continue
                d=mvt.decode(b,default_options={'y_coord_down':True})
                for lay in d.values():
                    ext=lay['extent']
                    for f in lay['features']:
                        px,py=f['geometry']['coordinates'];lon=(x+(px+.5)/ext)/N*360-180;yy=(y+(py+.5)/ext)/N
                        lat=math.degrees(math.atan(math.sinh(math.pi*(1-2*yy))));e,nn=tf.transform(lon,lat);c=IDX.get((int(e//10000),int(nn//10000)))
                        if c is not None:sq[c]=sq.get(c,0)+f['properties']['total']
        out[n][p]=sq;print(n,p,len(sq),'squares',sum(sq.values()),'records',flush=True)
        json.dump(out,open(sys.argv[2],'w'))
