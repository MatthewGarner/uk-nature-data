"""Pictures for the lichens, dragonflies, butterflies and moths (METHODS NG).
Each is one figure cut from a scanned plate on the Internet Archive and set on a square of the plate's own paper colour.
Plates and figures were matched to species by the printed caption, then checked by eye.
    python3 scripts/ill_new_groups.py CACHE_DIR site/ill      (then scripts/thumbs.py)
Box = x0,y0,x1,y1 as thousandths of the page WIDTH, both ways. Rotation is anticlockwise degrees, to stand sideways figures upright.
"""
import io, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageFilter
CACHE, OUT = sys.argv[1], sys.argv[2]
UA = {'User-Agent': 'nature-data-research/0.1'}
SOUTH = 'butterfliesofbri00sout', 'South, The Butterflies of the British Isles (1906)'
MOTH1 = 'mothsofbritishis01sout', 'South, The Moths of the British Isles, series 1 (1907)'
MOTH2 = 'mothsofbritishis02sou', 'South, The Moths of the British Isles, series 2 (1908)'
LUCAS = 'britishdragonfli00luca', 'Lucas, British Dragonflies (1900)'
CHARP = 'bp_4885308', 'Charpentier, Libellulinae Europaeae (1840)'
EB = lambda v, y: (f'b28775557_{v:04d}', f'Smith and Sowerby, English Botany, 1st edition, volume {v} ({y})')
# species: (book, page, box, rotation[, name printed on the plate where it differs from today's])
P = {
 # butterflies
 'Orange-tip': (SOUTH, 79, (61, 130, 494, 397), 0), 'Wood White': (SOUTH, 83, (48, 58, 424, 285), 0),
 'Brimstone': (SOUTH, 100, (227, 94, 779, 446), 0), 'Purple Emperor': (SOUTH, 105, (164, 130, 824, 615), 0),
 'Comma': (SOUTH, 117, (570, 94, 912, 597), -90), 'Small Tortoiseshell': (SOUTH, 126, (203, 115, 758, 464), 0),
 'Peacock': (SOUTH, 130, (203, 73, 770, 467), 0), 'Red Admiral': (SOUTH, 143, (182, 64, 794, 482), 0),
 'Painted Lady': (SOUTH, 147, (170, 906, 812, 1300), 0), 'Silver-washed Fritillary': (SOUTH, 152, (524, 106, 927, 703), 90),
 'High Brown Fritillary': (SOUTH, 160, (564, 130, 891, 630), 90), 'Pearl-bordered Fritillary': (SOUTH, 182, (82, 139, 494, 403), 0),
 'Small Pearl-bordered Fritillary': (SOUTH, 186, (288, 409, 694, 648), 0), 'Marsh Fritillary': (SOUTH, 199, (52, 809, 518, 1088), 0),
 'Grayling': (SOUTH, 212, (112, 430, 455, 982), 90), 'Speckled Wood': (SOUTH, 216, (294, 409, 724, 700), 0),
 'Wall': (SOUTH, 220, (58, 76, 494, 361), 0), 'Silver-studded Blue': (SOUTH, 277, (67, 58, 345, 221), 0),
 'Brown Argus': (SOUTH, 277, (58, 503, 324, 661), 0), 'Common Blue': (SOUTH, 284, (70, 67, 364, 255), 0),
 'Holly Blue': (SOUTH, 303, (42, 430, 360, 634), 0), 'Duke of Burgundy': (SOUTH, 320, (770, 1026, 978, 1328), 90),
 'Grizzled Skipper': (SOUTH, 324, (58, 64, 288, 206), 0), 'Essex Skipper': (SOUTH, 329, (33, 491, 300, 661), 0),
 # moths
 'Poplar Hawk-moth': (MOTH1, 37, (54, 84, 868, 458), 0), 'Elephant Hawk-moth': (MOTH1, 79, (126, 384, 804, 756), 0),
 'Humming-bird Hawk-moth': (MOTH1, 85, (222, 118, 692, 422), 0), 'Buff-tip': (MOTH1, 127, (154, 380, 792, 744), 0),
 'Garden Tiger': (MOTH1, 254, (128, 826, 862, 1220), 0), 'Scarlet Tiger': (MOTH1, 267, (224, 132, 742, 380), 0),
 'Jersey Tiger': (MOTH1, 267, (184, 622, 790, 930), 0), 'Cinnabar': (MOTH1, 276, (82, 146, 474, 356), 0, 'Cinnamon Moth'),
 'Pale Eggar': (MOTH1, 174, (128, 98, 450, 298), 0, 'Pale Oak Eggar'), 'Four-spotted Footman': (MOTH1, 281, (210, 1062, 758, 1268), 0),
 'Buff Footman': (MOTH1, 285, (106, 138, 436, 286), 0), 'Orange Footman': (MOTH1, 291, (122, 1062, 432, 1202), 0),
 'Garden Dart': (MOTH1, 320, (526, 490, 910, 694), 0), 'Double Dart': (MOTH1, 336, (270, 664, 736, 910), 0),
 "Archer's Dart": (MOTH1, 314, (792, 934, 952, 1310), 90), 'Large Yellow Underwing': (MOTH1, 355, (210, 284, 774, 558), 0),
 'Minor Shoulder-knot': (MOTH1, 389, (136, 770, 440, 928), 0), 'Figure of Eight': (MOTH1, 393, (94, 96, 458, 290), 0),
 'Grey Chi': (MOTH1, 438, (566, 318, 962, 514), 0), 'White-point': (MOTH1, 465, (602, 750, 936, 946), 0),
 'Pale Pinion': (MOTH2, 52, (496, 594, 914, 802), 0), 'Least Carpet': (MOTH2, 167, (688, 114, 894, 234), 0),
 'Streak': (MOTH2, 219, (112, 314, 466, 514), 0), 'Peppered Moth': (MOTH2, 441, (250, 118, 750, 388), 0),
 'Brimstone Moth': (MOTH2, 411, (104, 340, 438, 654), 0), 'Grass Emerald': (MOTH2, 148, (566, 784, 882, 1008), 0),
 'September Thorn': (MOTH2, 454, (326, 602, 678, 814), 0),
 # dragonflies
 'Common Darter': (LUCAS, 87, (170, 885, 930, 1270), 0), 'Broad-bodied Chaser': (LUCAS, 130, (235, 365, 680, 1220), -90),
 'Scarce Chaser': (LUCAS, 153, (105, 215, 975, 605), 0), 'Hairy Dragonfly': (LUCAS, 218, (170, 395, 690, 1215), -90),
 'Southern Hawker': (LUCAS, 252, (150, 280, 800, 1335), -90), 'Norfolk Hawker': (LUCAS, 269, (195, 315, 795, 1285), -90),
 'Beautiful Demoiselle': (LUCAS, 275, (150, 205, 890, 645), 0), 'Banded Demoiselle': (LUCAS, 275, (170, 880, 900, 1290), 0),
 'Large Red Damselfly': (LUCAS, 320, (0, 150, 985, 765), 0),
 'Emperor Dragonfly': (CHARP, 197, (76, 300, 822, 928), 0, 'Aeschna azurea'),
 'Black-tailed Skimmer': (CHARP, 186, (118, 138, 712, 552), 0), 'Ruddy Darter': (CHARP, 191, (55, 208, 455, 478), 0, 'Libellula nigripes'),
 'Black Darter': (CHARP, 193, (283, 200, 668, 460), 0, 'Libellula nigra'), 'Southern Migrant Hawker': (CHARP, 198, (155, 160, 752, 600), 0),
 'Common Hawker': (CHARP, 200, (100, 98, 805, 672), 0, 'Aeschna picta'), 'Golden-ringed Dragonfly': (CHARP, 206, (110, 58, 765, 605), 0, 'Aeschna lunulata'),
 'Emerald Damselfly': (CHARP, 214, (8, 135, 470, 520), 0, 'Agrion forcipula'), 'Willow Emerald Damselfly': (CHARP, 215, (12, 135, 497, 565), 0, 'Agrion leucopsallis'),
 'Southern Emerald Damselfly': (CHARP, 215, (497, 585, 882, 938), 0), 'Small Red-eyed Damselfly': (CHARP, 217, (20, 782, 386, 1098), 0),
 'Blue-tailed Damselfly': (CHARP, 218, (55, 668, 397, 998), 0, 'Agrion tuberculatum'), 'Azure Damselfly': (CHARP, 220, (22, 730, 436, 1075), 0, 'Agrion furcatum'),
 # lichens (every one is printed as Lichen + the second name, before the family was divided)
 'Tree Lungwort': (EB(8, 1799), 280, (95, 455, 840, 1645), 0, 'Lichen pulmonarius'), 'Common Orange Lichen': (EB(3, 1794), 208, (130, 300, 655, 675), 0, 'Lichen parietinus'),
 'Reindeer Lichen': (EB(3, 1794), 124, (115, 330, 695, 1040), 0, 'Lichen rangiferinus'), 'Map Lichen': (EB(4, 1795), 126, (205, 525, 640, 950), 0, 'Lichen geographicus'),
 'String-of-sausages Lichen': (EB(4, 1795), 178, (15, 225, 785, 1590), 0, 'Lichen articulatus'), 'Ricasolia virens': (EB(5, 1796), 32, (20, 440, 740, 975), 0, 'Lichen laetevirens'),
 'Parmotrema perlatum': (EB(5, 1796), 220, (55, 545, 760, 1080), 0, 'Lichen perlatus'), 'Cetraria aculeata': (EB(7, 1798), 94, (120, 600, 665, 915), 0, 'Lichen hispidus'),
 'Common Greenshield Lichen': (EB(10, 1800), 32, (125, 490, 695, 1060), 0, 'Lichen caperatus'), 'Oakmoss': (EB(12, 1801), 276, (55, 480, 800, 1170), 0, 'Lichen prunastri'),
 'Ramalina fastigiata': (EB(13, 1801), 110, (170, 295, 570, 725), 0, 'Lichen fastigiatus'), 'Pannaria rubiginosa': (EB(14, 1802), 198, (125, 440, 605, 800), 0, 'Lichen affinis'),
 'Fringed Rosette Lichen': (EB(19, 1804), 228, (110, 410, 715, 860), 0, 'Lichen tenellus'), 'Great Ciliated Lichen': (EB(19, 1804), 232, (110, 630, 710, 1110), 0, 'Lichen ciliaris'),
 'Ramalina fraxinea': (EB(25, 1807), 216, (0, 350, 805, 1235), 0, 'Lichen fraxineus'), 'Bryoria fuscescens': (EB(27, 1808), 40, (110, 430, 750, 1030), 0, 'Lichen jubatus'),
}
# corners of neighbouring figures that fall inside a box: painted over with paper (thousandths of the cut-out, after turning)
WIPE = {'Brimstone Moth': (740, 0, 1000, 450), 'Comma': (460, 0, 590, 210)}
# the books' papers differ from cream to tan; every picture is evened to this one
PAPER = (238, 229, 206)
def get(u):
    for i in range(6):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
        except Exception: time.sleep(2 * (i + 1))
    raise SystemExit('no answer from ' + u)
