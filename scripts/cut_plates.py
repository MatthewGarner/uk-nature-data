"""Cut the animals out of the old plates used by the 3D paper scenes (METHODS.md, section MU), with a cream scissor margin.
Usage: cut_plates.py PLATES_DIR OUT_DIR
  PLATES_DIR holds <name>.jpg, each 1500 px wide from iiif.archive.org: the item and image are in PLATE below (images counted from 0).
Outlines were traced by eye on an enlarged crop of each plate; GrabCut then tidies the edges."""
import sys, os, numpy as np, cv2
# name: (item, image, crop x0 y0 x1 y1, turn, enlargement used when tracing, tidy radius in px, output width, outline)
PLATE = {
 'red-kite': ('colouredfigureso01lilf', 99, (420,380,1220,1920), 0, .649, 9, 520, [(100,25),(60,50),(42,100),(42,150),(33,200),(35,260),(60,340),(85,410),(130,480),(170,520),(215,540),(150,545),(138,560),(145,572),(195,565),(225,575),(232,605),(242,600),(245,570),(270,580),(298,625),(310,700),(325,790),(335,880),(350,975),(380,945),(398,850),(410,850),(440,900),(478,975),(480,965),(460,900),(430,810),(455,785),(445,740),(405,640),(400,560),(400,430),(390,370),(350,270),(290,205),(230,145),(205,95),(175,50),(140,28)]),
 'goldfinch': ('Naumann3Naum', 420, (140,980,760,1540), 0, 1.613, 5, 640, [(22,815),(100,770),(215,700),(165,665),(230,590),(285,490),(320,430),(370,370),(405,330),(480,250),(560,205),(690,165),(710,155),(720,115),(760,75),(820,62),(880,72),(920,105),(932,150),(918,165),(925,235),(885,215),(868,265),(850,360),(800,450),(750,540),(690,595),(665,620),(680,660),(675,710),(640,735),(640,800),(605,820),(570,805),(570,755),(600,700),(585,670),(610,630),(480,650),(400,665),(340,690),(300,715),(250,750),(210,800),(175,850),(145,875),(130,850),(140,815),(60,832),(22,820)]),
 'chiffchaff': ('Naumann2Naum', 116, (420,700,1020,1280), 0, 1.667, 5, 640, [(20,668),(80,635),(130,565),(200,520),(300,500),(380,455),(520,400),(600,350),(660,295),(730,200),(780,90),(810,55),(860,65),(985,75),(985,100),(930,150),(820,260),(795,320),(770,400),(880,405),(885,415),(820,460),(765,500),(755,560),(735,610),(740,650),(715,680),(690,800),(700,880),(715,915),(680,930),(650,925),(640,895),(615,890),(620,850),(665,815),(690,740),(705,660),(690,635),(560,690),(545,695),(490,750),(455,790),(480,825),(475,845),(440,840),(410,800),(420,760),(480,735),(530,692),(420,708),(300,710),(200,700),(130,675),(90,655),(20,672)]),
 'greenfinch': ('Naumann3Naum', 442, (60,1060,880,1460), 0, 1.22, 6, 720, [(28,172),(80,135),(65,90),(130,88),(200,103),(290,92),(400,52),(520,36),(640,42),(740,60),(860,65),(930,85),(968,125),(970,165),(958,180),(943,252),(880,220),(860,235),(800,255),(730,295),(660,330),(655,390),(640,400),(600,405),(580,395),(600,345),(540,345),(470,345),(440,335),(480,380),(520,385),(540,410),(535,425),(500,440),(505,465),(470,465),(455,455),(480,430),(430,420),(405,425),(405,405),(470,400),(480,390),(430,345),(400,325),(340,295),(280,250),(240,218),(155,192),(165,180),(230,165),(120,170),(30,178)]),
 'swift': ('Naumann4Naum', 296, (240,760,700,1920), 0, .862, 5, 380, [(365,70),(340,65),(310,35),(270,27),(220,38),(185,75),(165,140),(130,210),(100,285),(100,350),(115,430),(130,500),(133,620),(118,720),(85,800),(70,880),(20,970),(40,970),(90,895),(130,840),(165,780),(180,745),(190,830),(215,930),(232,990),(225,900),(205,800),(200,750),(225,660),(255,730),(285,780),(312,818),(300,720),(285,640),(272,560),(290,500),(305,445),(325,400),(338,310),(338,230),(325,170),(318,120),(330,90),(367,76)]),
 'turtle-dove': ('colouredfigureso04lilf', 191, (380,580,960,1640), 90, .943, 6, 760, [(60,288),(100,270),(290,268),(370,245),(450,212),(515,190),(520,170),(560,165),(570,200),(625,200),(640,235),(665,265),(735,258),(770,240),(780,262),(850,300),(915,380),(920,440),(915,470),(965,475),(960,485),(930,495),(900,520),(870,520),(835,500),(830,482),(735,475),(725,500),(700,517),(660,515),(630,490),(600,470),(540,462),(430,435),(370,400),(300,350),(190,315),(185,300),(62,293)]),
 'curlew': ('colouredfigureso05lilf', 259, (120,420,1180,1680), 90, .794, 7, 820, [(22,350),(100,352),(200,365),(355,355),(390,325),(380,295),(390,280),(402,300),(395,330),(380,352),(435,355),(418,300),(415,270),(428,90),(390,80),(390,68),(430,68),(480,60),(520,45),(522,55),(450,78),(540,82),(540,95),(480,93),(487,102),(440,100),(438,240),(440,290),(455,360),(530,400),(600,465),(650,520),(695,590),(695,650),(680,700),(700,745),(800,740),(870,720),(930,690),(962,668),(982,670),(950,710),(900,740),(830,760),(710,775),(690,800),(650,822),(610,825),(570,800),(552,740),(560,675),(500,672),(420,660),(340,630),(270,570),(160,480),(60,400),(25,392)]),
 'beaver': ('diesugthierein166schr', 38, (0,0,1500,1964), 0, .4267, 9, 760, [(118,470),(118,445),(135,425),(148,397),(165,398),(190,393),(220,380),(260,350),(310,336),(360,340),(400,365),(430,410),(470,450),(500,488),(530,520),(550,580),(554,625),(540,646),(520,638),(500,605),(470,555),(455,515),(400,521),(330,520),(326,526),(300,522),(260,508),(210,506),(180,492),(150,480)]),
}
E3 = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*n+1, 2*n+1))
def tidy(im, m, r):
    g = np.full(m.shape, cv2.GC_BGD, np.uint8); g[cv2.dilate(m, E3(r)) > 0] = cv2.GC_PR_BGD; g[m > 0] = cv2.GC_PR_FGD; g[cv2.erode(m, E3(r)) > 0] = cv2.GC_FGD
    cv2.grabCut(im, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 3, cv2.GC_INIT_WITH_MASK)
    out = np.where((g == 1) | (g == 3), 255, 0).astype(np.uint8)
    out |= cv2.erode(m, E3(2))                                   # thin legs and bills: trust the traced line
    return cv2.morphologyEx(out, cv2.MORPH_CLOSE, E3(2))
