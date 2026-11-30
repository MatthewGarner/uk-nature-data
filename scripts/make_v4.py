"""Site data for v4 (density, winter, flowers, long temperature). Usage: make_v4.py WORK RAW SITE"""
import pandas as pd, numpy as np, json, glob, os, sys
W,R,S=sys.argv[1:4]; V4=f"{W}/v4"; os.makedirs(V4,exist_ok=True)
rows=json.load(open(f"{S}/grid.json"))['rows']; gi={r[0]:i for i,r in enumerate(rows)}
# --- D: BBS modelled density (individuals per km2, 2007-09), mean over the 1 km cells of each 10 km square (M5)
h=pd.read_csv(f"{W}/bbs_density_hectad.csv").set_index('hectad')
h=h[h.index.isin(gi)]; spp=list(h.columns)
nat=h.mean()                                   # average GB 10 km square
dens={'spp':spp,'avg':[round(float(nat[s]),2) for s in spp],
      'cells':{str(gi[k]):[round(float(v),1) for v in r] for k,r in h.iterrows()}}
tr=pd.read_csv(f"{W}/bbs_trends_2025.csv"); tr['change']=pd.to_numeric(tr.change,errors='coerce')
t10={}
for s in spp:
    t=tr[(tr.species==s)&(tr.period=='2014 to 2024')]
    t10[s]={r.country:[r.change,pd.to_numeric(r.lcl,errors='coerce'),pd.to_numeric(r.ucl,errors='coerce')] for r in t.itertuples() if pd.notna(r.change)}
dens['t10']=t10
fc=pd.DataFrame(json.load(open(f"{R}/fc/chalara.json")))[['OSREF','COUNTRY']]   # FC 10 km grid attribute table, used only as a country lookup
fc=dict(zip(fc.OSREF,fc.COUNTRY))
dens['ctry']={str(gi[k]):{'England':'E','Scotland':'S','Wales':'W','England/Wales':'EW','England/Scotland':'ES'}.get(fc.get(k),'') for k in h.index}
json.dump(dens,open(f"{S}/dens.json","w"),separators=(',',':'),default=lambda x:None if pd.isna(x) else round(float(x),1))
# --- WI: winter presence 1981-84 vs 2007-11 from BTO's change table, coverage-filtered (>=80% benchmark species in both)
sp=pd.read_csv(f"{R}/bird/species_lookup.csv",encoding='latin-1')[['speccode','english_name']]
ch=pd.read_csv(f"{R}/bird/distribution_changes.csv")
pb=pd.read_csv(f"{R}/bird/percent_benchmark_species_detected.csv").set_index('tenkm')
good=set(pb[(pb.pbench_wa1980>=80)&(pb.pbench_wa2010>=80)].index)
wc=ch[(ch.island=='B')&(ch.resolution==10)&(ch.interval=='1980-2010')&(ch.season=='W')].merge(sp,on='speccode')
bc=ch[(ch.island=='B')&(ch.resolution==10)&(ch.interval=='1970-2010')&(ch.season=='B')].merge(sp,on='speccode')
WIN=['Blackcap','Chiffchaff','Stonechat','Firecrest','Robin']
win={'good':[gi[g] for g in good if g in gi]}
chk=[]
for s in WIN:
    x=wc[wc.english_name==s]; m={}
    for r in x.itertuples():
        if r.grid in gi: m[gi[r.grid]]=(1 if r.n_tenkms_stable or r.n_tenkms_loss else 0)|(2 if r.n_tenkms_stable or r.n_tenkms_gain else 0)
    y=bc[bc.english_name==s]; b10=[gi[r.grid] for r in y.itertuples() if r.grid in gi and (r.n_tenkms_stable or r.n_tenkms_gain)]
    win[s]={'w':[z for k in sorted(m) for z in (k,m[k])],'b10':sorted(b10)}
    for thr,G in [(0,None),(80,good)]:
        xx=x if G is None else x[x.grid.isin(G)]
        a=int(((xx.n_tenkms_stable+xx.n_tenkms_loss)>0).sum()); b=int(((xx.n_tenkms_stable+xx.n_tenkms_gain)>0).sum())
        chk.append(dict(sp=s,coverage_min=thr,w81=a,w10=b,ratio=round(b/max(a,1),2)))
