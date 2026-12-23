"""Replace clips with recordings picked by looking at the spectrograms of 14 candidates per species (METHODS A4).
Usage: fetch_audio_picked.py SITE_DIR. Each row: iNaturalist observation, start (s), low cut, high cut (Hz).
Then rerun the ink part of species_page.py for these species."""
import json, os, subprocess, sys, tempfile, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from audio_tones import tones
from audio_snr import snr
SITE = sys.argv[1]; UA = {'User-Agent': 'nature-data-research/0.1'}
PICK = {
    'wren': (56142373, 1.5, 1500, 10500),
    'curlew': (74245668, 0, 700, 9000),
    'redstart': (274570806, 0, 1200, 10500),
    'redwing': (372729658, 0, 1200, 10500),
    'spotted-flycatcher': (126239026, 3, 2500, 10500),
    'blackbird': (357465944, 0, 1100, 9000),
    'fieldfare': (152633166, 0, 1200, 9000),
    'great-tit': (338317927, 0.5, 1500, 10000),
    'collared-dove': (202512661, 1.5, 350, 2500),
    'turtle-dove': (175101353, 0, 380, 2500),
    'stonechat': (151602616, 0, 1500, 10500),
}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
cred = json.load(open(f'{SITE}/credits.json'))
for k, (oid, start, lo, hi) in PICK.items():
    o = json.loads(get(f'https://api.inaturalist.org/v1/observations/{oid}'))['results'][0]
    s = next(s for s in o['sounds'] if s.get('file_url') and s.get('license_code'))
    assert 'nd' not in s['license_code'].split('-'), k      # the clip is cut and filtered, so no-derivatives is out
    with tempfile.NamedTemporaryFile() as t:
        t.write(get(s['file_url'])); t.flush()
        base = f'highpass=f={lo},highpass=f={lo},lowpass=f={hi},silenceremove=start_periods=1:start_threshold=-60dB,atrim=start={start}:duration=12.5,asetpts=PTS-STARTPTS'
        w = t.name + '.wav'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-ac', '1', '-ar', '22050', '-af', base, w], check=True)
        d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w], capture_output=True, text=True).stdout)
        out = f'{SITE}/audio/{k}.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-af', f'loudnorm=I=-20:TP=-2,afade=t=in:d=0.15,afade=t=out:st={max(0, d - 1):.2f}:d=1', '-ac', '1', '-ar', '22050', '-b:a', '64k', out], check=True)
        os.remove(w)
    n = len(tones(out)); assert n < 6, (k, 'level tones', n)
    cred[k].update(licence=s['license_code'], attribution=s['attribution'], url=f'https://www.inaturalist.org/observations/{oid}', snr=round(snr(out), 1), candidates=14)
    cred[k]['place'] = 6857 if 6857 in o.get('place_ids', []) else 97391
    print(k, 'UK' if cred[k]['place'] == 6857 else 'Europe', s['license_code'], round(d, 1), 's', n, 'tones', flush=True); time.sleep(1)
json.dump(cred, open(f'{SITE}/credits.json', 'w'), indent=1, ensure_ascii=False)
