"""Download Sowerby English Botany 3rd ed. plates (caption pages found by OCR, checked by eye). Usage: sow_get.py sheet|save"""
import json,urllib.request,io,sys
from PIL import Image
P={'danish-scurvygrass':('01',520),'white-horehound':('07',296),'three-cornered-garlic':('09',558),'bluebell':('09',536),'lesser-celandine':('01',332),'common-poppy':('01',370),'primrose':('07',428)}
P.update(json.loads(sys.argv[2]) if len(sys.argv)>2 else {})
ims={}
for s,(v,i) in P.items():
  u=json.load(open(f'raw/ia/englishbotanyorc{v}sow.json'))['img'][i]
  ims[s]=(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u+'/full/560,/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=90).read())).convert('RGB'),v,i)
if sys.argv[1]=='sheet':
  sh=Image.new('RGB',(280*len(ims),440),'white')
  for k,(s,(im,v,i)) in enumerate(ims.items()):
    t=im.copy();t.thumbnail((275,440));sh.paste(t,(k*280,0))
  sh.save('raw/sow_sheet.jpg')
else:
  src=json.load(open('site7/ill/_sources.json'))
  for s,(im,v,i) in ims.items():
    im.save(f'site7/ill/{s}.jpg',quality=85)
    src[s]={'source':f'Sowerby, English Botany, 3rd edition (ed. Syme, 1863–86), Internet Archive item englishbotanyorc{v}sow','page':i,'url':f'https://archive.org/details/englishbotanyorc{v}sow/page/n{i}','licence':'Public domain (published 1863–86)'}
  json.dump(src,open('site7/ill/_sources.json','w'),indent=1,ensure_ascii=False)
