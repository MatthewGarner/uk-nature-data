"""Cut the plants and fungi of the year wheel out of their plates (site/ill), for the wheel's own ground (METHODS, section WH).
Usage: cut_wheel.py site OUT_DIR [CONTACT_SHEET.png]
Ink is told from plain paper as in cut_wood.py. The plates also show seeds, single petals and plate numbers: only the largest piece is kept.
Subjects the paper wood already has are taken from its pictures, so they look the same in both places."""
import sys, os, re, json, numpy as np, cv2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from cut_wood import finish
from cut_plates import E3
SITE, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True)
slug = lambda s: re.sub('[^a-z]+', '-', s.lower()).strip('-')
WOOD = {'snowdrop': 'snowdrop', 'lesser-celandine': 'celandine', 'primrose': 'primrose', 'wood-anemone': 'anemone', 'bluebell': 'bluebell', 'cuckooflower': 'cuckooflower', 'scarlet-elfcup': 'elfcup', 'velvet-shank': 'velvet', 'dryad-s-saddle': 'dryad', 'beefsteak-fungus': 'beefsteak', 'penny-bun': 'pennybun', 'fly-agaric': 'flyagaric', 'amethyst-deceiver': 'amethyst'}
# cut_wheel.json, for each plate: far = how unlike the paper counts as ink, holes = gaps larger than this many pixels stay open, drop = boxes with other parts of the plate, trace = an outline by eye
USE = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'cut_wheel.json')))

def ink(im, o):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); e = np.concatenate([lab[:8].reshape(-1, 3), lab[-8:].reshape(-1, 3), lab[:, :8].reshape(-1, 3), lab[:, -8:].reshape(-1, 3)]); d = np.sqrt((((lab - np.median(e, 0)) * [.8, 1.6, 1.6]) ** 2).sum(2))
    m = (cv2.GaussianBlur(d, (0, 0), .7) > o['far']).astype(np.uint8) * 255; [cv2.rectangle(m, (a, b), (c, d), 0, -1) for a, b, c, d in o['drop']]; m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, E3(o['gap'])); cs, tree = cv2.findContours(m, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    m[:] = 0; cv2.drawContours(m, [c for c, h in zip(cs, tree[0]) if h[3] < 0], -1, 255, -1)
    for c, h in zip(cs, tree[0]):
        if h[3] >= 0 and cv2.contourArea(c) > o['holes']: cv2.drawContours(m, [c], -1, 0, -1)      # real gaps between stems stay open; pale petals are filled
    n, l, st, _ = cv2.connectedComponentsWithStats(m); big = st[1:, 4].max(); return np.where(np.isin(l, [i for i in range(1, n) if st[i, 4] >= big * o['keep']]), 255, 0).astype(np.uint8)

if __name__ == '__main__':
    at = json.load(open(f'{SITE}/3d/wood.json')); S, T = at['size']; size = {}; made = []
    names = [f['v'] for g in ('flowers', 'fungi') for f in json.load(open(f'{SITE}/{g}.json'))]
    for v in names:
        k = slug(v)
        if k in WOOD:
            q = WOOD[k]; f = next(n for n, o in at['files'].items() if q in o['has']); o = at['files'][f]; im = cv2.imread(f'{SITE}/3d/cut/wood-{f}.webp', cv2.IMREAD_UNCHANGED); u, w, uw, uh = at['at'][q]
            x = round(u * S) - o['x']; h = round(uh * T); y = round((1 - w) * T) - h - (T - o['y'] - im.shape[0]); cut = im[y:y+h, x:x+round(uw * S)]
        else:
            if k not in USE or not os.path.exists(f'{SITE}/ill/{k}.jpg'): print('no picture:', k); continue
            o = {'far': 17, 'gap': 5, 'keep': 1, 'holes': 260, 'drop': [], **USE[k]}; im = cv2.imread(f'{SITE}/ill/{k}.jpg')
            if 'trace' in o: m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(o['trace'])], 255)
            else: m = ink(im, o)
            cut = finish(im, m, 620)
        cv2.imwrite(f'{OUT}/{k}.webp', cut, [cv2.IMWRITE_WEBP_QUALITY, 74]); size[k] = [cut.shape[1], cut.shape[0]]; made.append((k, cut)); print(k, cut.shape[:2], os.path.getsize(f'{OUT}/{k}.webp') // 1024, 'KB')
    json.dump(size, open(f'{OUT}/sizes.json', 'w'), separators=(',', ':'))
    if len(sys.argv) > 3:
        W = np.full((1500, 1900, 3), (120, 140, 110), np.uint8)
        for i, (k, c) in enumerate(made):
            s = min(200 / c.shape[1], 270 / c.shape[0]); c = cv2.resize(c, None, fx=s, fy=s, interpolation=cv2.INTER_AREA); X, Y = i % 9 * 210 + 5, i // 9 * 300 + 25; a = c[..., 3:] / 255; W[Y:Y+c.shape[0], X:X+c.shape[1]] = W[Y:Y+c.shape[0], X:X+c.shape[1]] * (1 - a) + c[..., :3] * a; cv2.putText(W, k, (X, Y - 5), 0, .5, (0, 0, 0), 1, cv2.LINE_AA)
        cv2.imwrite(sys.argv[3], W)
