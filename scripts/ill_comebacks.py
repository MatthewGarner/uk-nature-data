"""Plates for the Comebacks chapter (METHODS K1): Lilford (1885-97) for the birds, Thorburn, British Mammals (1920-21) for Pine Marten.
Same crop as lilf_get.py. Usage: ill_comebacks.py RAW_IA_DIR site/ill"""
import json,sys,urllib.request,io,re
from PIL import Image,ImageFilter
RAW,OUT=sys.argv[1],sys.argv[2]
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
P=json.loads(sys.argv[3])  # {"Name":[ia_id,page,rotate,source_text,year,box]}
src=json.load(open(f'{OUT}/_sources.json'))
for n,(ia,p,rot,book,yr,box) in P.items():
  u=json.load(open(f'{RAW}/{ia}.json'))['img'][p]
  im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u+'/full/900,/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=120).read())).convert('RGB')
  if box: W,H=im.size;c=im.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H)))
  else: c=crop(im)
  if rot: c=c.rotate(-90*rot,expand=True)
  c.thumbnail((560,900));c.save(f'{OUT}/{slug(n)}.jpg',quality=85)
  src[slug(n)]={'source':f'{book}, Internet Archive item {ia}','page':p,'url':f'https://archive.org/details/{ia}/page/n{p}','licence':f'Public domain ({yr})'}
  print(n,im.size,'->',c.size,flush=True)
json.dump(src,open(f'{OUT}/_sources.json','w'),indent=1,ensure_ascii=False)
