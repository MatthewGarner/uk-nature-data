"""Cut the flowers, fungi, birds and butterflies of the paper wood out of the old plates and pack them into one picture for each part of the year (METHODS, section WD).
Usage: cut_wood.py PLATES_DIR site OUT_DIR OUT_JSON
  PLATES_DIR holds <name>.jpg, 1500 px wide, from iiif.archive.org: the item is in site/ill/_sources.json and the image number in PLATE below.
Subjects without an image number use the site's own copy in site/ill. Outlines were traced by eye; the tidying is the same as in cut_plates.py."""
import sys, os, json, numpy as np, cv2
from cut_plates import E3, tidy
R = lambda k, p: [(x / k, y / k) for x, y in p]
# name: (image number or None, crop, longest side on the sheet, how, outline). 'key' separates ink from plain paper; 'trace' trusts the outline
PLATE = {
 'snowdrop': (710, (0,50,1250,1850), 520, 'key', [(80,110),(470,110),(585,300),(590,500),(545,760),(520,1000),(500,1380),(430,1380),(345,1150),(322,1000),(200,700),(105,390),(70,340)]),
 'celandine': (333, (250,250,1250,1500), 460, 'key', [(60,120),(970,120),(970,1130),(710,1130),(690,1000),(560,985),(520,1010),(440,1010),(420,960),(340,1080),(60,1080)]),
 'primrose': (None, (20,80,450,760), 460, 'key', [(0,0),(430,0),(430,610),(0,610)]),
 'anemone': (302, (250,300,1200,1850), 560, 'key', [(260,180),(650,180),(650,430),(520,480),(500,600),(950,610),(950,800),(850,920),(660,1130),(530,1100),(520,1330),(530,1500),(440,1500),(440,1130),(230,1130),(180,900),(0,960),(0,650),(250,590),(440,700),(470,480),(270,420)]),
 'bluebell': (539, (200,120,1250,2150), 640, 'key', [(0,0),(1050,0),(1050,1500),(640,1655),(520,1655),(0,1600)]),
 'cuckooflower': (412, (150,100,1300,2000), 560, 'key', [(740,190),(1140,190),(1140,520),(1060,560),(1020,900),(1050,1080),(1130,1300),(1120,1400),(1000,1500),(960,1640),(950,1850),(890,1850),(900,1660),(850,1480),(930,1300),(945,960),(860,830),(700,580),(675,480)]),
 'oak': (201, None, 330, 'trace', None),
 'elfcup': (None, (30,60,560,440), 400, 'key', [(0,0),(530,0),(530,380),(150,380),(60,270),(0,250)]),
 'velvet': (None, (0,60,560,360), 400, 'key', [(110,60),(560,0),(560,230),(0,300),(0,190)]),
 'dryad': (None, (0,80,560,400), 400, 'key', None),
 'beefsteak': (None, (0,60,560,480), 380, 'key', None),
 'pennybun': (None, (0,0,560,560), 380, 'key', [(0,0),(560,0),(560,300),(400,560),(180,560),(180,320),(0,300)]),
 'flyagaric': (None, (60,20,500,560), 420, 'trace', [(93,140),(97,100),(125,55),(170,30),(220,24),(270,32),(315,60),(345,110),(349,150),(330,172),(280,180),(246,182),(246,370),(275,400),(278,450),(255,490),(220,508),(185,490),(160,450),(162,400),(188,370),(190,182),(130,172),(100,158)]),
 'amethyst': (None, (40,40,560,520), 420, 'key', None),
 'blackcap': (185, (660,560,1260,1300), 440, 'trace', [(87,113),(145,118),(165,102),(190,94),(225,98),(255,118),(270,145),(277,185),(285,225),(330,275),(370,320),(400,365),(425,410),(445,460),(455,510),(462,560),(466,620),(475,690),(478,735),(445,735),(435,680),(425,620),(400,560),(370,530),(335,545),(325,565),(290,570),(280,545),(250,520),(248,500),(215,460),(185,420),(160,370),(152,320),(155,270),(165,220),(150,185),(143,160),(88,142),(90,134),(148,148),(135,130),(88,119)]),
 'willow-warbler': (139, (420,480,1120,1060), 440, 'trace', R(.943, [(54,107),(110,97),(125,75),(150,67),(180,70),(205,82),(225,110),(245,138),(290,152),(350,158),(410,175),(450,185),(500,182),(570,178),(635,170),(645,180),(655,200),(600,210),(520,228),(480,240),(500,268),(495,278),(440,270),(420,280),(400,300),(385,320),(370,330),(345,310),(300,305),(240,280),(190,250),(160,215),(140,180),(130,140),(110,122)])),
 'cuckoo': (56, (200,780,1420,2060), 520, 'trace', R(.541, [(470,115),(500,95),(525,98),(550,115),(570,137),(590,143),(604,161),(560,158),(535,175),(515,200),(495,235),(480,265),(450,290),(420,315),(385,340),(370,355),(375,378),(345,382),(330,360),(290,355),(250,370),(240,400),(215,440),(180,490),(150,540),(125,575),(100,598),(50,610),(28,603),(35,570),(75,500),(130,430),(185,370),(215,345),(150,362),(90,372),(50,384),(45,372),(50,358),(100,325),(180,285),(240,235),(270,200),(320,165),(380,140),(430,130)])),
 'redwing': (487, (200,880,1100,1500), 460, 'trace', R(.733, [(592,80),(545,72),(530,55),(500,40),(470,37),(430,48),(405,70),(385,110),(350,135),(300,155),(255,180),(210,200),(205,235),(160,265),(70,318),(110,325),(150,318),(150,335),(130,360),(100,415),(110,428),(160,400),(220,372),(300,375),(360,378),(420,365),(460,330),(490,280),(505,230),(512,180),(520,140),(530,110),(545,92)])),
 'brambling': (421, (480,100,1360,860), 440, 'trace', R(.75, [(83,102),(125,78),(135,55),(160,43),(195,42),(220,55),(240,85),(250,115),(290,140),(340,165),(380,195),(400,235),(430,275),(480,320),(540,365),(600,395),(645,408),(640,420),(610,430),(618,470),(605,478),(560,440),(520,405),(485,385),(480,410),(440,395),(410,378),(370,376),(320,370),(280,355),(255,325),(235,280),(230,245),(210,218),(185,215),(170,200),(155,160),(145,130),(120,105)])),
 'brimstone': (None, None, 330, 'key', None), 'speckled-wood': (None, None, 330, 'key', None), 'silver-washed': (None, None, 330, 'key', None),
}
FILE = {'celandine': 'lesser-celandine', 'anemone': 'wood-anemone', 'elfcup': 'scarlet-elfcup', 'velvet': 'velvet-shank', 'dryad': 'dryad-s-saddle', 'beefsteak': 'beefsteak-fungus', 'pennybun': 'penny-bun', 'flyagaric': 'fly-agaric', 'amethyst': 'amethyst-deceiver', 'silver-washed': 'silver-washed-fritillary'}
OAK = [(265,240),(310,250),(400,300),(410,330),(490,290),(510,320),(590,300),(620,400),(600,560),(720,535),(770,560),(750,610),(765,700),(740,760),(660,830),(640,890),(760,850),(800,900),(790,950),(720,1010),(640,1030),(700,1100),(690,1180),(610,1230),(590,1250),(555,1250),(500,1100),(430,920),(400,900),(300,900),(170,800),(165,760),(190,730),(270,700),(200,640),(170,540),(190,500),(260,510),(170,400),(180,370),(240,350),(270,330)]
PLATE['oak'] = (90, (550,250,1450,1500), 330, 'trace', OAK)

