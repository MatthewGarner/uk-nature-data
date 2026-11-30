"""Slug -> display name / atlas & density availability for the sketchbook. Usage: names.py SKETCHDIR"""
import json,sys,os
D=sys.argv[1]; exec(open(os.path.join(os.path.dirname(__file__),'audio_species.py')).read())
B={o['s'] for o in json.load(open(f'{D}/birds.json'))}; DN=set(json.load(open(f'{D}/dens.json'))['spp'])
FIX={'cettis-warbler':"Cetti's Warbler"}
out={}
for s,lat in SP.items():
    n=FIX.get(s) or ' '.join(w.capitalize() for w in s.split('-'))
    out[s]=dict(name=n,latin=lat,atlas=n in B,dens=n in DN)
miss=[s for s,v in out.items() if not v['atlas']]; print('not in atlas:',miss)
json.dump(out,open(f'{D}/names.json','w'))
