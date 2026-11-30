"""Build v3 site data from the checked outputs. Usage: make_v3.py WORK RAW SITE"""
import pandas as pd, numpy as np, json, sys
W,R,S=sys.argv[1:4]; V=f"{W}/v3"
g=pd.read_parquet(f"{W}/grid.parquet").set_index('hectad')
pres=pd.read_parquet(f"{V}/bird_pres_7010.parquet").join(g,on='grid')
sens=pd.read_csv(f"{V}/centroid_sensitivity.csv").set_index('sp')
# 1) range centres from BTO's change table + robustness flag (M2, M3)
cent=[]
for s in sens.index:
    x=pres[pres.english_name==s]; a=x[x.b70==1]; b=x[x.b10==1]
    cen=lambda d:[round(d.e.mean()/1e4,2),round(d.n.mean()/1e4,2)] if len(d)>=20 else None
    cent.append(dict(s=s,n70=len(a),n10=len(b),c70=cen(a),c10=cen(b),robust=bool(sens.loc[s,'robust']),
        lo=None if np.isnan(sens.loc[s,'ci_lo']) else float(sens.loc[s,'ci_lo']),hi=None if np.isnan(sens.loc[s,'ci_hi']) else float(sens.loc[s,'ci_hi'])))
json.dump(cent,open(f"{S}/cent.json","w"))
# 2) bird masks: bits 1 (1968-72) and 2 (2008-11) from BTO's change table; other bits kept
bj=json.load(open(f"{S}/../site2/birds.json")); gi={h:i for i,h in enumerate(json.load(open(f"{S}/grid.json"))['rows'] and [r[0] for r in json.load(open(f"{S}/grid.json"))['rows']])}
pp=pres.set_index(['english_name','grid'])
for o in bj:
    if o['s'] not in pp.index.get_level_values(0): continue
    q=pp.loc[o['s']]; m={o['c'][i]:o['c'][i+1] for i in range(0,len(o['c']),2)}
    for i in list(m): m[i]&=~3
    for h,r in q.iterrows():
        if h in gi: m[gi[h]]=m.get(gi[h],0)|(1 if r.b70 else 0)|(2 if r.b10 else 0)
    m={k:v for k,v in m.items() if v}; o['c']=[z for k in sorted(m) for z in (k,m[k])]
    o['a']=int((q.b70==1).sum()); o['b']=int((q.b10==1).sum())
json.dump(bj,open(f"{S}/birds.json","w"),separators=(',',':'))
# 3) plant effort-corrected long-term trends (M7)
t=pd.read_csv(f"{W}/plant_trends.csv"); t=t[(t.country=='Britain')&(t.term=='long')]
json.dump({r.taxonName:[round(r.i0,3),round(r.i1,3),round(r.lo1,3),round(r.hi1,3),int(r.y0),int(r.y1)] for r in t.itertuples()},open(f"{S}/ptrend.json","w"))
# 4) arrivals (E) + CET
A=pd.read_csv(f"{V}/ebird_arrival_by_year.csv")
rows=[l.split() for l in open(f"{R}/clim/cet.txt") if l.split() and l.split()[0].isdigit() and len(l.split())==14]
cet={int(r[0]):round((float(r[3])+float(r[4]))/2,2) for r in rows if 2014<=int(r[0])<=2025}
arr={}
for (sp,reg),x in A.groupby(['sp','region']):
    arr.setdefault(sp,{})[reg]={int(r.year):[round(r.arr,1),round(r.lo,1),round(r.hi,1)] for r in x.itertuples()}
T=pd.read_csv(f"{V}/ebird_vs_cet.csv").set_index('sp')
json.dump(dict(arr=arr,cet=cet,cetfit={s:[float(T.loc[s,'spearman']),float(T.loc[s,'days_per_degC']),float(T.loc[s,'lo']),float(T.loc[s,'hi'])] for s in T.index}),open(f"{S}/arrive.json","w"))
print('ok',len(cent),len(bj),len(arr))
# 5) latitude band of each grid cell (centre), same bands as ebird_fetch.py
from pyproj import Transformer
tf=Transformer.from_crs(27700,4326,always_xy=True); rows=json.load(open(f"{S}/grid.json"))['rows']
lon,lat=tf.transform([(r[1]+.5)*1e4 for r in rows],[(r[2]+.5)*1e4 for r in rows])
band=['S' if la<51.5 else 'M' if la<53 else 'N' if la<55 else 'SC' for la in lat]
d=json.load(open(f"{S}/arrive.json")); d['band']=''.join({'S':'0','M':'1','N':'2','SC':'3'}[b] for b in band)
json.dump(d,open(f"{S}/arrive.json","w")); print('bands',{b:band.count(b) for b in set(band)})
