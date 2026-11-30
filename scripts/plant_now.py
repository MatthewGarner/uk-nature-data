"""Was 2026 an early or late year for each flower-clock plant?  Method: METHODS.md section F2.
Input raw/plantnow/counts.csv (plant_now_fetch.py). Output plantnow.json {latin:[centre_typical_doy, centre_2026, diff_days, lo, hi, rank, nYears, n2026]}"""
import pandas as pd,numpy as np,json,sys,datetime as dt
c=pd.read_csv(sys.argv[1]);OUT=sys.argv[2]
c['doy']=[dt.date(2001,m,min(d,28) if m==2 else d).timetuple().tm_yday for m,d in zip(c.month,c.day)]
c=c[c.doy<=304];c['pent']=(c.doy-1)//5+1
P=c.pivot_table(index=['year','pent'],columns='taxon',values='n',aggfunc='sum',fill_value=0)
MINN=40
def centre(x,t):
    r=np.where(t>=200,x/np.maximum(t,1),np.nan);r=pd.Series(r).interpolate(limit_area='inside').fillna(0).rolling(3,center=True,min_periods=1).mean().values
    if x.sum()<MINN or r.sum()<=0: return np.nan
    cs=np.cumsum(r)/r.sum();return float(np.interp(.5,cs,np.arange(len(r))*5+5))   # DOY where half the season's reporting rate has accrued (interpolated)
res={};rng=np.random.default_rng(11)
for sp in [s for s in P.columns if s!='ALL']:
    cen={}
    for y,g in P.groupby(level=0):
        g=g.droplevel(0).reindex(range(1,62),fill_value=0);cen[y]=(centre(g[sp].values,g['ALL'].values),g)
    base=[v[0] for y,v in cen.items() if y<=2025 and not np.isnan(v[0])]
    if 2026 not in cen or np.isnan(cen[2026][0]) or len(base)<8: continue
    g=cen[2026][1];bs=[centre(rng.poisson(g[sp].values),rng.poisson(g['ALL'].values)) for _ in range(300)];bs=np.array(bs)[~np.isnan(bs)]
    typ=float(np.median(base));c26=cen[2026][0];d=c26-typ
    res[sp]=[round(typ),round(c26),round(d),round(float(np.percentile(bs,2.5)-typ)),round(float(np.percentile(bs,97.5)-typ)),
             int(sum(b<c26 for b in base)),len(base),int(g[sp].sum()),round(float(np.percentile(base,10)-typ)),round(float(np.percentile(base,90)-typ))]
json.dump(res,open(OUT,'w'))
for k,v in sorted(res.items(),key=lambda kv:kv[1][2]): print(f"{k:28s} typ {v[0]:4d} 2026 {v[1]:4d} diff {v[2]:+4d} CI [{v[3]:+d},{v[4]:+d}] earlier-than {v[5]}/{v[6]} n26 {v[7]} normal [{v[8]:+d},{v[9]:+d}]")
