import json,urllib.request,urllib.parse,sys,time
def q(url,**p):
    p.setdefault('f','json'); u=url+'/query?'+urllib.parse.urlencode(p)
    for k in range(4):
        try: return json.load(urllib.request.urlopen(u,timeout=120))
        except Exception as e: print('retry',e,flush=True); time.sleep(5)
def page(url,out,fields,centroid=True,where='1=1',n=2000):
    rows=[];off=0
    while True:
        r=q(url,where=where,outFields=fields,returnGeometry='false',returnCentroid='true' if centroid else 'false',outSR='27700',resultOffset=off,resultRecordCount=n)
        fs=r.get('features',[])
        for f in fs:
            a=f['attributes']; c=f.get('centroid') or {}
            a['cx']=c.get('x');a['cy']=c.get('y'); rows.append(a)
        off+=len(fs)
        if len(fs)<n and not r.get('exceededTransferLimit'): break
        if off%20000==0: print(out,off,flush=True)
    json.dump(rows,open(out,'w')); print(out,len(rows),flush=True)
if __name__=='__main__':
    import sys
    url,out,fields=sys.argv[1],sys.argv[2],sys.argv[3]
    print(json.dumps(q(url.rsplit('/query',1)[0],where='1=1',returnCountOnly='true')))
    page(url,out,fields)
