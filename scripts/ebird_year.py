"""Bird year: effort-corrected weekly reporting rate (all GB) for the typical year 2014-2025,
departure dates, and a Waxwing irruption index. Usage: ebird_year.py counts_full.csv OUTDIR SITE"""
import pandas as pd, numpy as np, sys, json, datetime as dt
from scipy import stats
src,OUT,SITE=sys.argv[1:4]
c=pd.read_csv(src); c=c[c.year>=2013]
c['doy']=[dt.date(2001,m,min(d,28) if m==2 else d).timetuple().tm_yday for m,d in zip(c.month,c.day)]
c['wk']=np.minimum((c.doy-1)//7+1,52)
g=c.pivot_table(index=['year','wk'],columns='taxon',values='n',aggfunc='sum',fill_value=0)   # all four bands summed = GB
spp=[t for t in g.columns if t!='ALL']
rate=g[spp].div(g['ALL'],axis=0)
# 1) typical year: median over 2014-2025 of each week's rate, circularly smoothed (3 weeks), scaled to species max
ty=rate.loc[2014:2025].groupby(level='wk').median()
ty=pd.concat([ty.iloc[-1:],ty,ty.iloc[:1]]).rolling(3,center=True).mean().iloc[1:-1]
ty=ty/ty.max()
# check: year-to-year stability of the seasonal shape (median Spearman between each year's curve and the typical curve)
stab={s:float(np.median([stats.spearmanr(rate.loc[y][s].reindex(range(1,53)).fillna(0),ty[s])[0] for y in range(2014,2026)])) for s in spp}
# 2) departure: last week the smoothed rate is >= 50% of that year's summer level (settled window mean), per year
SUMMER={'swift':(23,28),'cuckoo':(19,24),'swallow':(23,32),'house_martin':(23,32),'sand_martin':(20,30),'willow_warbler':(19,26),'wheatear':(19,30)}
dep=[]
for s,(a,b) in SUMMER.items():
    for y in range(2014,2026):
        r=rate.loc[y][s].reindex(range(1,53)).fillna(0).rolling(3,center=True,min_periods=1).mean().values
        lvl=r[a-1:b].mean(); after=np.where(r[b:]>=.5*lvl)[0]
        if lvl>0 and len(after): k=b+after[-1]; dep.append(dict(sp=s,year=y,dep_week=k+1))
D=pd.DataFrame(dep); D.to_csv(f"{OUT}/ebird_departure.csv",index=False)
Dm=D.groupby('sp').dep_week.agg(['median','min','max'])
# 3) Waxwing irruption index: Nov-Mar reporting rate per winter, relative to the median winter
w=g.reset_index(); w['winter']=np.where(w.wk>=44,w.year,w.year-1); w=w[(w.wk>=44)|(w.wk<=13)]
wi=w.groupby('winter')[['waxwing','redwing','fieldfare','brambling','ALL']].sum(); wi=wi[(wi.index>=2013)&(wi.index<=2024)]
irr=(wi[['waxwing','redwing','fieldfare','brambling']].div(wi.ALL,axis=0)); irr=irr/irr.median()
irr.round(2).to_csv(f"{OUT}/ebird_winter_index.csv")
pd.set_option('display.width',200); print(Dm); print(irr.round(2)); print({k:round(v,2) for k,v in stab.items()})
json.dump(dict(spp=spp,typ={s:[round(float(v),3) for v in ty[s].values] for s in spp},stab=stab,dep=Dm['median'].to_dict(),
               irr={s:{int(k):round(float(v),2) for k,v in irr[s].items()} for s in irr.columns}),open(f"{SITE}/birdyear.json","w"))