def page(ia, n):
    f = f'{CACHE}/{ia}_{n}.jpg'
    if not os.path.exists(f):
        m = json.loads(get(f'https://iiif.archive.org/iiif/3/{ia}/manifest.json'))
        u = m['items'][n]['items'][0]['items'][0]['body']['service'][0]['id']
        open(f, 'wb').write(get(u + '/full/1400,/0/default.jpg'))
    return Image.open(f).convert('RGB')
def cut(ia, n, box, rot, wipe=None):
    im = page(ia, n); k = im.width / 1000
    c = im.crop([max(0, round(v * k)) for v in box])
    if rot: c = c.rotate(rot, expand=True)
    b = [c.getpixel((x, y)) for x in range(0, c.width, 5) for y in (0, 1, c.height - 2, c.height - 1)] + [c.getpixel((x, y)) for y in range(0, c.height, 5) for x in (0, 1, c.width - 2, c.width - 1)]
    paper = tuple(sorted(p[i] for p in b)[len(b) // 2] for i in range(3))
    if wipe:
        w = [round(v * (c.width, c.height)[i % 2] / 1000) for i, v in enumerate(wipe)]
        e = [c.getpixel((x, min(w[3], c.height - 1))) for x in range(w[0], min(w[2], c.width))]
        c.paste(tuple(sorted(p[i] for p in e)[len(e) // 2] for i in range(3)), w)
    c = Image.merge('RGB', [b.point([min(255, round(v * max(.8, min(1.3, t / p)))) for v in range(256)]) for b, t, p in zip(c.split(), PAPER, paper)])
    paper = tuple(min(255, round(p * max(.8, min(1.3, t / p)))) for t, p in zip(PAPER, paper))
    # Lucas drew pairs with half their wings; a closer square trims only the wing tips
    s = round(max(c.size) * (.8 if ia == LUCAS[0] else 1.12)); q = Image.new('RGB', (s, s), paper)
    e = max(4, round(min(c.size) * .03)); m = Image.new('L', c.size, 0); m.paste(255, (e, e, c.width - e, c.height - e)); m = m.filter(ImageFilter.GaussianBlur(e / 2))
    q.paste(c, ((s - c.width) // 2, (s - c.height) // 2), m)
    return q.resize((560, 560), Image.LANCZOS) if s > 560 else q
if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)
    slug = lambda n: re.sub(r'-+$', '', re.sub(r'[^a-z]+', '-', n.lower()))
    src = json.load(open(f'{OUT}/_sources.json'))
    def one(kv):
        n, v = kv; (ia, book), p, box, rot = v[:4]
        cut(ia, p, box, rot, WIPE.get(n)).save(f'{OUT}/{slug(n)}.jpg', quality=84, optimize=True, progressive=True)
        src[slug(n)] = {'source': f'{book}, Internet Archive item {ia}', 'page': p, 'url': f'https://archive.org/details/{ia}/page/n{p}',
                        'licence': 'Public domain (published 1790–1908; author died over 70 years ago)', **({'printed_as': v[4]} if len(v) > 4 else {})}
    with ThreadPoolExecutor(6) as ex: list(ex.map(one, P.items()))
    json.dump(src, open(f'{OUT}/_sources.json', 'w'), indent=1, ensure_ascii=False)
    print(len(P), 'pictures')
