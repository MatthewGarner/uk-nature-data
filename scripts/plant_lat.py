"""Effort-corrected seasonal 'appearance' of plants by latitude band (Plant Atlas 2020 apparency).
Usage: plant_lat.py PA_APPARENCY_DIR OUTDIR   Method: METHODS.md section P."""
import pandas as pd, numpy as np, glob, os, sys
from scipy import stats
D,OUT=sys.argv[1],sys.argv[2]
nl=pd.read_csv(f"{D}/nameLookup.csv").set_index('ddbidLookup')
LAT=[str(b) for b in range(50,59)]          # 50-58 N; 59-60 (Shetland/Orkney) too sparse, dropped
cube={}
for f in glob.glob(f"{D}/byLat/**/*.csv",recursive=True):
    d=pd.read_csv(f); d=d[d.type=='count'].set_index('week')[LAT]
    cube[os.path.basename(f)[:-4]]=d
ids=list(cube); arr=np.stack([cube[i].reindex(range(1,54)).fillna(0).values for i in ids])   # taxa x week x band
effort=arr.sum(axis=0)                       # all-taxa apparency per week and band = recording-activity proxy
share=arr/np.where(effort>0,effort,np.nan)   # effort-corrected share
def onset(v,thr=.5):
    v=pd.Series(v).rolling(3,center=True,min_periods=1).mean().values
    if np.nanmax(v)<=0: return np.nan
    pk=np.nanargmax(v); base=np.nanmin(v[:max(pk,1)]); lvl=base+thr*(v[pk]-base)
    k=np.where(v[:pk+1]>=lvl)[0][0]
    if k==0: return np.nan
    return k+ (lvl-v[k-1])/(v[k]-v[k-1]) if v[k]!=v[k-1] else k+1   # week number (1-based, fractional)
rows=[]
for j,i in enumerate(ids):
    tot=arr[j].sum(axis=0)
    for b,lat in enumerate(LAT):
        if tot[b]<50: continue                 # too little data in this band
        rows.append(dict(id=i,lat=int(lat),on50=onset(share[j,:,b]),on25=onset(share[j,:,b],.25),peak=int(np.nanargmax(pd.Series(share[j,:,b]).rolling(3,center=True,min_periods=1).mean().values))+1,n=float(tot[b])))
A=pd.DataFrame(rows); A['name']=A.id.map(nl.vernacular); A['taxon']=A.id.map(nl.taxonName)
A.to_csv(f"{OUT}/plant_onset_by_lat.csv",index=False)
S=[]
for i,g in A.dropna(subset=['on50']).groupby('id'):
    if g.lat.nunique()<6: continue
    sl,ic,lo,hi=stats.theilslopes(g.on50*7,g.lat)    # days per degree north
    sl25=stats.theilslopes(g.dropna(subset=['on25']).on25*7,g.dropna(subset=['on25']).lat)[0]
    S.append(dict(id=i,name=g.name.iloc[0],taxon=g.taxon.iloc[0],bands=g.lat.nunique(),onset_south_wk=g[g.lat<=51].on50.mean(),days_per_deg=sl,lo=lo,hi=hi,days_per_deg25=sl25,peak_wk=g.peak.median()))
S=pd.DataFrame(S); S.to_csv(f"{OUT}/plant_wave.csv",index=False)
sp=S[(S.onset_south_wk<20)]                    # appears before mid-May in the south: 'spring' plants
print("taxa",len(S),"spring taxa",len(sp)); print("spring plants: median days later per degree north",sp.days_per_deg.median().round(2),"IQR",sp.days_per_deg.quantile([.25,.75]).round(2).tolist())
print("robust (CI>0) share",((sp.lo>0)).mean().round(2),"agree with 25% threshold sign",(np.sign(sp.days_per_deg)==np.sign(sp.days_per_deg25)).mean().round(2))
pick=['Prunus spinosa','Ficaria verna','Anemone nemorosa','Primula vulgaris','Primula veris','Hyacinthoides non-scripta','Cardamine pratensis','Crataegus monogyna','Anthriscus sylvestris','Sambucus nigra','Rosa canina','Leucanthemum vulgare','Calluna vulgaris','Tussilago farfara','Galanthus nivalis','Caltha palustris','Silene dioica','Alliaria petiolata']
pd.set_option('display.width',200); print(S[S.taxon.isin(pick)].sort_values('onset_south_wk').round(2).to_string())
