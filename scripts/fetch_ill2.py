"""Public-domain natural-history plates from Wikimedia Commons for every illustrated card.
Birds: Naumann, Naturgeschichte der Vögel Mitteleuropas (1896-1905), then Gould / Dresser / Keulemans. Plants: Thomé (1885),
then Lindman, Sturm, Sowerby, Curtis. Search by Latin name; first image hit kept, checked by eye afterwards.
Usage: fetch_ill2.py TARGETS.json OUTDIR"""
import json,urllib.request,urllib.parse,urllib.error,sys,time,hashlib,os,re
UA={'User-Agent':'NatureDataResearch/0.1 (https://claude.ai; non-commercial prototype)'}
T=json.load(open(sys.argv[1]));OUT=sys.argv[2];os.makedirs(OUT,exist_ok=True)
def get(u):
    for k in range(25):
        try: time.sleep(6); return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code==404: return None
            ra=int(e.headers.get('Retry-After') or 10); print('  http',e.code,'wait',ra,flush=True); time.sleep(min(ra,120)+5)
        except Exception as e: print('  err',e,flush=True); time.sleep(10)
def thumb(fn,w=330):
    fn=fn.replace(' ','_');h=hashlib.md5(fn.encode()).hexdigest()
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(fn)}/{w}px-{urllib.parse.quote(fn)}"
def search(q):
    r=get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',list='search',srnamespace=6,srsearch=q,srlimit=10,format='json')))
    return [x['title'][5:] for x in json.loads(r)['query']['search'] if x['title'].lower().endswith(('.jpg','.jpeg','.png','.tif','.tiff'))] if r else []
BL={'Little Egret':'Egretta garzetta',"Cetti's Warbler":'Cettia cetti','Red Kite':'Milvus milvus','Goshawk':'Accipiter gentilis','Avocet':'Recurvirostra avosetta','Osprey':'Pandion haliaetus',
 'Marsh Harrier':'Circus aeruginosus','Firecrest':'Regulus ignicapilla','Gadwall':'Mareca strepera','Dartford Warbler':'Sylvia undata','Short-eared Owl':'Asio flammeus','Woodcock':'Scolopax rusticola',
 'Turtle Dove':'Streptopelia turtur','Willow Tit':'Poecile montanus','Corn Bunting':'Emberiza calandra','Capercaillie':'Tetrao urogallus','Corncrake':'Crex crex','Hawfinch':'Coccothraustes coccothraustes',
 'Cirl Bunting':'Emberiza cirlus','Red-backed Shrike':'Lanius collurio','Indian Peafowl':'Pavo cristatus','Black Swan':'Cygnus atratus','Mandarin Duck':'Aix galericulata','Egyptian Goose':'Alopochen aegyptiaca',
 'Ruddy Duck':'Oxyura jamaicensis','Blackcap':'Sylvia atricapilla','Chiffchaff':'Phylloscopus collybita','Stonechat':'Saxicola rubicola'}
slug=lambda s:re.sub(r'-+$','',re.sub(r'[^a-z]+','-',s.lower()))
src=json.load(open(f'{OUT}/_sources.json')) if os.path.exists(f'{OUT}/_sources.json') else {}
BL.update(T.get('extra_birds',{}))
jobs=[(n,BL[n],'bird') for n in dict.fromkeys(T['birds'])]+[(v,l,'plant') for v,l in T['plants'].items()]
for name,lat,kind in jobs:
    sl=slug(name)
    if sl in src: continue
    qs=[f'"{lat}" Naumann',f'"{lat}" Gould',f'"{lat}" Dresser',f'"{lat}" Keulemans',f'"{name}" Gould birds'] if kind=='bird' else [f'"Illustration {lat}"',f'"{lat}" Lindman',f'"{lat}" Sturm',f'"{lat}" Sowerby',f'"{lat}" Curtis']
    got=None
    for q in qs:
        h=search(q)
        h=[x for x in h if lat.split()[0].lower() in x.lower() or name.split()[-1].lower() in x.lower()]
        if h: got=(q,h[0]);break
    if not got: print(sl,'MISS',flush=True);continue
    b=get(thumb(got[1]))
    if b: open(f'{OUT}/{sl}.jpg','wb').write(b);src[sl]={'file':got[1],'query':got[0],'page':'https://commons.wikimedia.org/wiki/File:'+urllib.parse.quote(got[1].replace(' ','_'))};print(sl,'ok',got[1],flush=True)
    json.dump(src,open(f'{OUT}/_sources.json','w'),indent=1)
print('done',len(src))