def key(im, inside):                                             # ink = clearly unlike the plain paper round it; closed outlines are filled in
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); bg = np.median(np.concatenate([lab[:6].reshape(-1, 3), lab[-6:].reshape(-1, 3), lab[:, :6].reshape(-1, 3), lab[:, -6:].reshape(-1, 3)]), 0)
    s = max(im.shape[:2]) / 1500; d = np.sqrt((((lab - bg) * [.8, 1.6, 1.6]) ** 2).sum(2)); m = ((d > 17) & (inside > 0)).astype(np.uint8) * 255
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, E3(max(2, round(5 * s)))); cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m[:] = 0; cv2.drawContours(m, cs, -1, 255, -1); return cv2.morphologyEx(m, cv2.MORPH_OPEN, E3(max(1, round(3 * s))))
def finish(im, ink, side):                                       # cream scissor margin, then down to size
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink); big = st[1:, 4].max(); ink = np.where(np.isin(lab, [i for i in range(1, n) if st[i, 4] > big * .12]), 255, 0).astype(np.uint8)
    x, y, w, h = cv2.boundingRect(ink); mar = max(2, round(max(w, h) / side * 6)); pad = mar * 3
    im = cv2.copyMakeBorder(im, pad, pad, pad, pad, cv2.BORDER_REPLICATE); ink = cv2.copyMakeBorder(ink, pad, pad, pad, pad, cv2.BORDER_CONSTANT)
    paper = np.where(cv2.GaussianBlur(cv2.dilate(ink, E3(mar)), (0, 0), mar * .5) > 127, 255, 0).astype(np.uint8); a = cv2.GaussianBlur(ink, (0, 0), 1)[..., None] / 255.0
    out = np.dstack([im * a + np.array([208, 228, 238]) * (1 - a), cv2.GaussianBlur(paper, (0, 0), .8)]).astype(np.uint8); x, y, w, h = cv2.boundingRect(paper); out = out[y:y+h, x:x+w]
    k = side * .9 / max(w, h); out = cv2.resize(out, (round(w * k), round(h * k)), interpolation=cv2.INTER_AREA); out[..., :3][out[..., 3] == 0] = (208, 228, 238); return out