pd.DataFrame(chk).to_csv(f"{V4}/winter_check.csv",index=False); print(pd.DataFrame(chk).to_string())
json.dump(win,open(f"{S}/winter.json","w"),separators=(',',':'))
# --- F: plant seasonal apparency, effort-corrected: species share of all-taxa apparency each week (Britain & Ireland, 2000-19)
D=f"{R}/pa/PA2020_apparencyData"; nl=pd.read_csv(f"{D}/nameLookup.csv").set_index('ddbidLookup')
cube={os.path.basename(f)[:-4]:pd.read_csv(f).set_index('week').n.reindex(range(1,54)).fillna(0) for f in glob.glob(f"{D}/all/*.csv")}
M=pd.DataFrame(cube); eff=M.sum(axis=1); share=M.div(eff,axis=0)
FL=['Galanthus nivalis','Ficaria verna','Tussilago farfara','Primula vulgaris','Anemone nemorosa','Caltha palustris','Hyacinthoides non-scripta','Primula veris','Cardamine pratensis','Ranunculus acris','Leucanthemum vulgare','Papaver rhoeas','Centaurea cyanus','Agrostemma githago','Ophrys apifera','Chamaenerion angustifolium','Impatiens glandulifera','Calluna vulgaris','Succisa pratensis','Colchicum autumnale','Ranunculus arvensis','Scleranthus annuus']
byname={nl.loc[i,'taxonName']:i for i in M.columns if i in nl.index and nl.loc[i,'rank']=='species'}
ph=pd.read_csv(f"{R}/pa/PA2020_PhenologyData/phenology.csv").set_index('ddbid')
fl=[]
for t in FL:
    i=byname.get(t)
    if i is None: print('no apparency',t); continue
    v=share[i].rolling(3,center=True,min_periods=1).mean(); v=v/v.max()
    p=ph.loc[nl.loc[i,'ddbidOrig']] if nl.loc[i,'ddbidOrig'] in ph.index else None
    fl.append(dict(t=t,v=nl.loc[i,'vernacular'],w=[round(float(a),3) for a in v.values],
        fm=[None if p is None or pd.isna(p.phenFlowerStart) else int(p.phenFlowerStart),None if p is None or pd.isna(p.phenFlowerEnd) else int(p.phenFlowerEnd)],
        pk=int(v.values.argmax())+1))
# Foxglove and Ivy were dropped: their apparency peaks in winter (rosettes, evergreen leaves), not when flowering.
# check: does the effort-corrected peak week fall inside the literature flowering months?
def wk2m(w): return min(12,int((w-1)*7/30.44)+1)
okc=[(f['t'],f['pk'],f['fm'],f['fm'][0] is not None and (f['fm'][0]<=wk2m(f['pk'])<=f['fm'][1] if f['fm'][0]<=f['fm'][1] else (wk2m(f['pk'])>=f['fm'][0] or wk2m(f['pk'])<=f['fm'][1]))) for f in fl]
print('peak within flowering months:',sum(o[3] for o in okc),'of',len(okc),[o for o in okc if not o[3]])
pd.DataFrame(okc,columns=['taxon','peak_week','flower_months','peak_in_flowering']).to_csv(f"{V4}/flower_check.csv",index=False)
json.dump(fl,open(f"{S}/flowers.json","w"),separators=(',',':'))
# --- T: Central England Temperature, March-April mean, 1659-2025 (whole years only)
rows_=[l.split() for l in open(f"{R}/clim/cet.txt") if l.split() and l.split()[0].isdigit() and len(l.split())==14]
cet={int(r[0]):round((float(r[3])+float(r[4]))/2,2) for r in rows_ if float(r[13])>-99}
json.dump(cet,open(f"{S}/cetlong.json","w"))
s=pd.Series(cet); print('CET Mar-Apr: 1659-1900 mean',s.loc[:1900].mean().round(2),' 1961-90',s.loc[1961:1990].mean().round(2),' 2014-25',s.loc[2014:2025].mean().round(2),' rank of 2014-25 years in top 30:',int(s.rank(ascending=False).loc[2014:2025].le(30).sum()))
print('dens kb',os.path.getsize(f"{S}/dens.json")//1024,'flowers',len(fl))
