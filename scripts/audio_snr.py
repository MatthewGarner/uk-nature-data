"""Background-noise score for a clip: dB difference between loud (95th pct) and quiet (20th pct) 46 ms frames, 300 Hz-10 kHz.
Higher = song stands out more from steady background. Importable; CLI: audio_snr.py AUDIODIR"""
import numpy as np,subprocess,sys,glob,os
SR=22050;N=1024
def snr(path):
    pcm=subprocess.run(['ffmpeg','-loglevel','error','-i',path,'-f','s16le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout
    x=np.frombuffer(pcm,dtype=np.int16).astype(float)/32768
    if len(x)<SR: return None
    fr=np.array([x[i:i+N]*np.hanning(N) for i in range(0,len(x)-N,N)]);S=np.abs(np.fft.rfft(fr,axis=1))**2;f=np.fft.rfftfreq(N,1/SR)
    e=10*np.log10(S[:,(f>=300)&(f<=10000)].sum(axis=1)+1e-12)
    return float(np.percentile(e,95)-np.percentile(e,20))
if __name__=='__main__':
    r=sorted((snr(f),os.path.basename(f)[:-4]) for f in glob.glob(sys.argv[1]+'/*.mp3'))
    for v,k in r: print(f'{v:5.1f} {k}')
