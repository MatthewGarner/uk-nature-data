import pandas as pd, numpy as np, json, sys
W=sys.argv[1]; O=sys.argv[2]
H=pd.read_parquet(f"{W}/hectads.parquet").reset_index().rename(columns={'index':'hectad'})
H=H.sort_values(['n','e']).reset_index(drop=True)
idx={h:i for i,h in enumerate(H.hectad)}
cols=['b70','b10','bgain','bloss','w81','w10','nat_old','nat_new','nat_lost','arch_old','arch_new','arch_lost','neo_old','neo_new']
grid={'cols':['h','e','n']+cols,'rows':[[r.hectad,int(r.e//10000),int(r.n//10000)]+[int(getattr(r,c)) for c in cols] for r in H.itertuples()]}
json.dump(grid,open(f"{O}/grid.json","w"),separators=(',',':'))
pres=pd.read_parquet(f"{W}/bird_pres.parquet")
pres['english_name']=pres.english_name.replace({'Common Crossbill':'Common/Scottish Crossbill','Scottish Crossbill':'Common/Scottish Crossbill'})
pres=pres.groupby(['grid','english_name'],as_index=False)[['b70','b90','b10','w81','w10']].max()
pres=pres[pres.grid.isin(idx)]
pres['m']=pres.b70*1+pres.b10*2+pres.w81*4+pres.w10*8+pres.b90*16
pres=pres[pres.m>0]
birds=[]
for s,x in pres.groupby('english_name'):
    n70=int(x.b70.sum()); n10=int(x.b10.sum())
    if max(n70,n10)<5 and max(x.w81.sum(),x.w10.sum())<20: continue
    flat=[]
    for g_,m in zip(x.grid,x.m): flat+= [idx[g_],int(m)]
    birds.append({'s':s,'a':n70,'b':n10,'wa':int(x.w81.sum()),'wb':int(x.w10.sum()),'c':flat})
json.dump(birds,open(f"{O}/birds.json","w"),separators=(',',':'))
p=pd.read_parquet(f"{W}/plants_sp.parquet")
pick=['Agrostemma githago','Galium tricorne','Lolium temulentum','Ranunculus arvensis','Scandix pecten-veneris','Centaurea cyanus','Scleranthus annuus','Marrubium vulgare','Hyacinthoides non-scripta','Hyacinthoides hispanica','Impatiens glandulifera','Buddleja davidii','Reynoutria japonica','Senecio squalidus','Allium triquetrum','Cochlearia danica','Rhododendron ponticum','Picea sitchensis','Epilobium ciliatum','Alchemilla mollis','Ophrys insectifera','Filago vulgaris','Pilosella aurantiaca','Prunus laurocerasus','Acer platanoides','Ulmus procera','Fraxinus excelsior','Quercus robur','Taxus baccata','Fagus sylvatica','Tilia cordata','Sorbus torminalis','Juniperus communis','Primula vulgaris','Orchis anthropophora','Bee orchid','Ophrys apifera','Anacamptis pyramidalis','Papaver rhoeas','Crassula helmsii','Centranthus ruber','Erigeron karvinskianus']
plants=[]
for s,x in p[p.taxonName.isin(pick)&p.hectad.isin(idx)].groupby('taxonName'):
    x=x.assign(m=x.old*1+x.mid*2+x.new*4); x=x[x.m>0]
    flat=[]
    for g_,m in zip(x.hectad,x.m): flat+=[idx[g_],int(m)]
    plants.append({'s':s,'v':x.vernacular.iloc[0] if isinstance(x.vernacular.iloc[0],str) else s,'st':x.status.iloc[0],'a':int(x.old.sum()),'b':int(x.new.sum()),'c':flat})
json.dump(plants,open(f"{O}/plants.json","w"),separators=(',',':'))
print(len(birds),len(plants))
