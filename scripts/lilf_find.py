"""Find Lilford plate pages by the English name in the plate's printed caption (OCR, also read reversed for plates printed sideways)."""
import json,re,glob
T={'Little Egret':r'LITTLE EGRET','Red Kite':r'\bKITE\b','Goshawk':r'GOS-?HAWK','Avocet':r'AVOCET','Osprey':r'OSPREY','Gadwall':r'GADWALL','Dartford Warbler':r'DARTFORD','Red-backed Shrike':r'RED-?BACKED SHRIKE','Cirl Bunting':r'CIRL','Corncrake':r'CORN-?CRAKE|LAND-?RAIL','Capercaillie':r'CAPERCA','Turtle Dove':r'TURTLE-?DOVE','Woodcock':r'WOODCOCK','Short-eared Owl':r'SHORT-?EARED','Buzzard':r'COMMON BUZZARD','Cuckoo':r'\bCUCKOO\b','Curlew':r'\bCURLEW\b','Grey Partridge':r'\bPARTRIDGE\b','Lapwing':r'LAPWING|PEEWIT','Little Ringed Plover':r'LITTLE RINGED','Meadow Pipit':r'MEADOW-?PIPIT','Redstart':r'\bREDSTART\b','Skylark':r'SKY-?LARK','Tree Pipit':r'TREE-?PIPIT','Woodpigeon':r'RING-?DOVE|WOOD-?PIGEON','Egyptian Goose':r'EGYPTIAN','Collared Dove':r'COLLARED','Indian Peafowl':r'PEA-?FOWL','Black Swan':r'BLACK SWAN','Mandarin Duck':r'MANDARIN','Ruddy Duck':r'RUDDY'}
out={}
for f in sorted(glob.glob('raw/ia/colouredfigureso0*lilf.json')):
  id=f.split('/')[-1][:-5];d=json.load(open(f))
  for i,t in enumerate(d['t']):
    if len(t)>400: continue
    for tt in (t,t[::-1]):
      for k,q in T.items():
        if re.search(q,tt.upper()): out.setdefault(k,[]).append([id,i,tt[:90]])
json.dump(out,open('raw/lilf_cands.json','w'),indent=0)
for k in T: print(k,[(c[0][17:19],c[1],c[2][:60]) for c in out.get(k,[])][:4])
