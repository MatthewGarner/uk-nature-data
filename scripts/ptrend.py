import pandas as pd, glob, os, sys
R=sys.argv[1]; W=sys.argv[2]
nl=pd.read_csv(f"{R}/nameLookup.csv"); st=pd.read_csv(sys.argv[3])
out=[]
for term in ['short','long']:
  for ctry in ['Britain','England','Scotland','Wales']:
    for f in glob.glob(f"{R}/{term}/trends-gam/{ctry}/*.csv"):
        d=pd.read_csv(f)
        if len(d)<2: continue
        a,b=d.iloc[0],d.iloc[-1]
        out.append(dict(term=term,country=ctry,ddbidLookup=os.path.basename(f)[:-4],y0=int(a.year),y1=int(b.year),i0=a.x50,i1=b.x50,lo1=b.x5,hi1=b.x95))
t=pd.DataFrame(out).merge(nl[['ddbidLookup','ddbidOrig','taxonName','vernacular','rank']],on='ddbidLookup',how='left').merge(st.rename(columns={'ddbid':'ddbidOrig'}),on='ddbidOrig',how='left')
t['chg']=t.i1-t.i0
t.to_csv(f"{W}/plant_trends.csv",index=False)
b=t[(t.term=='short')&(t.country=='Britain')&(t['rank']=='species')]
print(b.y0.min(),b.y1.max(),len(b))
pd.set_option('display.width',200)
print(b.groupby('statusGB').chg.describe())
for s in ['native','neophyte','archaeophyte']:
    x=b[b.statusGB==s].sort_values('chg'); print('==',s); print(x[['vernacular','taxonName','i0','i1','chg']].head(8).to_string()); print(x[['vernacular','taxonName','i0','i1','chg']].tail(8).to_string())
