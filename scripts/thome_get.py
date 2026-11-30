"""Download picked Thomé plates (picked by eye from raw/iac2 contact sheets) into site7/ill. Usage: thome_get.py"""
import json,urllib.request,io
from PIL import Image
C=json.load(open('raw/iac2/cands.json'))
PICK={'pyramidal-orchid':('pyramidal-orchid',0),'beech':('beech',0),'ash':('ash',0),'common-juniper':('common-juniper',0),'fly-orchid':('fly-orchid',1),'man-orchid':('fly-orchid',1),'pedunculate-oak':('pedunculate-oak',0),'yew':('yew',0),'garden-lady-s-mantle':('garden-lady-s-mantle',0),'norway-maple':('norway-maple',0)}
src=json.load(open('site7/ill/_sources.json'));vols={'01':'1','02':'2','03':'3','04':'4'}
for slug,(k,i) in PICK.items():
  c=C[k][i];im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(c['img']+'/full/560,/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=90).read())).convert('RGB')
  im.save(f'site7/ill/{slug}.jpg',quality=85)
  src[slug]={'source':f"Thomé, Flora von Deutschland, Österreich und der Schweiz (1885), Internet Archive item {c['book']}",'page':c['page'],'url':f"https://archive.org/details/{c['book']}/page/n{c['page']}",'licence':'Public domain (published 1885)'}
  print(slug,im.size)
json.dump(src,open('site7/ill/_sources.json','w'),indent=1,ensure_ascii=False)
