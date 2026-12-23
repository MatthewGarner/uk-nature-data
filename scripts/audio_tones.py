"""Find phone alerts and other man-made notes in a bird clip. Usage: audio_tones.py CLIP...
A phone sound holds several exactly level notes at once, below most birdsong. Counts, between 300 Hz and 1.5 kHz, the
different pitches held level (within 0.3%) for at least 0.14 s and standing 22 dB above the rest of the band.
Doves, Cuckoo and Curlew give one or two; a ringtone gives many. FLAG = 6 or more. Look at a spectrogram of anything flagged."""
import numpy as np, subprocess, sys, os
SR, N, HOP = 22050, 2048, 512
def tones(path):
    pcm = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    x = np.frombuffer(pcm, dtype=np.int16).astype(float) / 32768
    if len(x) < SR: return set()
    fr = np.array([x[i:i + N] * np.hanning(N) for i in range(0, len(x) - N, HOP)])
    A = 20 * np.log10(np.abs(np.fft.rfft(fr, axis=1)) + 1e-6)
    lo, hi, act, out = int(300 * N / SR), int(1500 * N / SR), [], set()
    for c in A:
        bg = np.median(c[lo:hi]); new = []
        for i in range(lo, hi):
            if c[i] > bg + 22 and c[i] == c[i - 3:i + 4].max():
                a, b, d = c[i - 1], c[i], c[i + 1]; f = (i + .5 * (a - d) / (a - 2 * b + d + 1e-9)) * SR / N
                run = next((r for r in act if abs(r[-1] - f) < f * .004), None)
                if run is not None: act.remove(run)
                new.append((run or []) + [f])
        for r in act:
            if len(r) * HOP / SR > .14 and np.std(r) / np.mean(r) < .003: out.add(round(12 * np.log2(np.mean(r) / 440)))
        act = new
    return out
if __name__ == '__main__':
    for p in sys.argv[1:]:
        t = tones(p); print(f"{len(t):3d} {'FLAG' if len(t) >= 6 else '    '} {os.path.basename(p)}")
