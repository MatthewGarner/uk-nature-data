"""Ink spectrograms: coarse log-power spectrogram (1-10 kHz) per clip, quantised to 0-9 for drawing.
Usage: spectro.py AUDIODIR OUT.json"""
import numpy as np, subprocess, json, glob, os, sys
A,OUT=sys.argv[1],sys.argv[2]; SR=22050; N=512; HOP=256
FB=np.geomspace(300,10000,41)          # 40 log-spaced frequency bands, 300 Hz (pigeons, Cuckoo) to 10 kHz
out={}
for f in sorted(glob.glob(f"{A}/*.mp3")):
    slug=os.path.basename(f)[:-4]
    pcm=subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(pcm,dtype=np.int16).astype(float)/32768
    if len(x)<SR: continue
    win=np.hanning(N); fr=np.array([x[i:i+N]*win for i in range(0,len(x)-N,HOP)])
    S=np.abs(np.fft.rfft(fr,axis=1))**2; fq=np.fft.rfftfreq(N,1/SR)
    B=np.stack([S[:,(fq>=FB[k])&(fq<FB[k+1])].sum(axis=1) for k in range(40)],axis=1)
    T=B.shape[0]//4*4; B=B[:T].reshape(T//4,4,40).mean(axis=1)          # ~46 ms columns
    L=10*np.log10(B+1e-12); hi=np.percentile(L,99.5); lo=hi-30            # 30 dB of dynamic range
    q=np.clip(np.round((L-lo)/(hi-lo)*9),0,9).astype(int)
    Z=L-np.median(L,axis=0)                                                # rise above each band's own background (steady hum, wind, traffic)
    loud=Z.max(axis=1)>=np.percentile(Z.max(axis=1),75)                     # the quarter of columns where something rises most clearly = song
    med_band=int(np.median(np.argmax(Z[loud],axis=1)))                     # typical band of that rise = 'pitch'
    out[slug]=dict(t=round(T*HOP/SR,2),pitch=round(float(FB[med_band]),0),q=''.join(''.join(map(str,row)) for row in q))   # time-major, 40 per column
    print(slug,q.shape,out[slug]['pitch'])
json.dump(out,open(OUT,'w'))
