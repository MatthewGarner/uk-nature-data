"""Place search for the site: postcode sector / district and town -> 10 km square index.
Source: GeoNames GB_full (postcodes) and GB (places), CC-BY 4.0. Usage: geo.py RAWGEO SITEDIR"""
import csv,json,sys,collections
from pyproj import Transformer
R,S=sys.argv[1],sys.argv[2]
T=Transformer.from_crs(4326,27700,always_xy=True)
G=json.load(open(f'{S}/grid.json'))['rows']; idx={(r[1],r[2]):i for i,r in enumerate(G)}
def cell(lat,lon):
    e,n=T.transform(lon,lat); return idx.get((int(e//10000),int(n//10000)))
sec=collections.defaultdict(list)
for r in csv.reader(open(f'{R}/GB_full.txt',encoding='utf-8'),delimiter='\t'):
    pc=r[1].upper().strip()
    if ' ' not in pc: continue
    o,i=pc.split(' ',1); sec[o+' '+i[0]].append((float(r[9]),float(r[10])))
out_sec={};out_dist=collections.defaultdict(list);miss=0
for k,v in sec.items():
    lat=sum(a for a,_ in v)/len(v); lon=sum(b for _,b in v)/len(v); c=cell(lat,lon)
    if c is None: miss+=1; continue
    out_sec[k.replace(' ','')]=c; out_dist[k.split()[0]].append((lat,lon,len(v)))
dist={}
for o,v in out_dist.items():
    w=sum(x[2] for x in v); c=cell(sum(x[0]*x[2] for x in v)/w,sum(x[1]*x[2] for x in v)/w)
    if c is not None: dist[o]=c
towns={}
for r in csv.reader(open(f'{R}/GB.txt',encoding='utf-8'),delimiter='\t',quoting=csv.QUOTE_NONE):
    if r[6]!='P': continue
    pop=int(r[14] or 0); fc=r[7]
    if not (pop>=1000 or fc in('PPLC','PPLA','PPLA2','PPLA3')): continue
    c=cell(float(r[4]),float(r[5]))
    if c is None: continue
    nm=r[1]
    if nm not in towns or pop>towns[nm][1]: towns[nm]=(c,pop)
json.dump({'sec':out_sec,'dist':dist,'town':{k:v[0] for k,v in sorted(towns.items(),key=lambda kv:-kv[1][1])}},open(f'{S}/places.json','w'),separators=(',',':'))
print('sectors',len(out_sec),'not on grid',miss,'districts',len(dist),'towns',len(towns))
for t in ['Maidstone','Canterbury','Inverness','Cardiff','Penzance']: print(t,G[towns[t][0]][0] if t in towns else None)
print('ME14 5',G[out_sec['ME145']][0],'ME14',G[dist['ME14']][0])