GROUPS = dict(autumn=['pennybun', 'flyagaric', 'amethyst'], always=['oak', 'robin', 'lichen'], winter=['snowdrop', 'elfcup', 'velvet', 'redwing', 'brambling'], spring=['celandine', 'primrose', 'anemone', 'bluebell', 'cuckooflower', 'brimstone'], birds=['chiffchaff', 'willow-warbler', 'blackcap', 'cuckoo'], summer=['speckled-wood', 'silver-washed', 'dryad', 'beefsteak'])
SPOT = dict(always=(976, 0))                                    # beside the autumn picture
if __name__ == '__main__':
    IN, SITE, OUT, JS = sys.argv[1:5]; cut = {}
    for k, (n, crop, side, how, pts) in PLATE.items():
        im = cv2.imread(f'{IN}/{k}.jpg' if n else f'{SITE}/ill/{FILE.get(k, k)}.jpg'); x0, y0, x1, y1 = crop or (0, 0, im.shape[1], im.shape[0]); im = im[y0:y1, x0:x1].copy(); inside = np.full(im.shape[:2], 255, np.uint8)
        if pts: inside[:] = 0; cv2.fillPoly(inside, [np.int32(np.array(pts))], 255)
        cut[k] = finish(im, key(im, inside) if how == 'key' else tidy(im, inside, 5), side)
    b = cut['bluebell']; h, w = b.shape[:2]; c = b[..., :3].astype(np.float32); lab = cv2.cvtColor(b[..., :3], cv2.COLOR_BGR2LAB).astype(np.float32); part = np.zeros((h, w), np.float32); part[:int(h * .29), int(w * .31):] = 1
    bell = cv2.GaussianBlur(part * np.clip((236 - lab[..., 0]) / 25, 0, 1) * np.clip((lab[..., 1] - 124) / 5, 0, 1), (0, 0), 1)[..., None]
    b[..., :3] = (c * (1 - bell) + (c * .55 + c.mean(2, keepdims=True) * .45) * np.array([1.12, .70, .78]) * bell).clip(0, 255)   # the plate's bells have faded: bring them back towards blue
    def small(path, side): i = cv2.imread(path, cv2.IMREAD_UNCHANGED); s = side / max(i.shape[:2]); return cv2.resize(i, (round(i.shape[1] * s), round(i.shape[0] * s)), interpolation=cv2.INTER_AREA)
    cut['chiffchaff'] = small(f'{SITE}/3d/cut/chiffchaff.webp', 440); cut['lichen'] = small(f'{SITE}/3d/cut/parmotrema.webp', 300); cut['robin'] = small(f'{SITE}/ill/robin-cut.png', 440)
    # one picture for each part of the year, so that only what is out now has to arrive first. They share one 2048-pixel sheet on the device
    S, T = 2048, 2176; at = {}; files = {}; top = 0; beside = None                      # width and height of that sheet
    for name, ks in GROUPS.items():
        x = y = 8; row = 0; put = {}; wide = 0
        for k in sorted(ks, key=lambda k: -cut[k].shape[0]):
            h, w = cut[k].shape[:2]
            if x + w + 8 > S: x = 8; y += row + 8; row = 0
            put[k] = (x, y); x += w + 8; row = max(row, h); wide = max(wide, x)
        high = y + row + 8; wide += -wide % 4; high += -high % 4; pic = np.zeros((high, wide, 4), np.uint8); pic[..., :3] = (208, 228, 238)
        ox, oy = SPOT.get(name) or (0, top); top = max(top, oy + high)
        for k, (x, y) in put.items(): h, w = cut[k].shape[:2]; pic[y:y+h, x:x+w] = cut[k]; at[k] = [round((ox + x) / S, 5), round(1 - (oy + y + h) / T, 5), round(w / S, 5), round(h / T, 5)]
        cv2.imwrite(f'{OUT}/wood-{name}.webp', pic, [cv2.IMWRITE_WEBP_QUALITY, 74]); files[name] = dict(x=ox, y=T - oy - high, has=list(put)); print(name, pic.shape, os.path.getsize(f'{OUT}/wood-{name}.webp'))
    assert top <= T, top; json.dump(dict(at=at, files=files, size=[S, T]), open(JS, 'w'))
