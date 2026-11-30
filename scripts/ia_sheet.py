"""Contact sheet of short (plate) pages in given page windows. Usage: ia_sheet.py IADIR OUT.jpg label:book:from:to ..."""
import json,sys,re,os,urllib.request
from PIL import Image,ImageDraw
D,OUT=sys.argv[1],sys.argv[2];UA={'User-Agent':'nature-data-research/0.1'};rows=[]
for a in sys.argv[3:]:
    lab,b,f,t=a.split(':');B=json.load(open(f'{D}/{b}.json'))
    rows.append((lab,[(b,j,B['img'][j]) for j in range(int(f),int(t)+1) if 1<=len(B['t'][j].split())<=20][:6]))
sheet=Image.new('RGB',(6*170+150,len(rows)*250),'white');dr=ImageDraw.Draw(sheet)
for r,(lab,cs) in enumerate(rows):
    dr.text((4,r*250+100),lab,fill='black')
    for c,(b,j,u) in enumerate(cs):
        f=f'{os.path.dirname(OUT)}/{b}_{j}.jpg'
        if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(u+'/full/,240/0/default.jpg',headers=UA),timeout=90).read())
        im=Image.open(f);im.thumbnail((165,240));sheet.paste(im,(150+c*170,r*250+4));dr.text((150+c*170,r*250+236),f'{b[-6:]}:{j}',fill='red')
sheet.save(OUT,quality=80)
