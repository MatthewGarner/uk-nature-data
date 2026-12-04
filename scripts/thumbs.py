"""Small copies of the illustrations for the round vignettes (shown at 44-92 CSS px; 280 px wide is 3x).
Full-size files in site/ill/ are still used for the larger plate images and the postcard.
    python3 scripts/thumbs.py
"""
import glob, os
from PIL import Image
S = os.path.join(os.path.dirname(__file__), '..', 'site', 'ill')
os.makedirs(f'{S}/t', exist_ok=True)
for f in sorted(glob.glob(f'{S}/*.jpg')):
    im = Image.open(f).convert('RGB')
    if im.width > 280:
        im = im.resize((280, round(im.height * 280 / im.width)), Image.LANCZOS)
    im.save(f'{S}/t/{os.path.basename(f)}', quality=82, optimize=True, progressive=True)
# the robin guide is drawn at 46 CSS px wide at most
r = Image.open(f'{S}/robin-cut.png')
r.resize((138, round(r.height * 138 / r.width)), Image.LANCZOS).save(f'{S}/robin-cut-sm.png', optimize=True)
