"""Body-shape traits for the site's birds from AVONET (Tobias et al. 2022, CC-BY 4.0), BirdLife taxonomy sheet.
Usage: avonet.py av1.xlsx OUT.json"""
import pandas as pd, json, sys
exec(open(__file__.replace('avonet.py','audio_species.py')).read())
a=pd.read_excel(sys.argv[1],sheet_name='AVONET1_BirdLife')
alias={'Thinornis dubius':'Charadrius dubius','Nannus troglodytes':'Troglodytes troglodytes','Sylvia atricapilla':'Sylvia atricapilla','Saxicola rubicola':'Saxicola torquatus','Poecile montanus':'Poecile montanus','Crex crex':'Crex crex'}
cols=['Beak.Length_Culmen','Beak.Depth','Tarsus.Length','Wing.Length','Hand-Wing.Index','Tail.Length','Mass','Habitat','Migration','Trophic.Niche','Primary.Lifestyle']
out={};miss=[]
for slug,lat in SP.items():
    r=a[a.Species1==alias.get(lat,lat)]
    if not len(r): miss.append(lat); continue
    r=r.iloc[0]; out[slug]={'latin':lat,**{c:(None if pd.isna(r[c]) else (float(r[c]) if not isinstance(r[c],str) else r[c])) for c in cols}}
print('missing',miss); json.dump(out,open(sys.argv[2],'w'),indent=0)
for k in ['swift','swallow','wren','cuckoo','blue-tit','curlew','buzzard','starling']:
    if k in out: print(k,{c:out[k][c] for c in ['Mass','Hand-Wing.Index','Tail.Length','Wing.Length','Migration','Primary.Lifestyle']})
