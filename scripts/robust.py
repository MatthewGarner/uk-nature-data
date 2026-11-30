"""Robustness checks + re-derivation of the atlas / BBS figures. Usage: robust.py WORK RAW
Every check prints PASS/FAIL or a sensitivity table. Outputs go to WORK/v3/."""
import pandas as pd, numpy as np, json, sys
from pyproj import Transformer
W,R=sys.argv[1],sys.argv[2]; V=f"{W}/v3"; rng=np.random.default_rng(42)
g=pd.read_parquet(f"{W}/grid.parquet").set_index('hectad')
res={}
def ok(name,cond,detail=''):
    print(('PASS ' if cond else 'FAIL ')+name,detail); res[name]=bool(cond)
# --- M1 grid: our letter->easting/northing vs BTO's own corner coordinates
lk=pd.read_csv(f"{R}/bird/grid_square_coordinates_lookup.csv"); lk=lk[lk.resolution==10]
tf=Transformer.from_crs(4326,27700,always_xy=True)
lk['E'],lk['N']=tf.transform(lk.long.values,lk.lat.values)
sw=lk.groupby('grid').agg(E=('E','min'),N=('N','min')).join(g,how='inner')
err=np.hypot(sw.E-sw.e,sw.N-sw.n)
ok("M1 grid corners within 500 m of BTO lookup",(err<500).mean()>0.999,f"n={len(sw)} median err={err.median():.0f} m max={err.max():.0f} m")
# country lookup: Forestry Commission 10 km grid attribute table (OGL)
fc=pd.DataFrame(json.load(open(f"{R}/fc/chalara.json")))[['OSREF','COUNTRY']].rename(columns={'OSREF':'hectad'})
fc=fc[fc.hectad.str.len()==4].set_index('hectad').COUNTRY
# --- M2 atlas presence vs BTO published change table
pres=pd.read_parquet(f"{W}/bird_pres.parquet")
sp=pd.read_csv(f"{R}/bird/species_lookup.csv",encoding='latin-1')[['speccode','english_name']]
ch=pd.read_csv(f"{R}/bird/distribution_changes.csv")
ch=ch[(ch.interval=='1970-2010')&(ch.season=='B')&(ch.island=='B')&(ch.resolution==10)].merge(sp,on='speccode')
mine=pres.assign(gain=(pres.b70==0)&(pres.b10==1),loss=(pres.b70==1)&(pres.b10==0)).groupby('english_name')[['gain','loss']].sum()
theirs=ch.groupby('english_name')[['n_tenkms_gain','n_tenkms_loss']].sum()
cmp=mine.join(theirs,how='inner'); d=((cmp.gain-cmp.n_tenkms_gain).abs()+(cmp.loss-cmp.n_tenkms_loss).abs())/(cmp.gain+cmp.loss).clip(lower=1)
print("  note: own presence (all breeding codes) vs BTO change table; colonial seabirds differ because BTO uses Probable+Confirmed for them")
ok("M2 own gains/losses within 2% of BTO table for most species",(d<=0.02).mean()>0.8,f"species={len(cmp)} within2%={(d<=0.02).mean():.1%}")
# => DECISION: use the BTO change table itself as the authoritative 1970->2010 presence source
ct=ch.assign(b70=((ch.n_tenkms_stable+ch.n_tenkms_loss)>0).astype(int),b10=((ch.n_tenkms_stable+ch.n_tenkms_gain)>0).astype(int))
own=pres[['english_name','grid','b70','b10']]
pres=ct.groupby(['english_name','grid'])[['b70','b10']].max().reset_index()
# BTO withholds 10 km change for some rare/sensitive species (given only at 50 km); fall back to the published 10 km distributions
miss=sorted(set(own.english_name)-set(pres.english_name)); print("  fallback to own presence for",len(miss),"species, e.g.",miss[:6])
pres=pd.concat([pres,own[own.english_name.isin(miss)&((own.b70==1)|(own.b10==1))]],ignore_index=True)
pres.to_parquet(f"{V}/bird_pres_7010.parquet")
# coverage: % of benchmark species detected per square per atlas
pb=pd.read_csv(f"{R}/bird/percent_benchmark_species_detected.csv").set_index('tenkm')
def centroid_shift(name,thr):
    x=pres[pres.english_name==name].join(g,on='grid')
    if thr: good=pb[(pb.pbench_ba1970>=thr)&(pb.pbench_ba2010>=thr)].index; x=x[x.grid.isin(good)]
    a,b=x[x.b70==1],x[x.b10==1]
    if len(a)<20 or len(b)<20: return np.nan,np.nan,len(a),len(b)
    return (b.n.mean()-a.n.mean())/1e3,(b.e.mean()-a.e.mean())/1e3,len(a),len(b)
def boot(name,thr,B=300):
    x=pres[pres.english_name==name].join(g,on='grid')
    if thr: good=pb[(pb.pbench_ba1970>=thr)&(pb.pbench_ba2010>=thr)].index; x=x[x.grid.isin(good)]
    x=x.assign(blk=x.grid.str[:2]); blks=x.blk.unique(); grp={k:v for k,v in x.groupby('blk')}
    out=[]
    for _ in range(B):   # block bootstrap over 100 km squares (spatial autocorrelation)
        s=pd.concat([grp[k] for k in rng.choice(blks,len(blks))]); a,b=s[s.b70==1],s[s.b10==1]
        if len(a) and len(b): out.append((b.n.mean()-a.n.mean())/1e3)
    return np.percentile(out,[2.5,97.5])
