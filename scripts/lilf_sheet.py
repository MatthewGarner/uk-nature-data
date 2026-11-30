"""Candidate Lilford plates per bird: pages whose caption names it (short OCR pages), else short pages within 6 of the text heading 'THE <NAME>'. Contact sheets for checking by eye."""
import json,re,glob,urllib.request,os
from PIL import Image,ImageDraw
from concurrent.futures import ThreadPoolExecutor
H={'Little Egret':['LITTLE EGRET','garzetta'],'Red Kite':['KITE. Milvus regalis','THE KITE'],'Goshawk':['GOSHAWK','palumbarius'],'Avocet':['AVOCET'],'Osprey':['OSPREY'],'Gadwall':['GADWALL'],'Dartford Warbler':['DARTFORD','undata','provincialis'],'Red-backed Shrike':['RED-BACKED','collurio'],'Cirl Bunting':['CIRL BUNTING'],'Corncrake':['CORN-CRAKE','CORNCRAKE','LAND-RAIL','Crex'],'Capercaillie':['CAPERCAILLIE'],'Turtle Dove':['TURTLE','Turtur'],'Woodcock':['WOODCOCK'],'Short-eared Owl':['SHORT-EARED','brachyotus'],'Buzzard':['COMMON BUZZARD'],'Cuckoo':['COMMON: CUCKOO','COMMON CUCKOO'],'Curlew':['THE CURLEW','arquata'],'Grey Partridge':['PARTRIDGE','Perdix'],'Lapwing':['LAPWING','vanellus','cristatus'],'Little Ringed Plover':['LITTLE RINGED','curonicus','minor'],'Meadow Pipit':['MEADOW','pratensis'],'Redstart':['THE REDSTART','phoenicurus'],'Skylark':['SKY-LARK','SKYLARK','arvensis'],'Tree Pipit':['TREE-PIPIT'],'Woodpigeon':['WOOD-PIGEON','palumbus']}
B={f.split('/')[-1][:-5]:json.load(open(f)) for f in sorted(glob.glob('raw/ia/colouredfigureso0*lilf.json'))}
C={}
for k,ns in H.items():
  short=[];near=[]
  for bid,b in B.items():
    for i,t in enumerate(b['t']):
      for tt in (t,t[::-1]):
        if any(n.lower() in tt.lower() for n in ns):
          if len(t)<400: short.append((bid,i))
          else:
            for j in range(i-6,i+7):
              if 0<=j<len(b['t']) and len(b['t'][j])<400 and (bid,j) not in near: near.append((bid,j))
  c=list(dict.fromkeys(short))[:4] or near[:6]
  C[k]=[(b,j,B[b]['img'][j]) for b,j in c]
os.makedirs('raw/lilth',exist_ok=True)
def th(u):
  f='raw/lilth/'+re.sub(r'\W','_',u[-50:])+'.jpg'
  if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u+'/full/,220/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=90).read())
  return f
allu=[x[2] for v in C.values() for x in v]
with ThreadPoolExecutor(6) as ex: list(ex.map(th,allu))
ks=list(C);per=7
for s in range(0,len(ks),per):
  sh=Image.new('RGB',(140+6*170,per*240),'white');dr=ImageDraw.Draw(sh)
  for r,k in enumerate(ks[s:s+per]):
    dr.text((4,r*240+100),k,fill='black')
    for c,(b,j,u) in enumerate(C[k][:6]):
      im=Image.open(th(u));im.thumbnail((165,225));sh.paste(im,(140+c*170,r*240+4));dr.text((140+c*170,r*240+226),f'{c} {b[17:19]}:{j}',fill='red')
  sh.save(f'raw/lil_sheet{s//per}.jpg')
json.dump(C,open('raw/lil_cands.json','w'),indent=0)
print({k:len(v) for k,v in C.items()})
