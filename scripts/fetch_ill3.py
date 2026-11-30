"""Public-domain natural-history plates from Wikimedia Commons, one API call per species (fewer requests under rate limits).
Search: "<Latin>" plus any of the named 19th/early-20th-century illustrators; results ranked by illustrator preference.
Usage: fetch_ill3.py TARGETS.json OUTDIR      Then every image is checked by eye; rejects listed in OUTDIR/_reject.txt."""
import json,urllib.request,urllib.parse,urllib.error,sys,time,os,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
UA={'User-Agent':'NatureDataResearch/0.1 (https://claude.ai; non-commercial prototype)'}
T=json.load(open(sys.argv[1]));OUT=sys.argv[2];os.makedirs(OUT,exist_ok=True)
def get(u):
    for k in range(40):
        try: time.sleep(4); return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code==404: return None
            ra=int(e.headers.get('Retry-After') or 10); time.sleep(min(ra,120)+3)
        except Exception as e: print('  err',e,flush=True); time.sleep(10)
    print('  gave up',flush=True)
from fetch_ill2_bl import BL
BIRD=['Naumann','Gould','Dresser','Keulemans','Lilford','Wright','Frohawk','Thorburn']
PLANT=['Thomé','Lindman','Sturm','Sowerby','Curtis','Köhler','Reichenbach']
slug=lambda s:re.sub(r'-+$','',re.sub(r'[^a-z]+','-',s.lower()))
src=json.load(open(f'{OUT}/_sources.json')) if os.path.exists(f'{OUT}/_sources.json') else {}
BL.update(T.get('extra_birds',{}))
jobs=[(n,BL[n],'bird') for n in dict.fromkeys(T['birds'])]+[(v,l,'plant') for v,l in T['plants'].items()]
for name,lat,kind in jobs:
    sl=slug(name)
    if sl in src: continue
    ill=BIRD if kind=='bird' else PLANT
    q=f'"{lat}" '+' OR '.join(ill)
    r=get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',generator='search',gsrnamespace=6,gsrsearch=q,gsrlimit=20,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth=330,format='json')))
    if not r: print(sl,'search fail',flush=True);continue
    pages=list(json.loads(r).get('query',{}).get('pages',{}).values())
    def score(p):
        t=p['title'];meta=json.dumps(p.get('imageinfo',[{}])[0].get('extmetadata',{}))
        if lat.split()[0].lower() not in (t+meta).lower(): return 99
        for i,a in enumerate(ill):
            if a.lower() in (t+meta).lower(): return i
        return 98
    pages=sorted(pages,key=score)
    if not pages or score(pages[0])>=98: print(sl,'MISS',[p['title'] for p in pages[:3]],flush=True);continue
    p=pages[0];ii=p['imageinfo'][0];b=get(ii['thumburl'])
    if b:
        open(f'{OUT}/{sl}.jpg','wb').write(b);lic=ii.get('extmetadata',{}).get('LicenseShortName',{}).get('value','')
        src[sl]=dict(file=p['title'],page=ii.get('descriptionurl'),licence=lic,query=q,alts=[x['title'] for x in pages[1:4]])
        json.dump(src,open(f'{OUT}/_sources.json','w'),indent=1);print(sl,'OK',p['title'],lic,flush=True)
print('done')
