import json,urllib.request,urllib.parse,urllib.error,sys,time,hashlib,os
UA={'User-Agent':'LivingGridPrototype/0.1 (research prototype; https://claude.ai)'}
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True)
def get(u):
    for k in range(4):
        try:
            time.sleep(6); return urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read()
        except urllib.error.HTTPError as e:
            print('  http',e.code,flush=True)
            if e.code==404: return None
            time.sleep(60)
    return None
def thumb(fn,w=500):
    fn=fn.replace(' ','_');h=hashlib.md5(fn.encode()).hexdigest()
    return f"https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{urllib.parse.quote(fn)}/{w}px-{urllib.parse.quote(fn)}"
plants={"corn-buttercup":"Ranunculus arvensis","shepherd-s-needle":"Scandix pecten-veneris","darnel":"Lolium temulentum","annual-knawel":"Scleranthus annuus","white-horehound":"Marrubium vulgare","corncockle":"Agrostemma githago","danish-scurvygrass":"Cochlearia danica","small-leaved-lime":"Tilia cordata","himalayan-balsam":"Impatiens glandulifera","spanish-hybrid-bluebells":"Scilla hispanica"}
log={}
for slug,lat in plants.items():
    fn=f"Illustration {lat}0.jpg"; b=get(thumb(fn))
    print(slug,fn,'ok' if b else 'miss',flush=True)
    if b: open(f"{OUT}/{slug}.jpg",'wb').write(b); log[slug]=fn
birds={"red-kite":"Red Kite","cetti-s-warbler":"Cetti's Warbler","little-egret":"Little Egret","avocet":"Avocet","marsh-harrier":"Marsh Harrier","dartford-warbler":"Dartford Warbler","buzzard":"Buzzard","nuthatch":"Nuthatch","blue-tit":"Blue Titmouse","wren":"Wren","cuckoo":"Cuckoo","wood-warbler":"Wood Warbler","nightingale":"Nightingale","turtle-dove":"Turtle Dove","willow-tit":"Marsh Titmouse","corn-bunting":"Common Bunting","corncrake":"Land Rail","hawfinch":"Hawfinch","red-backed-shrike":"Red-backed Shrike"}
for slug,name in birds.items():
    q=f'"Birds of Great Britain" Gould {name}'
    r=get('https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(dict(action='query',list='search',srnamespace=6,srsearch=q,srlimit=8,format='json')))
    if not r: print(slug,'search fail');continue
    hits=[x['title'][5:] for x in json.loads(r)['query']['search'] if x['title'].lower().endswith(('.jpg','.jpeg','.png'))]
    print(slug,'|',hits[:4],flush=True)
    if hits:
        b=get(thumb(hits[0]))
        if b: open(f"{OUT}/{slug}.jpg",'wb').write(b); log[slug]=hits[0]
json.dump(log,open(f"{OUT}/_sources.json","w"),indent=1)
print('done')
