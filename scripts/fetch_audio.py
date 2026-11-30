"""Fetch one openly licensed song/call recording per species from Wikimedia Commons, trim to a short clip.
Usage: fetch_audio.py OUTDIR. Writes OUTDIR/<slug>.mp3 and OUTDIR/_credits.json (title, author, licence, source URL)."""
import json,urllib.request,urllib.parse,time,os,sys,subprocess,re
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); UA={'User-Agent':'nature-data-research/0.1 (non-commercial research prototype)'}
API='https://commons.wikimedia.org/w/api.php?'
def get(u,binary=False):
    for k in range(5):
        try:
            time.sleep(2); r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read(); return r if binary else json.loads(r)
        except Exception as e: print('  retry',getattr(e,'code',e),flush=True); time.sleep(20*(k+1))
SP={"blue-tit":"Cyanistes caeruleus","wren":"Troglodytes troglodytes","robin":"Erithacus rubecula","blackbird":"Turdus merula","song-thrush":"Turdus philomelos",
"chaffinch":"Fringilla coelebs","great-tit":"Parus major","chiffchaff":"Phylloscopus collybita","blackcap":"Sylvia atricapilla","willow-warbler":"Phylloscopus trochilus",
"skylark":"Alauda arvensis","yellowhammer":"Emberiza citrinella","cuckoo":"Cuculus canorus","swift":"Apus apus","swallow":"Hirundo rustica","house-martin":"Delichon urbicum",
"turtle-dove":"Streptopelia turtur","corn-bunting":"Emberiza calandra","nightingale":"Luscinia megarhynchos","curlew":"Numenius arquata","lapwing":"Vanellus vanellus",
"collared-dove":"Streptopelia decaocto","woodpigeon":"Columba palumbus","goldfinch":"Carduelis carduelis","house-sparrow":"Passer domesticus","starling":"Sturnus vulgaris",
"redwing":"Turdus iliacus","waxwing":"Bombycilla garrulus","wood-warbler":"Phylloscopus sibilatrix","nuthatch":"Sitta europaea","buzzard":"Buteo buteo","red-kite":"Milvus milvus",
"dunnock":"Prunella modularis","sand-martin":"Riparia riparia","wheatear":"Oenanthe oenanthe","fieldfare":"Turdus pilaris","brambling":"Fringilla montifringilla","tree-sparrow":"Passer montanus",
"willow-tit":"Poecile montanus","corncrake":"Crex crex","little-egret":"Egretta garzetta","cettis-warbler":"Cettia cetti","firecrest":"Regulus ignicapilla","stonechat":"Saxicola rubicola","meadow-pipit":"Anthus pratensis","rook":"Corvus frugilegus"}
cred=json.load(open(f"{OUT}/_credits.json")) if os.path.exists(f"{OUT}/_credits.json") else {}
OK=re.compile(r'^(CC0|Public domain|CC BY(-SA)? [0-9.]+)$',re.I)
for slug,lat in SP.items():
    if slug in cred: continue
    r=get(API+urllib.parse.urlencode(dict(action='query',generator='categorymembers',gcmtitle=f'Category:Audio files of {lat}',gcmtype='file',gcmlimit=50,prop='imageinfo',iiprop='url|size|mime|extmetadata',format='json')))
    pages=list((r or {}).get('query',{}).get('pages',{}).values())
    if not pages:
        r=get(API+urllib.parse.urlencode(dict(action='query',generator='search',gsrsearch=f'"{lat}" filetype:audio',gsrnamespace=6,gsrlimit=30,prop='imageinfo',iiprop='url|size|mime|extmetadata',format='json')))
        pages=list((r or {}).get('query',{}).get('pages',{}).values())
    best=None
    for p in pages:
        ii=(p.get('imageinfo') or [{}])[0]; md=ii.get('extmetadata',{}); lic=md.get('LicenseShortName',{}).get('value','')
        if not OK.match(lic.strip()): continue
        t=p['title'].lower(); dur=ii.get('duration') or 0
        score=(3 if 'song' in t else 0)+(2 if ' xc' in t or 'xc' in t else 0)+(1 if 'call' in t else 0)-(5 if 'flight' in t and slug not in('redwing',) else 0)
        if ii.get('size',0)>25e6: continue
        if best is None or score>best[0]: best=(score,p['title'],ii,lic,re.sub('<[^>]+>','',md.get('Artist',{}).get('value','')).strip())
    if not best: print(slug,'none',flush=True); continue
    _,title,ii,lic,artist=best; raw=get(ii['url'],binary=True)
    if not raw: print(slug,'download fail'); continue
    tmp=f"{OUT}/_tmp"; open(tmp,'wb').write(raw)
    # trim: skip leading quiet, keep 14 s, mono 22.05 kHz, normalise loudness
    rc=subprocess.run(['ffmpeg','-y','-loglevel','error','-i',tmp,'-af','silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-20:TP=-2,afade=t=out:st=12.5:d=1.5','-t','14','-ac','1','-ar','22050','-b:a','64k',f"{OUT}/{slug}.mp3"]).returncode
    os.remove(tmp)
    if rc==0: cred[slug]=dict(latin=lat,title=title,author=artist,licence=lic,url=ii.get('descriptionurl',ii['url'])); print(slug,'ok',lic,title[:60],flush=True)
    json.dump(cred,open(f"{OUT}/_credits.json","w"),indent=1)
print('done',len(cred))
