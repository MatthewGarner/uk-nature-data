"""External check: national (GB) arrival vs mean Mar-Apr Central England Temperature.
Usage: ebird_cet.py arrival_by_year.csv cet.txt OUTDIR"""
import pandas as pd, numpy as np, sys
from scipy import stats
A=pd.read_csv(sys.argv[1]); OUT=sys.argv[3]
rows=[l.split() for l in open(sys.argv[2]) if l.split() and l.split()[0].isdigit() and len(l.split())==14]
cet=pd.DataFrame([[int(r[0])]+[float(x) for x in r[1:13]] for r in rows],columns=['year']+list(range(1,13))).set_index('year')
cet=cet.replace(-99.9,np.nan); spring=cet[[3,4]].mean(axis=1).rename('cet_ma')
out=[]
for sp,g in A[A.region=='GB'].dropna(subset=['arr']).groupby('sp'):
    g=g.join(spring,on='year').dropna()
    r,p=stats.spearmanr(g.cet_ma,g.arr); sl=stats.theilslopes(g.arr,g.cet_ma)
    out.append(dict(sp=sp,n=len(g),spearman=r,p=p,days_per_degC=sl[0],lo=sl[2],hi=sl[3]))
T=pd.DataFrame(out).round(2); T.to_csv(f"{OUT}/ebird_vs_cet.csv",index=False); print(T.to_string())
