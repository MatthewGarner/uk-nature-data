import pandas as pd, numpy as np, sys
W=sys.argv[1]
h=pd.read_csv(f"{W}/bbs_density_hectad.csv").set_index('hectad')
g=pd.read_parquet(f"{W}/grid.parquet").set_index('hectad')
h=h.join(g,how='inner')
# rough country split on the 10 km grid (approximate)
def ctry(r):
    e,n=r.e,r.n
    if n>=580000 or (n>=560000 and e<400000) or (n>=530000 and e<330000): return 'Scotland'
    if 160000<=n<420000 and e<330000 and not (n<200000 and e>300000): return 'Wales' if (e<325000 and n>=170000) else 'England'
    return 'England'
h['country']=h.apply(ctry,axis=1)
tr=pd.read_csv(f"{W}/bbs_trends_2025.csv"); tr=tr[tr.period=='1995 to 2024']
tr['change']=pd.to_numeric(tr.change,errors='coerce')
sp=[c for c in h.columns if c not in ('e','n','country')]
rows=[]
for s in sp:
    tot=h.groupby('country')[s].sum()
    share08=tot/tot.sum()
    f={}
    for c in ['England','Scotland','Wales']:
        ch=tr[(tr.species==s)&(tr.country==c)].change
        f[c]=(1+ch.iloc[0]/100)**(16/29) if len(ch) and pd.notna(ch.iloc[0]) else np.nan
    adj=pd.Series({c:tot.get(c,0)*f[c] for c in f})
    if adj.isna().any(): continue
    share24=adj/adj.sum()
    rows.append(dict(sp=s,eng08=share08.get('England',0),sco08=share08.get('Scotland',0),wal08=share08.get('Wales',0),eng24=share24['England'],sco24=share24['Scotland'],wal24=share24['Wales']))
r=pd.DataFrame(rows); r['dsco']=r.sco24-r.sco08
pd.set_option('display.width',200)
print(r.sort_values('dsco').round(3).to_string())
r.to_csv(f"{W}/country_shares.csv",index=False)
print(h.country.value_counts())
# abundance-weighted centre of gravity, 2007-09 vs estimated 2024
cent=[]
for s in sp:
    f={}
    for c in ['England','Scotland','Wales']:
        ch=tr[(tr.species==s)&(tr.country==c)].change
        f[c]=(1+ch.iloc[0]/100)**(16/29) if len(ch) and pd.notna(ch.iloc[0]) else np.nan
    if any(np.isnan(v) for v in f.values()): continue
    w0=h[s]; w1=h[s]*h.country.map(f)
    cent.append(dict(sp=s,e0=(h.e*w0).sum()/w0.sum()/1e4,n0=(h.n*w0).sum()/w0.sum()/1e4,e1=(h.e*w1).sum()/w1.sum()/1e4,n1=(h.n*w1).sum()/w1.sum()/1e4))
c=pd.DataFrame(cent); c['km']=np.hypot(c.e1-c.e0,c.n1-c.n0)*10; c['dn_km']=(c.n1-c.n0)*10
print(c.sort_values('dn_km').round(1).to_string()); c.to_csv(f"{W}/abund_centroids.csv",index=False)
