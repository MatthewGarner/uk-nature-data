"""Yearly flowering anomaly (METHODS F2): for each kept plant, its yearly centre minus its 2015-2026 median; the year's value = median over plants.
Checked against Feb-May CET. Usage: plant_years.py counts.csv site/plantnow.json cet.txt"""
import runpy,sys,io,contextlib,json,numpy as np,pandas as pd
cnt,pj,cetf=sys.argv[1:4]
sys.argv=['x',cnt,'/dev/null']
with contextlib.redirect_stdout(io.StringIO()): g=runpy.run_path(__file__.replace('plant_years.py','plant_now.py'))
P,centre=g['P'],g['centre'];PN=json.load(open(pj));keep=[k for k in PN if k!='_']
S=pd.DataFrame({sp:{y:centre(gg.droplevel(0).reindex(range(1,62),fill_value=0)[sp].values,gg.droplevel(0).reindex(range(1,62),fill_value=0)['ALL'].values) for y,gg in P.groupby(level=0)} for sp in keep})
A=S.sub(S.median(),axis=1).median(axis=1).round(1)
cet={}
for l in open(cetf):
    p=l.split()
    if p and p[0].isdigit() and int(p[0]) in A.index: cet[int(p[0])]=round(float(np.mean([float(x) for x in p[2:6]])),2)
r=np.corrcoef(A.values,[cet[y] for y in A.index])[0,1];sl=np.polyfit([cet[y] for y in A.index],A.values,1)[0]
PN['_']={'anom':{int(k):float(v) for k,v in A.items()},'cet':cet,'r_cet':round(r,2),'slope':round(sl,1),'n':len(keep)}
json.dump(PN,open(pj,'w'),separators=(',',':'));print(PN['_'])
