import json,urllib.request,io,re
from PIL import Image
P={'Nightingale':(1,232),'Robin':(1,244),'Dunnock':(1,308),'Wheatear':(1,318),'Stonechat':(1,344),'Whinchat':(1,344),'Blackbird':(1,404),'Song Thrush':(1,468),'Fieldfare':(1,468),'Redwing':(1,486),"Cetti's Warbler":(2,14),'Grasshopper Warbler':(2,20),'Chiffchaff':(2,116),'Willow Warbler':(2,138),'Wood Warbler':(2,138),'Blackcap':(2,184),'Wren':(2,238),'Firecrest':(2,268),'Blue Tit':(2,302),'Great Tit':(2,324),'Willow Tit':(2,346),'Marsh Tit':(2,346),'Nuthatch':(2,362),'Yellow Wagtail':(3,168),'Corn Bunting':(3,214),'Yellowhammer':(3,234),'Hawfinch':(3,342),'Chaffinch':(3,420),'Goldfinch':(3,420),'Brambling':(3,420),'House Sparrow':(3,454),'Tree Sparrow':(3,454),'Starling':(4,22),'Rook':(4,148),'Spotted Flycatcher':(4,206),'Waxwing':(4,236),'Swallow':(4,248),'Nightjar':(4,264),'House Martin':(4,264),'Sand Martin':(4,278),'Swift':(4,296),'Lesser Spotted Woodpecker':(4,366),'Wryneck':(4,406)}
slug=lambda n:re.sub(r'[^a-z0-9]+','-',n.lower()).strip('-')
src=json.load(open('site7/ill/_sources.json'));cache={}
for n,(v,i) in P.items():
  id=f'Naumann{v}Naum'
  if (v,i) not in cache:
    u=json.load(open(f'raw/ia/{id}.json'))['img'][i]
    im=Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(u+'/full/700,/0/default.jpg',headers={'User-Agent':'nature-data-research/0.1'}),timeout=90).read())).convert('RGB')
    W,H=im.size;box=(int(.045*W),int(.045*H),int(.9*W),int(.935*H)) if (v,i)==(4,248) else (int(.045*W),int(.045*H),int(.955*W),int(.865*H))
    im=im.crop(box);im.thumbnail((560,900));cache[(v,i)]=(im,u)
  im,u=cache[(v,i)];im.save(f'site7/ill/{slug(n)}.jpg',quality=82)
  src[slug(n)]={'source':'Internet Archive','item':id,'page':i,'iiif':u,'work':'Naumann, Naturgeschichte der Vögel Mitteleuropas (ed. Hennicke, 1897–1905)','licence':'Public domain'}
  print(n,im.size)
json.dump(src,open('site7/ill/_sources.json','w'),indent=1,ensure_ascii=False)
