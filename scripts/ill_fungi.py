"""Pictures of the fungi on the season wheel (METHODS FU), cut from scanned plates as in ill_new_groups.py.
    python3 scripts/ill_fungi.py CACHE_DIR site/ill      (then scripts/thumbs.py)
A box marked True is a square taken from inside a plate printed on a grey ground: it fills the whole picture and keeps its colour."""
import json
from concurrent.futures import ThreadPoolExecutor
from ill_new_groups import CACHE, Image, OUT, PAPER, cut, page, re
SOW = 'colouredfigureso00sowe', 'Sowerby, Coloured Figures of English Fungi or Mushrooms (1797–1815)'
HUS = 'illustrationsofbser01huss', 'Hussey, Illustrations of British Mycology, series 1 (1847)'
PLN = 'b24923412', 'Cooke, A Plain and Easy Account of British Fungi (1862)'
EDP = 'ediblepoisonousm00cook', 'Cooke, Edible and Poisonous Mushrooms (1894)'
CK = lambda v: (f'illustrationsofb0{v}cookuoft', f'Cooke, Illustrations of British Fungi, volume {v} (1881–91)')
P = {
 'Scarlet Elfcup': (SOW, 84, (440, 630, 985, 1130), 0, 'Peziza epidendra'), 'Candlesnuff Fungus': (SOW, 168, (224, 471, 760, 1240), 0, 'Sphaeria hypoxylon'),
 'Orange Peel Fungus': (SOW, 214, (30, 560, 940, 1050), 0, 'Peziza coccinea'), 'Beefsteak Fungus': (SOW, 174, (10, 390, 925, 980), 0, 'Boletus hepaticus'),
 'Scarlet Waxcap': (HUS, 269, (330, 230, 800, 1060), -90, 'Agaricus coccineus'), 'Parrot Waxcap': (HUS, 221, (230, 350, 720, 1050), -90, 'Agaricus psittacinus'),
 'Yellow Brain': (HUS, 129, (230, 260, 790, 1180), -90, 'Tremella mesenterica'), 'Giant Puffball': (HUS, 125, (50, 130, 930, 1220), -90, 'Lycoperdon giganteum'),
 "Dryad's Saddle": (HUS, 153, (210, 170, 800, 1200), -90, 'Polyporus squamosus'), 'Jelly Ear': (HUS, 237, (150, 300, 790, 1020), -90, 'Exidia auricula Judae'),
 'Amethyst Deceiver': (HUS, 213, (210, 370, 700, 960), -90, 'Agaricus laccatus'), 'Velvet Shank': (HUS, 249, (150, 200, 850, 1200), -90, 'Agaricus velutipes'),
 'Penny Bun': (PLN, 116, (50, 250, 865, 1090), 0, 'Boletus edulis'), 'Fly Agaric': (PLN, 36, (140, 210, 935, 1640), 0, 'Amanita muscaria'),
 'Parasol': (PLN, 46, (50, 290, 925, 1640), 0, 'Agaricus procerus'), 'Oyster Mushroom': (PLN, 72, (30, 360, 945, 1440), 0, 'Agaricus ostreatus'),
 'Shaggy Inkcap': (EDP, 74, (480, 110, 900, 1430), 0, 'Coprinus comatus'),
 "St George's Mushroom": (CK(1), 234, (142, 736, 854, 1448), True, 'Agaricus gambosus'), 'Death Cap': (CK(1), 32, (61, 179, 875, 993), True, 'Agaricus phalloides'),
 'Honey Fungus': (CK(1), 140, (60, 150, 920, 1010), True, 'Agaricus melleus'), 'Porcelain Fungus': (CK(1), 144, (65, 190, 905, 1030), True, 'Agaricus mucidus'),
}
if __name__ == '__main__':
    slug = lambda n: re.sub(r'-+$', '', re.sub(r'[^a-z]+', '-', n.lower()))
    src = json.load(open(f'{OUT}/_sources.json'))
    def one(kv):
        n, ((ia, book), p, box, rot, old) = kv
        if rot is True: im = page(ia, p); im = im.crop([round(v * im.width / 1000) for v in box]).resize((560, 560))
        else:
            im = cut(ia, p, box, rot)
            if ia == PLN[0]:                             # this scan is dark; lift its paper the rest of the way
                g = [t / v for t, v in zip(PAPER, im.getpixel((3, 3)))]
                im = Image.merge('RGB', [b.point([min(255, round(v * k)) for v in range(256)]) for b, k in zip(im.split(), g)])
        im.save(f'{OUT}/{slug(n)}.jpg', quality=84, optimize=True, progressive=True)
        src[slug(n)] = {'source': f'{book}, Internet Archive item {ia}', 'page': p, 'url': f'https://archive.org/details/{ia}/page/n{p}',
                        'licence': 'Public domain (published 1797–1894; author died over 70 years ago)', 'printed_as': old}
    with ThreadPoolExecutor(6) as ex: list(ex.map(one, P.items()))
    json.dump(src, open(f'{OUT}/_sources.json', 'w'), indent=1, ensure_ascii=False); print(len(P), 'pictures')
