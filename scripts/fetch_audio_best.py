"""Pick the cleanest open recording per species. For each species: up to 8 candidate clips (iNaturalist research grade,
open licence, most-voted first; UK, topped up from Europe if fewer than 4), each processed as in fetch_audio_inat.py,
scored with audio_snr.snr (song level above background), best kept. Usage: fetch_audio_best.py OUTDIR"""
import json,urllib.request,urllib.parse,time,os,sys,subprocess,shutil
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from audio_snr import snr
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); TMP=OUT+'/_cand'; os.makedirs(TMP,exist_ok=True); UA={'User-Agent':'nature-data-research/0.1'}
def get(u,binary=False):
    for k in range(4):
        try:
            time.sleep(1.1); r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read(); return r if binary else json.loads(r)
        except Exception as e: print('  retry',getattr(e,'code',e),flush=True); time.sleep(10*(k+1))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'audio_species.py')).read())
FILT='highpass=f=250,loudnorm=I=-20:TP=-2,silenceremove=start_periods=1:start_threshold=-45dB,afade=t=out:st=11:d=1.5'
def dur(p):
    d=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p],capture_output=True,text=True).stdout.strip()
    try: return float(d)
    except: return 0
cred=json.load(open(f"{OUT}/_credits.json")) if os.path.exists(f"{OUT}/_credits.json") else {}
for slug,lat in SP.items():
    if slug in cred: continue
    cands=[]
    for place in (6857,97391):
        if len(cands)>=4: break
        r=get('https://api.inaturalist.org/v1/observations?'+urllib.parse.urlencode(dict(taxon_name=lat,sounds='true',quality_grade='research',place_id=place,per_page=20,order_by='votes',
              sound_license='cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa')))
        for o in (r or {}).get('results',[]):
            if not o.get('taxon',{}).get('name','').startswith(lat) or any(c[2]==o['id'] for c in cands): continue
            s=next((s for s in o.get('sounds',[]) if s.get('file_url') and s.get('license_code')),None)
            if s: cands.append((place,s,o['id']))
            if len(cands)>=8: break
    best=None
    for j,(place,s,oid) in enumerate(cands):
        raw=get(s['file_url'],binary=True)
        if not raw: continue
        t=f"{TMP}/raw"; open(t,'wb').write(raw); out=f"{TMP}/{j}.mp3"
        if dur(t)<4: continue
        rc=subprocess.run(['ffmpeg','-y','-loglevel','error','-i',t,'-af',FILT,'-t','12.5','-ac','1','-ar','22050','-b:a','64k',out]).returncode
        if rc or dur(out)<3: continue
        v=snr(out)
        if v is None: continue
        if best is None or v>best[0]: best=(v,out,place,s,oid)
    if best:
        v,out,place,s,oid=best; shutil.copy(out,f"{OUT}/{slug}.mp3")
        cred[slug]=dict(latin=lat,licence=s['license_code'],attribution=s.get('attribution'),url=f"https://www.inaturalist.org/observations/{oid}",place=place,snr=round(v,1),candidates=len(cands))
        print(slug,'ok',round(v,1),'from',len(cands),flush=True)
    else: print(slug,'none',flush=True)
    json.dump(cred,open(f"{OUT}/_credits.json","w"),indent=1)
shutil.rmtree(TMP,ignore_errors=True); print('done',len(cred))
