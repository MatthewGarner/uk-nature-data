import json,matplotlib;matplotlib.use("Agg");import matplotlib.pyplot as plt
G=json.load(open("../repo/site/grid.json"))["rows"];C="0123456789abcdefghijklmnopqrstuv"
# round-trip check of the packing
for g in("butterflies","dragonflies","lichens","moths"):
    o=json.load(open(f"out/{g}.json"));bad=[k for k,v in o["sp"].items() if [sum((C.index(x)>>t)&1 for x in v["m"]) for t in range(len(o["periods"]))]!=v["n"]]
    print(g,"packing mismatches",len(bad),"names in lists missing",[k for l in("gained","lost","known") for k in o[l] if k not in o["sp"]],"lowercase",[k for k in o["sp"] if k[0].islower()])
pick=[("lichens","Lecanora conizaeoides"),("lichens","Parmotrema perlatum"),("dragonflies","Willow Emerald Damselfly"),("butterflies","Wall"),("butterflies","Comma"),("moths","Jersey Tiger")]
f,ax=plt.subplots(3,4,figsize=(12,15),facecolor="#f6f0e2")
for i,(g,k) in enumerate(pick):
    o=json.load(open(f"out/{g}.json"));v=o["sp"][k];T=len(o["periods"])-1
    for q,t in enumerate((0,T)):
        a=ax[i//2,(i%2)*2+q];h=lambda s,c:c<len(s) and (C.index(s[c])>>t)&1
        for s,col in((o["rec"],"#d8cdb4"),(v["m"],"#4f6b3a" if g=="lichens" else "#b4532a")):
            p=[G[c] for c in range(len(G)) if h(s,c)];a.scatter([r[1] for r in p],[r[2] for r in p],s=5,c=col,marker="s",lw=0)
        a.set_aspect("equal");a.axis("off");a.set_xlim(-1,67);a.set_ylim(-1,122);a.set_title(f"{k}\n{o['periods'][t]}",family="serif",fontsize=11)
plt.tight_layout();plt.savefig("maps.png",dpi=120)
