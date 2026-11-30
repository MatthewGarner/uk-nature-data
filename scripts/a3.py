import pandas as pd, numpy as np, sys
W=sys.argv[1]
ps=pd.read_csv(f"{W}/plant_species.csv")
ps[['name','status']]=ps.sp.str.split('|',expand=True)
pd.set_option('display.width',200)
n=ps[(ps.status=='native')&(ps.old>=150)].sort_values('ratio'); print(n.head(20).to_string())
a=ps[(ps.status=='archaeophyte')&(ps.old>=80)].sort_values('ratio'); print(a.head(12).to_string())
z=ps[(ps.status=='neophyte')].sort_values('new',ascending=False); z['gain']=z.new-z.old; print(z.sort_values('gain',ascending=False).head(20).to_string())
for s in ['Agrostemma githago','Hyacinthoides hispanica','Impatiens glandulifera','Buddleja davidii','Reynoutria japonica','Senecio squalidus','Allium triquetrum','Centaurea cyanus','Scandix pecten-veneris','Hyacinthoides non-scripta','Ulmus procera','Fraxinus excelsior','Quercus robur','Rhododendron ponticum','Cochlearia danica']:
    print(s, ps[ps.name.str.contains(s.split()[0])&False].shape)
p=pd.read_parquet(f"{W}/plants_sp.parquet")
v=p[['taxonName','vernacular']].drop_duplicates()
for s in ['Agrostemma githago','Impatiens glandulifera','Buddleja davidii','Reynoutria japonica','Senecio squalidus','Allium triquetrum','Centaurea cyanus','Scandix pecten-veneris','Cochlearia danica','Rhododendron ponticum','Hyacinthoides hispanica']:
    print(s, v[v.taxonName==s].vernacular.tolist())
bs=pd.read_csv(f"{W}/bird_species.csv"); print(bs[bs.sp.isin(['Little Egret','Cetti\'s Warbler','Nightingale','Turtle Dove','Cuckoo','Corncrake','Red Kite','Buzzard','Marsh Harrier','Dartford Warbler','Wood Warbler','Willow Tit','Nuthatch','Collared Dove'])].to_string())
