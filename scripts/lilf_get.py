"""Download picked Lilford plates (Coloured Figures of the Birds of the British Islands, 1885-97), crop to the picture
(rows/columns where more than 6% of pixels differ clearly from the paper colour, which drops the margins and the small caption), save to site7/ill."""
import json,urllib.request,io,re
from PIL import Image,ImageFilter
P={'Little Egret':('07',47),'Red Kite':('01',99),'Goshawk':('01',163),'Avocet':('05',101),'Osprey':('01',75),'Gadwall':('07',169),'Dartford Warbler':('03',110),'Red-backed Shrike':('02',156),'Cirl Bunting':('04',72),'Corncrake':('04',250),'Capercaillie':('04',203),'Turtle Dove':('04',191),'Woodcock':('05',120),'Short-eared Owl':('01',233),'Buzzard':('01',82),'Cuckoo':('02',55),'Curlew':('05',259),'Grey Partridge':('04',236),'Lapwing':('05',89),'Little Ringed Plover':('05',69),'Meadow Pipit':('03',250),'Redstart':('03',42),'Skylark':('04',21),'Tree Pipit':('03',245),'Woodpigeon':('04',173)}
slug=lambda n:re.sub(r'-+$','',re.sub(r'[^a-z]+','-',n.lower()))
def crop(im):
  g=im.convert('RGB').filter(ImageFilter.MedianFilter(5));W,H=g.size;px=g.load()
  pr=[px[x,y] for x in range(5,W-5,7) for y in (int(H*.03),int(H*.97))];pr=tuple(sorted(c[i] for c in pr)[len(pr)//2] for i in range(3))
  ink=lambda c:abs(c[0]-pr[0])+abs(c[1]-pr[1])+abs(c[2]-pr[2])>60
  rows=[sum(ink(px[x,y]) for x in range(0,W,3))/(W/3) for y in range(H)];cols=[sum(ink(px[x,y]) for y in range(0,H,3))/(H/3) for x in range(W)]
  def span(a,th=.06):
    idx=[i for i,v in enumerate(a) if v>th];return (idx[0],idx[-1]) if idx else (0,len(a)-1)
  y0,y1=span(rows);x0,x1=span(cols);m=8
  return im.crop((max(0,x0-m),max(0,y0-m),min(W,x1+m),min(H,y1+m)))
ROT={'Gadwall','Corncrake','Turtle Dove','Woodcock','Short-eared Owl','Curlew','Grey Partridge','Lapwing','Little Ringed Plover','Meadow Pipit','Redstart','Goshawk'}  # printed sideways: turned clockwise so the caption sits below
src=json.load(open('site7/ill/_sources.json'))
for n,(v,p) in P.items():
  u=json.load(open(f'raw/ia/colouredfigureso{v}lilf.json'))['img'][p]
  im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u+'/full/800,/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=120).read())).convert('RGB')
  c=crop(im)
  if n in ROT: c=c.rotate(-90,expand=True)
  c.thumbnail((560,900));c.save(f'site7/ill/{slug(n)}.jpg',quality=85)
  src[slug(n)]={'source':f'Lilford, Coloured Figures of the Birds of the British Islands (1885–97), Internet Archive item colouredfigureso{v}lilf','page':p,'url':f'https://archive.org/details/colouredfigureso{v}lilf/page/n{p}','licence':'Public domain (published 1885–97)'}
  print(n,im.size,'->',c.size,flush=True)
json.dump(src,open('site7/ill/_sources.json','w'),indent=1,ensure_ascii=False)
