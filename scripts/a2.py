import pandas as pd, numpy as np, sys
W=sys.argv[1]
b=pd.read_parquet(f"{W}/birds.parquet")
print(sorted(b[b.english_name.str.contains("Crossbill|Egret|Shrike")].groupby(['english_name','period']).size().items()))
pres=pd.read_parquet(f"{W}/bird_pres.parquet"); H=pd.read_parquet(f"{W}/hectads.parquet")
farm=["Corn Bunting","Turtle Dove","Grey Partridge","Tree Sparrow","Yellow Wagtail","Lapwing","Yellowhammer","Linnet","Skylark"]
f=pres[pres.english_name.isin(farm)]
H['farm_loss']=f[(f.b70==1)&(f.b10==0)].groupby('grid').size(); H['farm70']=f[f.b70==1].groupby('grid').size()
H=H.fillna(0)
x=H[(H.farm70>=3)&(H.arch_old>=10)]
print("n",len(x),"corr farm-bird loss frac vs archaeophyte loss frac", np.corrcoef(x.farm_loss/x.farm70, x.arch_lost/x.arch_old)[0,1])
from scipy.stats import spearmanr
print(spearmanr(x.farm_loss/x.farm70, x.arch_lost/x.arch_old))
# Kent approx: hectads TQ (e 550000+) and TR
k=H[((H.index.str[:2]=="TQ")&(H.e>=540000))|(H.index.str[:2]=="TR")]
print(k[['b70','b10','bgain','bloss','nat_lost','neo_old','neo_new','farm_loss']].sum()/len(k), len(k))
print("UK avg", H[['b70','b10','bgain','bloss','nat_lost','neo_old','neo_new']].mean())
# kent gains/losses species
kg=pres[pres.grid.isin(k.index)]
gain=kg[(kg.b70==0)&(kg.b10==1)].english_name.value_counts().head(12); loss=kg[(kg.b70==1)&(kg.b10==0)].english_name.value_counts().head(12)
print(gain, loss)
