"""Page-level OCR text for Internet Archive books via IIIF annotations (iiif.archive.org). Usage: ia_text.py OUTDIR id1 id2 ...
Writes OUTDIR/<id>.json = {"n": pages, "w": [[w,h],...], "t": [page text,...]}"""
import json,sys,urllib.request,time,os
from concurrent.futures import ThreadPoolExecutor
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);UA={"User-Agent":"nature-data-research/0.1"}
def get(u):
    for i in range(6):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60))
        except Exception as e: time.sleep(3*(i+1))
for id in sys.argv[2:]:
    f=f"{OUT}/{id}.json"
    if os.path.exists(f): continue
    m=get(f"https://iiif.archive.org/iiif/3/{id}/manifest.json")
    if not m: print(id,"FAIL",flush=True);continue
    it=m["items"]
    def page(k):
        a=it[k].get('annotations');d=get(a[0]['id']) if a else None
        return ' '.join(i['body']['value'] for i in (d or {}).get('items',[]) if 'value' in i.get('body',{}))
    with ThreadPoolExecutor(4) as ex: T=list(ex.map(page,range(len(it))))
    json.dump({'n':len(it),'wh':[[c['width'],c['height']] for c in it],'img':[c['items'][0]['items'][0]['body']['service'][0]['id'] for c in it],'t':T},open(f,'w'));print(id,len(it),flush=True)
