"""Files for "The birds around you" (METHODS AR): the sheet of bird pictures, the counts and the towns.
python3 -I scripts/around/pack.py WORK SITE        WORK holds meet.json from fit.py; the cut-out birds are in scripts/around/cut"""
import sys, os, json, numpy as np
from PIL import Image
WORK, SITE = sys.argv[1:3]; HERE = os.path.dirname(os.path.abspath(__file__)); OUT = f'{SITE}/around'; CELL, COLS = 164, 10
m = json.load(open(f'{WORK}/meet.json')); S = m['spp']; sheet = Image.new('RGBA', (COLS * CELL, -(-len(S) // COLS) * CELL)); size = []
for i, n in enumerate(S):
    a = Image.open(f'{HERE}/cut/{n.lower().replace(" ", "-")}.webp').convert('RGBA'); a.thumbnail((CELL - 4, CELL - 4), Image.LANCZOS); sheet.paste(a, (i % COLS * CELL + 2, i // COLS * CELL + 2)); size.append(a.size)
sheet.save(f'{OUT}/birds.webp', quality=80, method=6)
then, now = np.array(m['then']) / 100, np.array(m['now']) / 100; top = np.maximum(then.max(0), now.max(0)); byte = lambda a: np.round(np.sqrt(a / top) * 255).astype(np.uint8)
open(f'{OUT}/counts.bin', 'wb').write(np.array(m['at'], np.uint8).tobytes() + byte(then).tobytes() + byte(now).tobytes())        # place, then, now; one byte each, on a square root scale up to each bird's highest
at = {i: k for k, i in enumerate(m['ids'])}; towns = [(t, at[i]) for t, i in json.load(open(f'{SITE}/places.json'))['town'].items() if i in at]
json.dump(dict(spp=S, size=size, cell=CELL, cols=COLS, max=top.round(3).tolist(), n=len(at), towns=[t for t, _ in towns], town_at=[k for _, k in towns]), open(f'{OUT}/around.json', 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(S), 'birds,', len(at), 'squares,', len(towns), 'towns')
