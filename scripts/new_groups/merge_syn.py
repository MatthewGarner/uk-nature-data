"""Merge records that GBIF files under an old name for the same species. Usage: merge_syn.py RAW.json OLD=NEW ..."""
import json,sys
d=json.load(open(sys.argv[1]));n={s["latin"]:s for s in d["species"]}
for a in sys.argv[2:]:
    o,t=a.split("=")
    if o not in n: continue
    src=d["data"].pop(str(n[o]["key"]),{});dst=d["data"].setdefault(str(n[t]["key"]),{})
    # refilled species are stored per period start; fold yearly records in unchanged, frescalo.py bins both
    for y,c in src.items():
        z=dst.setdefault(y,{})
        for k,v in c.items():z[k]=z.get(k,0)+v
    n[t]["records"]+=n[o]["records"];d["species"]=[s for s in d["species"] if s["latin"]!=o];print("merged",o,"into",t)
json.dump(d,open(sys.argv[1],"w"),separators=(',',':'))
