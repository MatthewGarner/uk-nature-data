import pandas as pd, numpy as np, sys
W=sys.argv[1]
g=pd.read_parquet(f"{W}/grid.parquet"); g=g[(g.e>=0)&(g.e<700000)&(g.n>=0)&(g.n<1250000)]
b=pd.read_parquet(f"{W}/birds.parquet"); b=b[b.taxonomic_rank=="Species"]
p=pd.read_parquet(f"{W}/plants.parquet"); p=p[(p['rank']=="species")&(p.hybrid.isna())]
br=b[(b.season=="B")&b.status.isin(["Confirmed","Probable","Possible","Breeding"])]
per={'1968-72':'b70','1988-91':'b90','2008-11':'b10'}
wi={'1980/81-1982/83':'w81','2007/08-10/11':'w10'}
B=br[br.period.isin(per)].assign(k=lambda x:x.period.map(per))
Wn=b[(b.season=="W")&b.period.isin(wi)].assign(k=lambda x:x.period.map(wi))
allb=pd.concat([B,Wn])
pres=allb.pivot_table(index=['grid','english_name'],columns='k',values='n_tenkms',aggfunc='max',fill_value=0).clip(upper=1).reset_index()
pres.to_parquet(f"{W}/bird_pres.parquet")
p['old']=p['1930 - 1969']; p['new']=((p['2000 - 2009']+p['2010 - 2019'])>0).astype(int); p['mid']=p['1987 - 1999']
p['status']=p.statusGB.fillna(p.overallStatus)
p.to_parquet(f"{W}/plants_sp.parquet")
# per hectad
H=g.set_index('hectad')
for k in ['b70','b90','b10','w81','w10']:
    H[k]=pres[pres[k]==1].groupby('grid').size()
bb=pres.set_index('grid')
H['bgain']=pres[(pres.b70==0)&(pres.b10==1)].groupby('grid').size()
H['bloss']=pres[(pres.b70==1)&(pres.b10==0)].groupby('grid').size()
for s,lab in [('native','nat'),('archaeophyte','arch'),('neophyte','neo')]:
    q=p[p.status==s]
    H[lab+'_old']=q[q.old==1].groupby('hectad').size()
    H[lab+'_new']=q[q.new==1].groupby('hectad').size()
    H[lab+'_lost']=q[(q.old==1)&(q.new==0)&(q.mid==0)].groupby('hectad').size()
H=H.fillna(0)
H=H[(H.b10>0)|(H.nat_new>0)]
H.to_parquet(f"{W}/hectads.parquet")
print(len(H)); print(H.describe().T[['mean','min','max']])
print("corr bird change vs native plant change", np.corrcoef(H.b10-H.b70, H.nat_new-H.nat_old)[0,1])
print("corr bird change vs neo plant gain", np.corrcoef(H.b10-H.b70, H.neo_new-H.neo_old)[0,1])
# species level range + centroid
def sp_stats(df,name,o,n,grid='grid'):
    m=df.merge(g,left_on=grid,right_on='hectad')
    r=[]
    for s,x in m.groupby(name):
        a=x[x[o]==1]; c=x[x[n]==1]
        if len(a)<20 or len(c)<20: 
            r.append((s,len(a),len(c),np.nan,np.nan)); continue
        r.append((s,len(a),len(c),(c.n.mean()-a.n.mean())/1000,(c.e.mean()-a.e.mean())/1000))
    return pd.DataFrame(r,columns=['sp','old','new','dN_km','dE_km'])
bs=sp_stats(pres,'english_name','b70','b10'); bs['ratio']=bs.new/bs.old.replace(0,np.nan)
bs.to_csv(f"{W}/bird_species.csv",index=False)
ps=sp_stats(p.assign(nm=p.vernacular.fillna(p.taxonName)+'|'+p.status.fillna('?')),'nm','old','new','hectad'); ps['ratio']=ps.new/ps.old.replace(0,np.nan)
ps.to_csv(f"{W}/plant_species.csv",index=False)
print("birds median northward shift km",bs.dN_km.median(), " plants",ps.dN_km.median())
print(bs.sort_values('ratio',ascending=False).head(15).to_string())
print(bs[bs.old>=50].sort_values('ratio').head(15).to_string())
print(bs.dropna().sort_values('dN_km').tail(10).to_string())
