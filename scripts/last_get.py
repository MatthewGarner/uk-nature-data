"""Plates for the last introduced birds, picked by eye from caption OCR + contact sheets. Crop box = fractions of the page (x0,y0,x1,y1); rot = turned clockwise (plates printed sideways)."""
import json,urllib.request,io
from PIL import Image
P={'mandarin-duck':('BirdsAsiaJohnGoVIIGoul',283,(.04,.03,.92,.97),True,'Gould, The Birds of Asia, vol. 7 (1850–83)','Public domain (published 1850–83)'),
   'egyptian-goose':('Naumann9Naum',440,(.04,.03,.88,.97),True,'Naumann, Naturgeschichte der Vögel Mitteleuropas, vol. 9 (1902)','Public domain (published 1902)'),
   'collared-dove':('historyofbirdsof17dres',81,(.06,.24,.94,.80),False,'Dresser, A History of the Birds of Europe, vol. 7 (1871–81); plate of Turtur risorius, fig. 2','Public domain (published 1871–81)'),
   'ruddy-duck':('birdsofameri718391871audu',50,(.03,.02,.88,.97),True,'Audubon, The Birds of America, octavo ed., vol. 7 (1839, reissued 1871), plate 399','Public domain (published 1839–71)')}
src=json.load(open('site7/ill/_sources.json'))
for s,(id,p,b,rot,work,lic) in P.items():
  u=json.load(open(f'raw/ia/{id}.json'))['img'][p]
  im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u+'/full/,1000/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=120).read())).convert('RGB')
  W,H=im.size;c=im.crop((int(b[0]*W),int(b[1]*H),int(b[2]*W),int(b[3]*H)))
  if rot: c=c.rotate(-90,expand=True)
  c.thumbnail((560,900));c.save(f'site7/ill/{s}.jpg',quality=85)
  src[s]={'source':f'{work}, Internet Archive item {id}','page':p,'url':f'https://archive.org/details/{id}/page/n{p}','licence':lic};print(s,c.size)
json.dump(src,open('site7/ill/_sources.json','w'),indent=1,ensure_ascii=False)