def save(im, ink, margin, width, path):
    n, lab, st, _ = cv2.connectedComponentsWithStats(ink); ink = np.where(lab == 1 + np.argmax(st[1:, 4]), 255, 0).astype(np.uint8)
    pad = margin * 3; im = cv2.copyMakeBorder(im, pad, pad, pad, pad, cv2.BORDER_REPLICATE); ink = cv2.copyMakeBorder(ink, pad, pad, pad, pad, cv2.BORDER_CONSTANT)
    paper = np.where(cv2.GaussianBlur(cv2.dilate(ink, E3(margin)), (0, 0), margin * .5) > 127, 255, 0).astype(np.uint8)
    a = cv2.GaussianBlur(ink, (0, 0), 1)[..., None] / 255.0; rgb = im * a + np.array([208, 228, 238]) * (1 - a)
    out = np.dstack([rgb, cv2.GaussianBlur(paper, (0, 0), .8)]).astype(np.uint8); x, y, w, h = cv2.boundingRect(paper); out = out[y:y+h, x:x+w]
    out = cv2.resize(out, (width, round(width * h / w)), interpolation=cv2.INTER_AREA); cv2.imwrite(path, out, [cv2.IMWRITE_WEBP_QUALITY, 84]); print(os.path.basename(path), out.shape)
if __name__ == '__main__':
    IN, OUT = sys.argv[1:3]
    for k, (_, _, (x0, y0, x1, y1), turn, s, r, width, pts) in PLATE.items():
        im = cv2.imread(f'{IN}/{k}.jpg')[y0:y1, x0:x1].copy()
        if turn: im = cv2.rotate(im, cv2.ROTATE_90_COUNTERCLOCKWISE)
        m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.int32(np.array(pts) / s)], 255)
        ink = tidy(im, m, r)
        if turn: im, ink = cv2.flip(im, 0), cv2.flip(ink, 0)      # sideways plates: now upright, facing right
        if k == 'chiffchaff': im, ink = cv2.flip(im, 1), cv2.flip(ink, 1)
        save(im, ink, round(im.shape[1] / width * 7), width, f'{OUT}/{k}.webp')
    im = cv2.rotate(cv2.imread(f'{IN}/fritillary.jpg')[190:945, 850:1330].copy(), cv2.ROTATE_90_COUNTERCLOCKWISE)   # South 1906, butterfliesofbri00sout, image 160, figure 1
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m = np.where((hsv[..., 1] > 95) | (hsv[..., 2] < 110), 255, 0).astype(np.uint8); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, E3(5)), cv2.MORPH_OPEN, E3(1))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); m[:] = 0; cv2.drawContours(m, [max(cs, key=cv2.contourArea)], -1, 255, -1); save(im, m, 6, 512, f'{OUT}/fritillary.webp')
    im = cv2.imread(f'{IN}/parmotrema-site.jpg'); m = np.zeros(im.shape[:2], np.uint8); g = np.full(m.shape, 2, np.uint8); g[105:460, 35:520] = 3; g[180:380, 150:420] = 1   # the site's cleaned copy, site/ill/parmotrema-perlatum.jpg
    cv2.grabCut(im, g, None, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_MASK); m = np.where((g == 1) | (g == 3), 255, 0).astype(np.uint8); m = cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_CLOSE, E3(6)), cv2.MORPH_OPEN, E3(2)); save(im, m, 3, 420, f'{OUT}/parmotrema.webp')
