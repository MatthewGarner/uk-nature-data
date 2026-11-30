"""Locate a species' plate in an Internet Archive scan of Thomé (1885) from page OCR (METHODS V7 illustrations).
1) find the text page where the Latin name (or a synonym used by Thomé) is introduced, and read the German name after it;
2) among the short (plate) pages in the next 14 pages, pick the one whose garbled caption best matches the German name;
every pick is then checked by eye. Usage: ia_match.py IADIR targets.json OUT.json"""
import json,sys,re,glob,difflib
D=sys.argv[1];T=json.load(open(sys.argv[2]))
books={f.split('/')[-1][:-5]:json.load(open(f)) for f in sorted(glob.glob(f'{D}/profdrthoms*.json'))}
norm=lambda s:re.sub(r'[^a-zäöüß]','',s.lower())
res={}
for slug,names in T.items():
    best=None
    for bid,b in books.items():
        t=b['t']
        for i,p in enumerate(t):
            if len(p.split())<60: continue
            for nm in names:
                g,sp=nm.split()[0],' '.join(nm.split()[1:])
                for m in re.finditer(re.escape(g)+r'\s+'+re.escape(sp),p,flags=re.I):
                    after=p[m.end():m.end()+90]
                    mm=re.search(r'[,.]\s*([A-ZÄÖÜ][\wäöüß-]{3,}(?:\s+[A-ZÄÖÜ]?[\wäöüß-]+)?)\s*[.,;\n(]',after)
                    if not mm: continue
                    ger=mm.group(1)
                    for j in range(i+1,min(len(t),i+15)):
                        q=t[j];w=len(q.split())
                        if 1<=w<=20:
                            g2=norm(ger);qq=norm(q);L=len(g2)
                            sc=max([difflib.SequenceMatcher(None,g2,qq[k:k+L+3]).ratio() for k in range(0,max(1,len(qq)-L+1))]+[0])-0.01*abs(j-i)
                            if best is None or sc>best[0]: best=(sc,bid,j,ger,q[:80],nm,i)
    if best: res[slug]={'score':round(best[0],2),'book':best[1],'page':best[2],'german':best[3],'caption':best[4],'name':best[5],'textpage':best[6],'img':books[best[1]]['img'][best[2]]}
    print(slug,res.get(slug),flush=True)
json.dump(res,open(sys.argv[3],'w'),indent=1)
