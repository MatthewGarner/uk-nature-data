"""Add 2026 GB arrival days to arrive.json from Birda, calibrated to eBird (METHODS A3).
offset = mean(Birda - eBird) over 2023-2025 per species; kept only if the SD of that difference <= 3 days."""
import json,sys,pandas as pd,numpy as np
A=json.load(open(sys.argv[1]));B=pd.read_csv(sys.argv[2]);B=B[B.region=='GB']
out={};rep=[]
for sp,g in B.groupby('sp'):
    d=[g[g.year==y].arr.values[0]-A['arr'][sp]['GB'][str(y)][0] for y in (2023,2024,2025)]
    off,sd=float(np.mean(d)),float(np.std(d,ddof=1));r=g[g.year==2026].iloc[0]
    ok=sd<=3 and not np.isnan(r.arr);rep.append((sp,round(off,1),round(sd,1),ok,round(r.arr-off,1)))
    if ok: A['arr'][sp]['GB']['2026']=[round(r.arr-off,1),round(r.lo-off,1),round(r.hi-off,1)]
A['cet']['2026']=round((8.2+10.4)/2,2)   # HadCET Mar, Apr 2026 (raw/clim/cet.txt)
A['y26']={'src':'Birda (GBIF 6ff8b3b0, CC-BY-NC 4.0), calibrated to eBird 2023-25','cal':rep}
json.dump(A,open(sys.argv[1],'w'),separators=(',',':'))
for r in rep: print(r)
