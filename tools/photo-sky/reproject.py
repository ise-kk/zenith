# Photo sky (prototype): redraw the ESO/S. Brunier panorama as an equirectangular map in J2000 equatorial coordinates
# (u = RA / 360 growing to the right, v = (90 - Dec) / 180), with the rotation and the smooth distortion found by fit.py
# taken out, so the app can sample it directly. Usage:
#   python3 tools/photo-sky/reproject.py <eso0932a.jpg> <fit.json> <fit-resid.npy> <out.jpg> [width=4096] [quality=85]
import json, sys
import numpy as np
from PIL import Image
from scipy import ndimage
from scipy.spatial import cKDTree

img_path, fit_path, resid_path, out_path = sys.argv[1:5]
OW = int(sys.argv[5]) if len(sys.argv) > 5 else 4096
Q = int(sys.argv[6]) if len(sys.argv) > 6 else 85
OH = OW // 2
Image.MAX_IMAGE_PIXELS = None
src = np.asarray(Image.open(img_path).convert('RGB'), dtype=np.float32)
H, W = src.shape[:2]
R = np.array(json.load(open(fit_path))['R'])
res = np.load(resid_path)  # [photo-frame unit vector (3), dx, dy (photo px)] per matched star
D = np.pi / 180
M = np.array([[-0.0548755604, -0.8734370902, -0.4838350155], [0.4941094279, -0.4448296300, 0.7469822445], [-0.8676661490, -0.1980763734, 0.4559837762]])

# distortion field on a 1-degree grid over the sphere: Gaussian-weighted mean of the star offsets (sigma 3 deg)
gl, gb = np.meshgrid(np.arange(-180, 180, 1.0) + 0.5, np.arange(90, -90, -1.0) - 0.5)
gv = np.stack([np.cos(gb * D) * np.cos(gl * D), np.cos(gb * D) * np.sin(gl * D), np.sin(gb * D)], -1).reshape(-1, 3)
tree = cKDTree(res[:, :3])
dist, idx = tree.query(gv, k=24)
ang = 2 * np.arcsin(np.clip(dist / 2, 0, 1)) / D
w = np.exp(-0.5 * (ang / 3.0) ** 2) + 1e-9
fx = ((res[idx, 3] * w).sum(1) / w.sum(1)).reshape(gl.shape)
fy = ((res[idx, 4] * w).sum(1) / w.sum(1)).reshape(gl.shape)

out = np.zeros((OH, OW, 3), np.uint8)
for r0 in range(0, OH, 256):  # in strips to keep memory low
    r1 = min(OH, r0 + 256)
    yy, xx = np.mgrid[r0:r1, 0:OW]
    ra = (xx + 0.5) / OW * 360 * D; dec = (90 - (yy + 0.5) / OH * 180) * D
    v = np.stack([np.cos(dec) * np.cos(ra), np.cos(dec) * np.sin(ra), np.sin(dec)], -1)
    p = v @ M.T @ R.T
    l = np.arctan2(p[..., 1], p[..., 0]) / D; b = np.arcsin(np.clip(p[..., 2], -1, 1)) / D
    x = W / 2 - l * W / 360; y = H / 2 - b * H / 180
    # distortion offset at this point (field grid: column = l + 180, row = 90 - b)
    gi = np.stack([np.clip(90 - b - 0.5, 0, 179), np.mod(l + 180 - 0.5, 360)])
    x = x + ndimage.map_coordinates(fx, gi, order=1, mode='wrap')
    y = y + ndimage.map_coordinates(fy, gi, order=1, mode='nearest')
    x = np.mod(x - 0.5, W); y = np.clip(y - 0.5, 0, H - 1)
    for c in range(3):
        out[r0:r1, :, c] = np.clip(ndimage.map_coordinates(src[..., c], [y, x], order=3, mode='wrap'), 0, 255)
Image.fromarray(out).save(out_path, quality=Q, optimize=True, progressive=True)
print(out_path, OW, OH)
