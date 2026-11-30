"""Pack comebacks.py output for the site (METHODS K1): per species, [cell, decade bitmask] pairs (bit 0 = 1990s ... bit 3 = 2020s),
squares per decade, and the share of effort squares (any bird / any mammal record that decade) where the species was recorded.
Release sites are hand-entered from the project sources listed in METHODS K1. Usage: comebacks_export.py cb.json site/comebacks.json"""
import json,sys
d=json.load(open(sys.argv[1]));P=d['periods']
SP=['Red Kite','White-tailed Eagle','Crane','White Stork','Beaver','Pine Marten']
EFF={'Beaver':'mammals','Pine Marten':'mammals'}
REL={ # [label, lat, lon, years, kind]  kind r = released, n = came back by itself / origin unknown
 'Red Kite':[['Black Isle',57.58,-4.25,'1989–94','r'],['Chilterns',51.65,-0.92,'1990–94','r'],['Northamptonshire',52.50,-0.62,'1995','r'],['near Doune',56.19,-4.05,'1996–2001','r'],['Yorkshire',53.90,-1.52,'1999','r'],['Laurieston',54.96,-4.05,'2001–05','r'],['Derwent valley',54.90,-1.80,'2004','r'],['Aberdeen',57.15,-2.20,'2007–09','r'],['Grizedale',54.35,-3.03,'2010','r']],
 'White-tailed Eagle':[['Rum',57.00,-6.33,'1975–85','r'],['east Scotland',56.25,-3.10,'2007–12','r'],['Isle of Wight',50.68,-1.30,'2019–','r']],
 'Crane':[['Norfolk Broads',52.74,1.60,'1979','n'],['Somerset Levels',51.05,-2.90,'2010–14','r']],
 'White Stork':[['Knepp',50.98,-0.35,'2019–','r'],['Wadhurst Park',51.05,0.33,'2018–','r']],
 'Beaver':[['River Tay',56.50,-3.40,'2000s','n'],['River Otter',50.72,-3.28,'2008','n'],['Knapdale',56.03,-5.60,'2009–14','r']],
 'Pine Marten':[['Devil’s Bridge',52.38,-3.85,'2015–18','r'],['Forest of Dean',51.80,-2.55,'2019','r'],['Dartmoor',50.57,-3.90,'2024','r']]}
from pyproj import Transformer
tf=Transformer.from_crs(4326,27700,always_xy=True)
out={'periods':P,'sp':{}}
for n in SP:
    m={}
    for k,p in enumerate(P):
        for c in d[n][p]:m[int(c)]=m.get(int(c),0)|(1<<k)
    eff=d[EFF.get(n,'birds')]
    cnt=[len(d[n][p]) for p in P];share=[round(len(d[n][p])/max(1,len(eff[p]))*100,1) for p in P]
    rel=[]
    for lab,la,lo,yr,kd in REL[n]:
        e,nn=tf.transform(lo,la);rel.append([lab,round(e/10000,2),round(nn/10000,2),yr,kd])
    out['sp'][n]={'c':[v for c in sorted(m) for v in (c,m[c])],'n':cnt,'share':share,'eff':[len(eff[p]) for p in P],'rel':rel}
    print(n,cnt,share)
json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
