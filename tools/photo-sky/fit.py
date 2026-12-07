# Photo sky (prototype): how well does the ESO/S. Brunier Milky Way panorama (eso0932a, 6000x3000, CC BY 4.0) line up
# with the real sky? The image is an equirectangular map in galactic coordinates (l = 0 in the middle, l growing to the
# left), but slightly turned. This script finds the stars in the photo, matches them with the catalogue (data.js),
# fits the rotation, and reports how far each star still is from where it should be — over the whole sky.
# Usage: python3 tools/photo-sky/fit.py <eso0932a.jpg> <data.js> <out.json>
import json, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage

img_path, data_js, out_path = sys.argv[1:4]
Image.MAX_IMAGE_PIXELS = None
im = np.asarray(Image.open(img_path).convert('RGB'), dtype=np.float32)
H, W = im.shape[:2]
lum = im.mean(axis=2)
# stars: bright, small peaks over the local background (the Milky Way glow is removed by a wide median)
bg = ndimage.median_filter(lum[::2, ::2], size=15)
bg = np.kron(bg, np.ones((2, 2)))[:H, :W]
sig = lum - bg
peaks = (sig == ndimage.maximum_filter(sig, size=7)) & (sig > 40)
ys, xs = np.nonzero(peaks)
flux = sig[ys, xs]
print('peaks', len(xs), file=sys.stderr)
# centroid (flux-weighted, 5x5) for sub-pixel positions
cx, cy = [], []
for x, y in zip(xs, ys):
    x0, x1, y0, y1 = max(0, x - 2), min(W, x + 3), max(0, y - 2), min(H, y + 3)
    w = np.clip(sig[y0:y1, x0:x1], 0, None); s = w.sum() or 1
    gy, gx = np.mgrid[y0:y1, x0:x1]
    cx.append((w * gx).sum() / s); cy.append((w * gy).sum() / s)
cx, cy = np.array(cx), np.array(cy)

D = np.pi / 180
M = np.array([[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]])
js = subprocess.run(['node', '-e', f"global.window={{}};eval(require('fs').readFileSync({json.dumps(data_js)},'utf8'));process.stdout.write(JSON.stringify(window.ZENITH_DATA.stars))"], capture_output=True, text=True, check=True).stdout
stars = np.array([s[:3] for s in json.loads(js)])
cat = stars[stars[:, 2] < 5.0]  # bright enough to be clear in the photo
ra, dec = cat[:, 0] * D, cat[:, 1] * D
veq = np.stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)], 1)
vg = veq @ M.T  # galactic unit vectors

def to_px(v):
    l = np.arctan2(v[:, 1], v[:, 0]) / D; b = np.arcsin(np.clip(v[:, 2], -1, 1)) / D
    l = np.where(l > 180, l - 360, l)
    return W / 2 - l * W / 360, H / 2 - b * H / 180
def from_px(x, y):
    l = (W / 2 - x) * 360 / W; b = (H / 2 - y) * 180 / H
    return np.stack([np.cos(b * D) * np.cos(l * D), np.cos(b * D) * np.sin(l * D), np.sin(b * D)], 1)
from scipy.spatial import cKDTree
# only the brightest peaks: with every faint star in the list a wrong neighbour is always close by
top = np.argsort(-flux)[:6000]
cx, cy = cx[top], cy[top]
tree = cKDTree(np.stack([cx, cy], 1))
Pv = from_px(cx, cy)
# start from the turn found by hand on 40 bright stars (about 3.75 deg): photo = R @ galactic
R = np.array([[0.998025, 0.055746, -0.028958], [-0.055207, 0.998292, 0.019115], [0.029974, -0.017478, 0.999398]])
for win in (20, 12, 8, 6, 5, 5):
    px, py = to_px(vg @ R.T)
    d, j = tree.query(np.stack([px, py], 1), distance_upper_bound=win)
    ok = np.isfinite(d)
    A, B = vg[ok], Pv[j[ok]]
    # Kabsch: rotation that best maps catalogue (galactic) onto the photo's frame
    U, S, Vt = np.linalg.svd(B.T @ A)
    R = U @ np.diag([1, 1, np.linalg.det(U @ Vt)]) @ Vt
    print('window', win, 'matched', ok.sum(), file=sys.stderr)
# residuals on the sphere, in arcminutes
px, py = to_px(vg @ R.T)
d, j = tree.query(np.stack([px, py], 1), distance_upper_bound=5)
ok = np.isfinite(d)
pv = (vg @ R.T)[ok]; qv = Pv[j[ok]]
res = np.arccos(np.clip((pv * qv).sum(1), -1, 1)) / D * 60
lb = vg[ok]; b = np.arcsin(np.clip(lb[:, 2], -1, 1)) / D
eqd = cat[ok][:, 1]
report = {'matched': int(ok.sum()), 'of': len(cat), 'rotation_deg': float(np.degrees(np.arccos((np.trace(R) - 1) / 2))),
          'median_arcmin': float(np.median(res)), 'p90_arcmin': float(np.percentile(res, 90)), 'max_arcmin': float(res.max()),
          'pixel_arcmin': 360 * 60 / W, 'by_dec': {}, 'R': R.tolist()}
for lo, hi in ((-90, -60), (-60, -30), (-30, 0), (0, 30), (30, 60), (60, 90)):
    s = (eqd >= lo) & (eqd < hi)
    if s.sum(): report['by_dec'][f'{lo}..{hi}'] = [int(s.sum()), round(float(np.median(res[s])), 2), round(float(np.percentile(res[s], 90)), 2)]
json.dump(report, open(out_path, 'w'), indent=1)
print(json.dumps({k: v for k, v in report.items() if k != 'R'}, indent=1))

# is what is left a smooth, correctable pattern (lens / mosaic seams) or just scatter? compare each star's offset with
# the median offset of its 15 nearest neighbours on the sky
dxy = np.stack([cx[j[ok]] - px[ok], cy[j[ok]] - py[ok]], 1)
nb = cKDTree(pv).query(pv, k=16)[1][:, 1:]
smooth = np.median(dxy[nb], axis=1)
left = dxy - smooth
pxm = 360 * 60 / W
print(json.dumps({'smooth_part_median_arcmin': round(float(np.median(np.hypot(*smooth.T)) * pxm), 2),
                  'smooth_part_p90_arcmin': round(float(np.percentile(np.hypot(*smooth.T), 90) * pxm), 2),
                  'after_removing_smooth_median_arcmin': round(float(np.median(np.hypot(*left.T)) * pxm), 2)}), file=sys.stderr)
np.save(out_path.replace('.json', '-resid.npy'), np.concatenate([pv, dxy], 1))
