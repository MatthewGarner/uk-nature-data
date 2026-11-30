import pandas as pd, json, sys
W=sys.argv[1]
g=pd.read_parquet(f"{W}/grid.parquet").set_index('hectad')
pres=pd.read_parquet(f"{W}/bird_pres.parquet").join(g,on='grid')
B=["Little Egret","Cetti's Warbler","Red Kite","Buzzard","Corncrake","Nightingale","Turtle Dove","Willow Tit","Corn Bunting","Cuckoo","Blue Tit","Nuthatch","Hawfinch","Wood Warbler","Marsh Harrier","Dartford Warbler","Tree Sparrow","Red-backed Shrike","Avocet","Goldfinch","Wren","Collared Dove"]
out=[]
for s in B:
    x=pres[pres.english_name==s]; a=x[x.b70==1]; b=x[x.b10==1]
    out.append(dict(s=s,n70=len(a),n10=len(b),c70=[round(a.e.mean()/1e4,2),round(a.n.mean()/1e4,2)] if len(a) else None,c10=[round(b.e.mean()/1e4,2),round(b.n.mean()/1e4,2)] if len(b) else None))
for o in out: print(o)
json.dump(out,open(f"{W}/cent_birds.json","w"))
