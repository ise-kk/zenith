# Photo sky (prototype): check the finished equatorial map against the star catalogue with no fitting at all.
# Usage: python3 tools/photo-sky/verify.py <sky-eq.jpg> <data.js>
import json, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

img, data_js = sys.argv[1:3]
a = np.asarray(Image.open(img).convert('L'), dtype=np.float32); H, W = a.shape
bg = ndimage.median_filter(a, size=11); sig = a - bg
pk = (sig == ndimage.maximum_filter(sig, size=5)) & (sig > 30)
ys, xs = np.nonzero(pk); fl = sig[ys, xs]; top = np.argsort(-fl)[:6000]; xs, ys = xs[top], ys[top]
cxs, cys = [], []
for x, y in zip(xs, ys):
    x0, x1, y0, y1 = max(0, x - 2), min(W, x + 3), max(0, y - 2), min(H, y + 3)
    w = np.clip(sig[y0:y1, x0:x1], 0, None); s = w.sum() or 1; gy, gx = np.mgrid[y0:y1, x0:x1]
    cxs.append((w * gx).sum() / s + 0.5); cys.append((w * gy).sum() / s + 0.5)
D = np.pi / 180
def vec(ra, dec): return np.stack([np.cos(dec * D) * np.cos(ra * D), np.cos(dec * D) * np.sin(ra * D), np.sin(dec * D)], -1)
pv = vec(np.array(cxs) / W * 360, 90 - np.array(cys) / H * 180)
js = subprocess.run(['node', '-e', f"global.window={{}};eval(require('fs').readFileSync({json.dumps(data_js)},'utf8'));process.stdout.write(JSON.stringify(window.ZENITH_DATA.stars))"], capture_output=True, text=True, check=True).stdout
st = np.array([s[:3] for s in json.loads(js)]); st = st[st[:, 2] < 5.0]
cv = vec(st[:, 0], st[:, 1])
d, j = cKDTree(pv).query(cv, distance_upper_bound=12 / 60 * D)  # within 12′
ok = np.isfinite(d)
r = 2 * np.arcsin(d[ok] / 2) / D * 60
print(json.dumps({'stars_brighter_than_5': len(st), 'found_within_12arcmin': int(ok.sum()), 'median_arcmin': round(float(np.median(r)), 2),
                  'p90_arcmin': round(float(np.percentile(r, 90)), 2), 'map_pixel_arcmin': round(360 * 60 / W, 2)}))
