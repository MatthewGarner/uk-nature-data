import pandas as pd, sys
f=sys.argv[1]; out=sys.argv[2]
x=pd.ExcelFile(f); rows=[]
for sh,country in [('1-uk-bbs-trends-2025','UK'),('2-england-bbs-trends-2025','England'),('3-nireland-bbs-trends-2025','N Ireland'),('4-scotland-bbs-trends-2025','Scotland'),('5-wales-bbs-trends-2025','Wales')]:
    d=pd.read_excel(x,sh,header=None)
    hdr=d.iloc[5]; titles=d.iloc[4]
    starts=[i for i,v in enumerate(hdr) if str(v).strip()=='BTO species code']
    for k,s in enumerate(starts):
        # Label periods by table position, not title text: some published titles contain typos
        # (e.g. Wales 'Table 18 ... 2024 to 2024', Scotland 'Table 15 ... 2014 to 2024'). Order is fixed per the Notes sheet.
        period=[('1997 to 2024' if country=='N Ireland' else '1995 to 2024'),'2014 to 2024','2019 to 2024','2024 to 2025'][k]
        e=s
        while e<len(hdr) and str(hdr[e])!='nan': e+=1
        t=d.iloc[6:,s:e].copy()
        names=[]
        for h in hdr[s:e]:
            h=str(h).lower()
            names.append('code' if 'code' in h else 'species' if h=='species' else 'bocc' if 'bocc' in h else 'sample' if 'sample' in h else 'change' if h.startswith('change') else 'sig' if 'signif' in h else 'lcl' if 'lower' in h else 'ucl' if 'upper' in h else h)
        seen={};nn=[]
        for n in names:
            seen[n]=seen.get(n,0)+1; nn.append(n if seen[n]==1 else n+str(seen[n]))
        t.columns=nn
        t=t.dropna(subset=['species']); t['country']=country; t['period']=period
        rows.append(t)
r=pd.concat(rows)
assert r.groupby(['country','period']).species.apply(lambda x:x.duplicated().sum()).max()==0, 'duplicate species within a table'
r.to_csv(out,index=False)
print(r.period.unique(), r.country.value_counts().to_dict())
p=r[(r.period.str.startswith('1995'))]
w=p.pivot_table(index='species',columns='country',values='change',aggfunc='first')
w=w.apply(pd.to_numeric,errors='coerce')
w['EngMinusScot']=w['England']-w['Scotland']
print(w.dropna(subset=['England','Scotland']).sort_values('EngMinusScot').head(12).to_string())
print(w.dropna(subset=['England','Scotland']).sort_values('EngMinusScot').tail(12).to_string())
print(w.loc[[s for s in ['Blue Tit','Wren','Robin','Blackbird','House Sparrow','Starling','Goldfinch','Greenfinch','Swift','Cuckoo','Nightingale','Turtle Dove','Willow Tit','Red Kite','Buzzard','Little Egret','Wood Pigeon','Woodpigeon','Chiffchaff','Blackcap','Willow Warbler'] if s in w.index]].to_string())
