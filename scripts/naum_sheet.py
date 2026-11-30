import json,urllib.request,io,os,time
from PIL import Image,ImageDraw
from concurrent.futures import ThreadPoolExecutor
C=json.load(open('raw/naum_cands.json'));os.makedirs('raw/naumth',exist_ok=True)
V={}
def img(id,i):
  f=f'raw/naumth/{id}_{i}.jpg'
  if not os.path.exists(f):
    if id not in V: V[id]=json.load(open(f'raw/ia/{id}.json'))['img']
    u=V[id][i]+'/full/240,/0/default.jpg'
    for k in range(4):
      try: open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'nature-data-research/0.1'}),timeout=60).read());break
      except Exception as e: time.sleep(3)
  return f
items=[(k,c[0],c[1]) for k,v in C.items() for c in v]
for id in {i[1] for i in items}: V[id]=json.load(open(f'raw/ia/{id}.json'))['img']
with ThreadPoolExecutor(6) as ex: fs=list(ex.map(lambda t:img(t[1],t[2]),items))
W,H=240,340;per=24
for s in range(0,len(items),per):
  sh=Image.new('RGB',(W*6,(H+20)*4),'white');dr=ImageDraw.Draw(sh)
  for j,(t,f) in enumerate(zip(items[s:s+per],fs[s:s+per])):
    x,y=(j%6)*W,(j//6)*(H+20)
    try: im=Image.open(f);im.thumbnail((W,H));sh.paste(im,(x,y+20))
    except: pass
    dr.text((x+3,y+3),f'{s+j} {t[0]} {t[1][7:-4]}:{t[2]}',fill='red')
  sh.save(f'raw/naum_sheet{s//per}.jpg');print(s//per)
json.dump(items,open('raw/naum_items.json','w'))
