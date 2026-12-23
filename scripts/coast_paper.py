"""Outlines of Britain for the cut-paper maps: the land, and two steps of sea around it.
Usage: python3 scripts/coast_paper.py   (reads site/around/coast.webp, writes site/coast.json)
Points are in tenths of a 10 km square, east then north, each after the first given as a step from the one before."""
import json, pathlib
import cv2, numpy as np
site = pathlib.Path(__file__).resolve().parent.parent / 'site'
im = cv2.imread(str(site / 'around/coast.webp'), 0); h, w = im.shape
K = 6                                   # finer working grid, so that the outlines are smooth
pad = 12                                # squares of open sea round the edge
sx, sy = w / 70, h / 126                # pixels to a square: the picture runs from -1 to 69 east, 0 to 126 north
big = cv2.resize(im, (70 * K, 126 * K), interpolation=cv2.INTER_AREA)
big = cv2.copyMakeBorder(big, pad * K, pad * K, pad * K, pad * K, cv2.BORDER_CONSTANT, value=0)
def lines(mask, least, soft, eps):
    m = cv2.GaussianBlur(mask, (0, 0), soft)
    out = []
    for c in cv2.findContours((m > 127).astype('uint8'), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0]:
        if cv2.contourArea(c) < least * K * K: continue
        c = cv2.approxPolyDP(c, eps, True)[:, 0].astype(float)
        p = np.rint(np.c_[c[:, 0] / K - pad - 1, c[:, 1] / K - pad] * 10).astype(int)
        out.append([int(v) for v in np.r_[p[:1], np.diff(p, axis=0)].ravel()])
    return out
def grown(r):
    far = cv2.distanceTransform(255 - cv2.threshold(big, 127, 255, 0)[1], cv2.DIST_L2, 5)
    return ((far < r * K) * 255).astype('uint8')
D = {'land': lines(big, .25, 1.2, .7), 'near': lines(grown(1.9), 2, 5, 1.2), 'far': lines(grown(4.6), 2, 10, 1.6)}
(site / 'coast.json').write_text(json.dumps(D, separators=(',', ':')))
print({k: (len(v), sum(map(len, v)) // 2) for k, v in D.items()}, (site / 'coast.json').stat().st_size)
