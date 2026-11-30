"""One open recording per species from iNaturalist (research grade, UK first then Europe), trimmed clip + credits.
Usage: fetch_audio_inat.py OUTDIR"""
import json,urllib.request,urllib.parse,time,os,sys,subprocess
OUT=sys.argv[1]; os.makedirs(OUT,exist_ok=True); UA={'User-Agent':'nature-data-research/0.1'}
def get(u,binary=False):
    for k in range(4):
        try:
            time.sleep(1.1); r=urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60).read(); return r if binary else json.loads(r)
        except Exception as e: print('  retry',getattr(e,'code',e),flush=True); time.sleep(10*(k+1))
exec(open(os.path.join(os.path.dirname(__file__),'audio_species.py')).read())   # defines SP {slug: latin}
cred=json.load(open(f"{OUT}/_credits.json")) if os.path.exists(f"{OUT}/_credits.json") else {}
for slug,lat in SP.items():
    if slug in cred: continue
    got=False
    for place in (6857,97391):   # United Kingdom, then Europe
        r=get('https://api.inaturalist.org/v1/observations?'+urllib.parse.urlencode(dict(taxon_name=lat,sounds='true',quality_grade='research',place_id=place,per_page=12,order_by='votes',
              sound_license='cc0,cc-by,cc-by-nc,cc-by-sa,cc-by-nc-sa')))
        for o in (r or {}).get('results',[]):
            if not o.get('taxon',{}).get('name','').startswith(lat): continue
            for s in o.get('sounds',[]):
                u=s.get('file_url');
                if not u or not s.get('license_code'): continue
                raw=get(u,binary=True)
                if not raw: continue
                tmp=f"{OUT}/_tmp"; open(tmp,'wb').write(raw)
                d=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',tmp],capture_output=True,text=True).stdout.strip()
                try: d=float(d)
                except: d=0
                if d<4: os.remove(tmp); continue
                rc=subprocess.run(['ffmpeg','-y','-loglevel','error','-i',tmp,'-af','highpass=f=250,loudnorm=I=-20:TP=-2,silenceremove=start_periods=1:start_threshold=-45dB,afade=t=out:st=11:d=1.5','-t','12.5','-ac','1','-ar','22050','-b:a','64k',f"{OUT}/{slug}.mp3"]).returncode
                os.remove(tmp)
                ok=subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f"{OUT}/{slug}.mp3"],capture_output=True,text=True).stdout.strip()
                try: ok=float(ok)>=3                       # quiet recordings can be trimmed to nothing: reject and try the next
                except: ok=False
                if rc==0 and ok:
                    cred[slug]=dict(latin=lat,licence=s['license_code'],attribution=s.get('attribution'),url=f"https://www.inaturalist.org/observations/{o['id']}",place=place)
                    print(slug,'ok',s['license_code'],o['id'],flush=True); got=True; break
            if got: break
        if got: break
    if not got: print(slug,'none',flush=True)
    json.dump(cred,open(f"{OUT}/_credits.json","w"),indent=1)
print('done',len(cred))
