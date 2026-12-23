"""Common species' tiles carry only a total, not per-year counts. Refetch those species with one request per tile per period;
the period's records are stored under its first year. Usage: refill.py GRID.json RAWDIR GROUP"""
import sys,json,re
g=sys.argv[3];src=open(__file__.replace("refill.py","fetch_groups.py")).read()
head=src.split("# (taxon keys")[0];tail=src[src.index("def px("):src.index("with T(8) as ex:")]
sys.argv=[sys.argv[0],sys.argv[1],sys.argv[2],g]
tail=tail.replace("k,x,y=a","k,x,y,yr=a").replace("&country=GB\"","&country=GB&year={yr}\"").replace("return k,r","return k,yr,r")
exec(head);exec(tail)
P=[(1970,1989),(1990,1999),(2000,2009),(2010,2019)]+([(2020,2026)] if g in("lichens","dragonflies") else [])
fn=f"{out}/{g}.json";d=json.load(open(fn))
def tot(s):return sum(sum(v.values()) for v in d["data"].get(str(s["key"]),{}).values())
bad=[s for s in d["species"] if tot(s)<.9*s["records"] or s.get("refilled")];print(g,"refetching",len(bad),flush=True)
new={}
with T(10) as ex:
    for k,yr,r in ex.map(tile,[(s["key"],x,y,f"{a},{b}") for s in bad for a,b in P for x,y in TT]):
        z=new.setdefault(str(k),{}).setdefault(yr[:4],{})
        for x,y,pr in r:
            c=px(x,y,512)
            if c is not None:z[c]=z.get(c,0)+pr["total"]
d["data"].update(new)
for s in bad:s["refilled"]=True
json.dump(d,open(fn,"w"),separators=(',',':'))
print(g,"still empty:",[(s["latin"],s["records"]) for s in bad if tot(s)==0],"lowest",sorted((round(tot(s)/s["records"],2),s["latin"]) for s in bad)[:6])
