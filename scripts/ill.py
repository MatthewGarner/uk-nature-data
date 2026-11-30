import json,urllib.request,urllib.parse,sys,time
UA={'User-Agent':'LivingGridPrototype/0.1 (research prototype)'}
def api(**p):
    p.update(format='json');u='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(p)
    for k in range(5):
        try:
            time.sleep(2.5); return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA)))
        except urllib.error.HTTPError as e:
            if e.code!=429: raise
            time.sleep(15*(k+1))
    raise SystemExit('rate limited')
qs=json.loads(sys.argv[1])
out={}
for key,q in qs.items():
    r=api(action='query',list='search',srnamespace=6,srsearch=q,srlimit=6)['query']['search']
    titles=[x['title'] for x in r if x['title'].lower().endswith(('.jpg','.jpeg','.png','.tif','.tiff'))]
    out[key]=titles[:4]
    print(key,'|',titles[:4])
json.dump(out,open(sys.argv[2],'w'),indent=1)