cb=json.load(open(f"{W}/cent_birds.json")); rows=[]
for o in cb:
    s=o['s']; r0=centroid_shift(s,0); r80=centroid_shift(s,80); r90=centroid_shift(s,90)
    lo,hi=boot(s,80) if not np.isnan(r80[0]) else (np.nan,np.nan)
    rows.append(dict(sp=s,n70=r0[2],n10=r0[3],dN_all=r0[0],dN_cov80=r80[0],dN_cov90=r90[0],ci_lo=lo,ci_hi=hi,
        robust=(not np.isnan(lo)) and (lo>0 or hi<0) and np.sign(r0[0])==np.sign(r80[0])==np.sign(r90[0])))
C=pd.DataFrame(rows).round(1); C.to_csv(f"{V}/centroid_sensitivity.csv",index=False)
pd.set_option('display.width',220); print(C.to_string())
# --- M5/M6 BBS density -> 2024 estimate, proper country lookup, two trend choices
h=pd.read_csv(f"{W}/bbs_density_hectad.csv").set_index('hectad').join(g,how='inner')
h['country']=fc.reindex(h.index)
print("hectads with country:",h.country.notna().mean().round(3),h.country.value_counts().to_dict())
tr=pd.read_csv(f"{W}/bbs_trends_2025.csv"); tr['change']=pd.to_numeric(tr.change,errors='coerce')
def factor(s,c,mode):
    t=tr[(tr.species==s)&(tr.country==c)]
    L=t[t.period=='1995 to 2024'].change; T=t[t.period=='2014 to 2024'].change
    if mode=='long': return (1+L.iloc[0]/100)**(16/29) if len(L) and pd.notna(L.iloc[0]) else np.nan
    # 2008->2014 at the long-run rate, 2014->2024 from the 10-year trend
    if len(L) and len(T) and pd.notna(L.iloc[0]) and pd.notna(T.iloc[0]): return (1+L.iloc[0]/100)**(6/29)*(1+T.iloc[0]/100)
    return np.nan
def wcountry(c):  # border squares split 50/50
    if c in ('England','Scotland','Wales'): return {c:1.0}
    if c=='England/Wales': return {'England':.5,'Wales':.5}
    if c=='England/Scotland': return {'England':.5,'Scotland':.5}
    return {}
cw=h.country.map(wcountry)
spp=[c for c in h.columns if c not in ('e','n','country')]; out=[]
for s in spp:
    r={'sp':s}
    for mode in ('long','split'):
        f={c:factor(s,c,mode) for c in ('England','Scotland','Wales')}
        if any(np.isnan(v) for v in f.values()): r[mode]=None; continue
        w0=h[s]*cw.map(lambda d:sum(d.values())); w1=h[s]*cw.map(lambda d:sum(v*f[k] for k,v in d.items()))
        m=w0>0
        r.update({f'n0':(h.n*w0).sum()/w0.sum()/1e3, f'e0':(h.e*w0).sum()/w0.sum()/1e3,
                  f'n1_{mode}':(h.n*w1).sum()/w1.sum()/1e3, f'e1_{mode}':(h.e*w1).sum()/w1.sum()/1e3})
        tot0={c:(h[s]*cw.map(lambda d:d.get(c,0))).sum() for c in f}; tot1={c:tot0[c]*f[c] for c in f}
        r[f'sco_share08']=tot0['Scotland']/sum(tot0.values()); r[f'sco_share24_{mode}']=tot1['Scotland']/sum(tot1.values())
    out.append(r)
A=pd.DataFrame(out).dropna(subset=['n1_long'])
A['dN_long']=A.n1_long-A.n0; A['dN_split']=A.n1_split-A.n0
A['agree']=np.sign(A.dN_long)==np.sign(A.dN_split)
A.round(3).to_csv(f"{V}/abundance_sensitivity.csv",index=False)
print(A[['sp','dN_long','dN_split','agree','sco_share08','sco_share24_long','sco_share24_split']].sort_values('dN_long').round(1).to_string())
ok("M6 direction agrees across trend choices for most species",A.agree.mean()>0.8,f"{A.agree.mean():.0%} of {len(A)}")
json.dump(res,open(f"{V}/checks.json","w"),indent=1)
# --- M6b Monte Carlo: propagate BBS trend confidence limits into the centroid shift (long-run mode)
def mc(s,B=1000):
    pars={}
    for c in ('England','Scotland','Wales'):
        t=tr[(tr.species==s)&(tr.country==c)&(tr.period=='1995 to 2024')]
        if not len(t): return (np.nan,np.nan)
        ch_,lo_,hi_=[pd.to_numeric(t[k].iloc[0],errors='coerce') for k in ('change','lcl','ucl')]
        if np.isnan([ch_,lo_,hi_]).any(): return (np.nan,np.nan)
        pars[c]=(np.log1p(ch_/100),(np.log1p(hi_/100)-np.log1p(lo_/100))/(2*1.96))
    base={c:(h[s]*cw.map(lambda d:d.get(c,0))) for c in pars}
    n0=(h.n*h[s]*cw.map(lambda d:sum(d.values()))).sum()/(h[s]*cw.map(lambda d:sum(d.values()))).sum()
    out=[]
    for _ in range(B):
        f={c:np.exp(rng.normal(*pars[c])*16/29) for c in pars}
        w=sum(base[c]*f[c] for c in pars); out.append(((h.n*w).sum()/w.sum()-n0)/1e3)
    return tuple(np.percentile(out,[2.5,97.5]))
A[['mc_lo','mc_hi']]=[mc(s) for s in A.sp]
A['robust']=A.agree&((A.mc_lo>0)|(A.mc_hi<0))
A.round(3).to_csv(f"{V}/abundance_sensitivity.csv",index=False)
print(A[['sp','dN_long','mc_lo','mc_hi','dN_split','robust']].sort_values('dN_long').round(1).to_string())
