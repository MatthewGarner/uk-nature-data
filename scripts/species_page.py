"""Data for the one-screen page for each bird (section SP in METHODS.md).
Usage: species_page.py WILD_BIRDS.json SITE_DIR
  WILD_BIRDS.json: Defra "Wild bird populations in the UK and England, 1970 to 2025" .ods (OGL v3)
                   unpacked with scripts/ods_json.py; worksheet 3 is used.
Writes SITE_DIR/spp.json (long-run UK trend per bird) and SITE_DIR/ink/<slug>.json (song drawn in ink)."""
import json, sys, os, subprocess, numpy as np
W, SITE = sys.argv[1], sys.argv[2]
names = json.load(open(f'{SITE}/names.json'))
rows = json.load(open(W))['3']
hdr = rows[4]; assert hdr[3] == 'Common name' and hdr[8] == 'Percentage change', hdr
lt = {}
for r in rows[5:]:
    # breeding trends only: the 'All species' rows. Other groups repeat them, except 'Wintering waterbirds',
    # which are winter counts (WeBS) of different birds, e.g. Lapwing +80% in winter but -72% as a breeder.
    if len(r) < 11 or r[0] != 'UK' or r[1] != 'All species' or r[2] != 'All' or r[5] != 'Long term': continue
    assert r[3].lower() not in lt, r[3]
    lt[r[3].lower()] = [int(r[6]), int(r[7]), round(float(r[8]), 1), r[10]]
out = {}
for k, v in names.items():
    t = lt.get(v['name'].lower())
    if t: out[k] = {'lt': t}
json.dump(out, open(f'{SITE}/spp.json', 'w'), separators=(',', ':'))
print(len(out), 'of', len(names), 'birds have a long-run trend')

# song ink: same recipe as spectro.py, coarser so each file is ~2 KB
SR, N, HOP = 22050, 512, 256
# 24 log-spaced bands from 1 to 10 kHz: below 1 kHz most field clips are dominated by wind, traffic and handling
# noise that rises and falls like song. The few birds that sing below 1 kHz are drawn over 250 Hz to 4 kHz instead.
LOW = {'woodpigeon', 'collared-dove', 'turtle-dove', 'cuckoo', 'rook'}
os.makedirs(f'{SITE}/ink', exist_ok=True)
for k in names:
    f = f'{SITE}/audio/{k}.mp3'
    if not os.path.exists(f): continue
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    x = np.frombuffer(pcm, dtype=np.int16).astype(float) / 32768
    x = x[:SR * 10]                                # first 10 s (the clip the page plays)
    lo_hz, hi_hz = (250, 4000) if k in LOW else (1000, 10000)
    FB = np.geomspace(lo_hz, hi_hz, 25)
    win = np.hanning(N); fr = np.array([x[i:i + N] * win for i in range(0, len(x) - N, HOP)])
    S = np.abs(np.fft.rfft(fr, axis=1)) ** 2; fq = np.fft.rfftfreq(N, 1 / SR)
    B = np.stack([S[:, (fq >= FB[j]) & (fq < FB[j + 1])].sum(axis=1) for j in range(24)], axis=1)
    T = B.shape[0] // 6 * 6; B = B[:T].reshape(T // 6, 6, 24).max(axis=1)   # ~70 ms columns, loudest frame kept so short notes survive
    L = 10 * np.log10(B + 1e-12)
    Z = L - np.percentile(L, 15, axis=0)           # rise above each band's quiet level (wind, traffic, hum sit low and steady; 15th percentile so continuous song is kept)
    Z = np.minimum(Z, L - (L.max() - 40))          # and ignore anything more than 40 dB below the loudest moment
    q = np.clip(np.floor((Z - 4) / 4), 0, 4).astype(int)   # ink weight: 0 below 8 dB, 1 for 8-12, 2 for 12-16, 3 for 16-20, 4 for 20 dB and up
    for c in [0, 1, 2, -3, -2, -1]:                # clip start/end clicks: a lit column in the first or last ~0.2 s is dropped if it covers most bands
        if (q[c] > 0).mean() >= 0.6: q[c] = 0
    json.dump({'t': round(T * HOP / SR, 2), 'b': 24, 'hz': [lo_hz, hi_hz], 'q': ''.join(''.join(map(str, c)) for c in q)}, open(f'{SITE}/ink/{k}.json', 'w'), separators=(',', ':'))
print('ink files:', len(os.listdir(f'{SITE}/ink')))
