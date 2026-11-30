"""Candidate plate pages per species: text pages that carry the footnote 'Tafel N. <Latin>' (or, failing that, the species heading),
then the short (plate) pages within 5 pages either side. Thumbnails go on contact sheets for checking by eye.
Usage: ia_cands.py IADIR targets.json OUTDIR"""
import json,sys,re,glob,os,urllib.request
from PIL import Image,ImageDraw
D,TG,OUT=sys.argv[1],json.load(open(sys.argv[2])),sys.argv[3];os.makedirs(OUT,exist_ok=True)
books={f.split('/')[-1][:-5]:json.load(open(f)) for f in sorted(glob.glob(f'{D}/{sys.argv[4] if len(sys.argv)>4 else "profdrthoms"}*.json'))}
UA={'User-Agent':'nature-data-research/0.1'}
C={}
for slug,names in TG.items():
    hits=[]
    for bid,b in books.items():
        for i,p in enumerate(b['t']):
            for nm in names:
                g,sp=nm.split()[0],nm.split()[-1]
                pat=re.escape(g)+r'\s+'+re.escape(sp)
                if re.search(r'Taf\w*\s+\d+\w?\.\s*'+pat,p,flags=re.I): hits.append((0,bid,i))
                elif re.search(pat,p,flags=re.I): hits.append((1,bid,i))
    if not hits: C[slug]=[];print(slug,'none');continue
    pr=min(h[0] for h in hits);hits=[h for h in hits if h[0]==pr][:2]
    cands=[]
    for _,bid,i in hits:
        t=books[bid]['t']
        for j in sorted(range(max(0,i-5),min(len(t),i+6)),key=lambda j:abs(j-i)):
            if 1<=len(t[j].split())<=20 and (bid,j) not in cands: cands.append((bid,j))
    C[slug]=[dict(book=b,page=j,img=books[b]['img'][j],cap=books[b]['t'][j][:60]) for b,j in cands[:5]];print(slug,len(C[slug]),hits[:2])
json.dump(C,open(f'{OUT}/cands.json','w'),indent=1)
# contact sheets
def thumb(u):
    f=f'{OUT}/'+re.sub(r'\W','_',u[-60:])+'.jpg'
    if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u+'/full/,240/0/default.jpg',headers=UA),timeout=90).read())
    return Image.open(f)
keys=[k for k in C if C[k]];per=6
for s in range(0,len(keys),per):
    sheet=Image.new('RGB',(5*170+150,per*250),'white');dr=ImageDraw.Draw(sheet)
    for r,k in enumerate(keys[s:s+per]):
        dr.text((4,r*250+100),k,fill='black')
        for c,cd in enumerate(C[k]):
            try: im=thumb(cd['img']);im.thumbnail((165,240));sheet.paste(im,(150+c*170,r*250+4));dr.text((150+c*170,r*250+236),str(c),fill='red')
            except Exception as e: print('thumb fail',k,e)
    sheet.save(f'{OUT}/sheet{s//per}.jpg',quality=80)
print('sheets',(len(keys)+per-1)//per)
