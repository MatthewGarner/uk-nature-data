import pandas as pd, numpy as np, glob, os, sys
R=sys.argv[1]; OUT=sys.argv[2]
L="ABCDEFGHJKLMNOPQRSTUVWXYZ"
def hect_en(h):
    if len(h)!=4 or not h[2:].isdigit(): return (np.nan,np.nan)
    a,b=L.find(h[0]),L.find(h[1])
    if a<0 or b<0: return (np.nan,np.nan)
    e=((a-2)%5)*5+(b%5); n=(19-(a//5)*5)-(b//5)
    e=e*100000+int(h[2])*10000; n=n*100000+int(h[3])*10000
    return (e,n)
# birds
d=pd.read_csv(f"{R}/bird/distributions.csv")
d=d[(d.resolution==10)&(d.island=="B")]
sp=pd.read_csv(f"{R}/bird/species_lookup.csv",encoding="latin-1")
d=d.merge(sp[['speccode','english_name','scientific_name','taxonomic_rank']],on='speccode')
print(d.period.unique(), d.season.unique(), d.status.unique()[:10], len(d))
d.to_parquet(f"{OUT}/birds.parquet")
# plants
nl=pd.read_csv(f"{R}/plant/PA2020_10by10kmSquareData/nameLookup.csv")
st=pd.read_csv(f"{R}/native/PA2020_NativeStatusData/status.csv")
fs=glob.glob(f"{R}/plant/PA2020_10by10kmSquareData/hectadDistributions/*.csv")
print(len(fs)); print(open(fs[0]).read()[:300])
rows=[]
for f in fs:
    t=pd.read_csv(f); t['ddbidLookup']=os.path.basename(f)[:-4]; rows.append(t)
p=pd.concat(rows)
p.columns=[c.strip() for c in p.columns]
print(p.columns.tolist(), len(p))
p=p.merge(nl[['ddbidLookup','ddbidOrig','taxonName','vernacular','rank','hybrid']],on='ddbidLookup',how='left')
p=p.merge(st.rename(columns={'ddbid':'ddbidOrig'}),on='ddbidOrig',how='left')
p['hectad']=p['hectad'].astype(str)
gb=p.hectad.str.len().eq(4)&p.hectad.str[:2].str.isalpha()
p=p[gb]
p.to_parquet(f"{OUT}/plants.parquet")
g=pd.DataFrame({'hectad':sorted(set(p.hectad)|set(d.grid))})
g[['e','n']]=g.hectad.apply(lambda h: pd.Series(hect_en(h)))
g.to_parquet(f"{OUT}/grid.parquet"); print(g.describe())
