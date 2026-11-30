"""Effort-corrected spring arrival dates from eBird (via GBIF) daily record counts.
Usage: ebird_arrival.py counts.csv OUTDIR      Method: METHODS.md section E.
Arrival (per species, region, year) = the day the effort-corrected reporting rate first reaches
THR of its 'settled' level (mean over a species-specific window after arrival is complete)."""
import pandas as pd, numpy as np, sys, datetime as dt
from scipy import stats
src,OUT=sys.argv[1],sys.argv[2]
# Settled windows (pentad numbers, 1 = 1-5 Jan; 25 = 1-5 May; 30 = 26-30 May; 33 = 10-14 Jun), fixed a priori from
# standard UK arrival phenology so that the window starts after the bulk of arrival in every region.
SETTLED={'chiffchaff':(25,30),'wheatear':(25,30),'sand_martin':(25,30),'swallow':(26,31),'willow_warbler':(26,31),
         'cuckoo':(26,31),'house_martin':(27,32),'swift':(28,33)}
BASE=(1,6)            # Jan pentads: winter baseline (non-zero for wintering chiffchaffs)
DEF=dict(thr=0.5,min_eff=100,shift=0,years=(2014,2025),min_sp=30)
VARIANTS={'main':{},'thr25':dict(thr=0.25),'thr75':dict(thr=0.75),'eff300':dict(min_eff=300),
          'win-2':dict(shift=-2),'win+2':dict(shift=2),'from2010':dict(years=(2010,2025))}
c=pd.read_csv(src)
c['doy']=[dt.date(2001,m,min(d,28) if m==2 else d).timetuple().tm_yday for m,d in zip(c.month,c.day)]
c['pent']=(c.doy-1)//5+1
pt=c.pivot_table(index=['region','year','pent'],columns='taxon',values='n',aggfunc='sum',fill_value=0)
nat=pt.groupby(level=['year','pent']).sum(); nat.index=pd.MultiIndex.from_tuples([('GB',y,p) for y,p in nat.index],names=pt.index.names)
pt=pd.concat([pt,nat]).sort_index(); spp=[t for t in pt.columns if t!='ALL' and t in SETTLED]
mid=lambda p:(p-1)*5+3      # DOY of pentad mid-point
def arrival(s,t,sp,o):
    w0,w1=SETTLED[sp][0]+o['shift'],SETTLED[sp][1]+o['shift']; n=w1
    s,t=s[:n],t[:n]
    if (t[BASE[0]-1:w1]<o['min_eff']).sum()>2 or s[:w1].sum()<o['min_sp']: return np.nan
    r=pd.Series(np.where(t>=o['min_eff'],s/np.maximum(t,1),np.nan)).interpolate(limit=2,limit_area='inside')
    r=r.rolling(3,center=True,min_periods=2).mean().values
    r=r-np.nanmedian(r[BASE[0]-1:BASE[1]])
    lvl=np.nanmean(r[w0-1:w1])
    if not lvl>0: return np.nan
    hit=np.where(r[:w1]>=o['thr']*lvl)[0]
    if not len(hit) or hit[0]==0: return np.nan
    k=hit[0]; a,b=r[k-1],r[k]; f=(o['thr']*lvl-a)/(b-a) if b!=a else 0
    return mid(k)+5*f
def run(o,boot=0,seed=7):
    rng=np.random.default_rng(seed); rows=[]
    for (reg,yr),g in pt.groupby(level=['region','year']):
        if not o['years'][0]<=yr<=o['years'][1]: continue
        g=g.droplevel([0,1]).reindex(range(1,40),fill_value=0); t=g['ALL'].values
        for sp in spp:
            x=g[sp].values; a=arrival(x,t,sp,o); r=dict(region=reg,year=yr,sp=sp,n_sp=int(x[:36].sum()),n_all=int(t[:36].sum()),arr=a)
            if boot and not np.isnan(a):   # parametric (Poisson) bootstrap of the counts
                bs=[arrival(rng.poisson(x),rng.poisson(t),sp,o) for _ in range(boot)]; bs=np.array(bs)[~np.isnan(bs)]
                r.update(lo=np.percentile(bs,2.5),hi=np.percentile(bs,97.5))
            rows.append(r)
    return pd.DataFrame(rows)
def trends(A):
    T=[]
    for (reg,sp),g in A.dropna(subset=['arr']).groupby(['region','sp']):
        if len(g)<8: continue
        sl,_,lo,hi=stats.theilslopes(g.arr,g.year); tau,p=stats.kendalltau(g.year,g.arr)
        T.append(dict(region=reg,sp=sp,n_years=len(g),median_doy=g.arr.median(),slope_d_per_decade=sl*10,lo=lo*10,hi=hi*10,tau=tau,p=p))
    return pd.DataFrame(T)
o={**DEF}; A=run(o,boot=200); A.to_csv(f"{OUT}/ebird_arrival_by_year.csv",index=False)
allT=[]
for k,v in VARIANTS.items():
    oo={**DEF,**v}; T=trends(A if k=='main' else run(oo)); T['variant']=k; allT.append(T)
T=pd.concat(allT); T.round(3).to_csv(f"{OUT}/ebird_arrival_trends_variants.csv",index=False)
M=T[T.variant=='main'].set_index(['region','sp'])
V=T[T.variant!='main'].pivot_table(index=['region','sp'],columns='variant',values='slope_d_per_decade')
M['sign_agree']=(np.sign(V).eq(np.sign(M.slope_d_per_decade),axis=0)).mean(axis=1)
M['trend_robust']=((M.lo>0)|(M.hi<0))&(M.sign_agree>=5/6)
M.round(2).to_csv(f"{OUT}/ebird_arrival_trends.csv")
# Regional lag (latitude wave) per species: median over years of region arrival minus S arrival
W=A.pivot_table(index=['sp','year'],columns='region',values='arr')
lag=W[['M','N','SC']].sub(W['S'],axis=0).groupby('sp').agg(['median','count']).round(1); lag.to_csv(f"{OUT}/ebird_lag_vs_south.csv")
pd.set_option('display.width',240); print(M.round(1).to_string()); print(lag.to_string())
