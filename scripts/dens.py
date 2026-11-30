import pandas as pd, json, sys
W=sys.argv[1]; raw=sys.argv[2]
d=pd.read_csv(f"{raw}/bbs/d.csv")
d['hectad']=d.GridRef.str[:3]+d.GridRef.str[4]
d=d[d.GridRef.str.len()==6]
cols=[c for c in d.columns if c.endswith('dens')]
h=d.groupby('hectad')[cols].mean()
tr=pd.read_csv(f"{W}/bbs_trends_2025.csv")
codes=tr[['code','species']].drop_duplicates().assign(code=lambda x:x.code.str.strip())
m={}
for c in cols:
    k=c.replace('dens','').strip()
    nm=codes[codes.code==k].species.tolist()
    m[c]=nm[0] if nm else k
print(m)
h.columns=[m[c] for c in cols]
h.to_csv(f"{W}/bbs_density_hectad.csv")
print(h.shape); print(h.mean().sort_values(ascending=False).head(15))
