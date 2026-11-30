"""Scale 2007-09 BBS densities to about 2024 (METHODS M8). Per species and country:
factor = (1 + change 1995-2024)^(6/29) * (1 + change 2014-2024): long-run yearly rate for 2008-14, then the published 10-year change.
Falls back to the UK trend if the country has none; no factor if the UK has none. Also stores the factor from the 95% limits."""
import json,sys,pandas as pd,numpy as np
D=json.load(open(sys.argv[1]));tr=pd.read_csv(sys.argv[2])
for c in ('change','lcl','ucl'): tr[c]=pd.to_numeric(tr[c],errors='coerce')
tr['species']=tr.species.str.strip('()')
def get(sp,ct,per):
    r=tr[(tr.species==sp)&(tr.country==ct)&(tr.period==per)]
    return None if r.empty or np.isnan(r.change.iloc[0]) else r.iloc[0]
F={}
for sp in D['spp']:
    F[sp]={}
    for ct in ('England','Scotland','Wales','UK'):
        a,b=get(sp,ct,'1995 to 2024'),get(sp,ct,'2014 to 2024')
        if a is None or b is None: continue
        F[sp][ct]=[round((1+a.change/100)**(6/29)*(1+b.change/100),3),round((1+a.lcl/100)**(6/29)*(1+b.lcl/100),3),round((1+a.ucl/100)**(6/29)*(1+b.ucl/100),3)]
D['f']=F;json.dump(D,open(sys.argv[1],'w'),separators=(',',':'))
for sp in ['Blue Tit','Swift','Cuckoo','Curlew','Starling','House Sparrow','Goldfinch','Nuthatch']: print(sp,F.get(sp))
print('missing UK',[s for s in F if 'UK' not in F[s]])
