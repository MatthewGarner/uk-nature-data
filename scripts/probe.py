import json,sys,hashlib,urllib.parse,urllib.request,urllib.error,time
UA={'User-Agent':'nature-data-research/0.1 (non-commercial prototype)'}
def url(fn):
    fn=fn.replace(' ','_');h=hashlib.md5(fn.encode()).hexdigest()
    return f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(fn)}"
def head(fn):
    try:
        r=urllib.request.urlopen(urllib.request.Request(url(fn),headers=UA,method='HEAD'),timeout=30); return r.status
    except urllib.error.HTTPError as e: return e.code
    except Exception as e: return str(e)
if __name__=='__main__':
    for fn in sys.argv[1:]:
        print(head(fn),fn,flush=True); time.sleep(1)
