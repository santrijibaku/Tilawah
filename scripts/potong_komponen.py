"""Potong lembar sprite berdasarkan komponen terhubung (untuk sosok yang tumpang tindih batas sel).

Pemakaian: python3 scripts/potong_komponen.py <lembar.png> <jumlah> <folder_keluar>
N komponen terbesar = sosok; serpihan kecil ikut sosok terdekat. Urutan kiri -> kanan.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kontak import hitung_kontak
import numpy as np
from PIL import Image
import cv2

src, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
os.makedirs(out, exist_ok=True)
im = Image.open(src).convert('RGBA')
arr = np.array(im)
a = arr[:, :, 3]
k, lab, stat, pus = cv2.connectedComponentsWithStats((a > 20).astype(np.uint8), connectivity=8)
luas = stat[1:, cv2.CC_STAT_AREA]
besar = (np.argsort(luas)[::-1][:n] + 1).tolist()
besar.sort(key=lambda b: pus[b][0])
# jarak tiap piksel ke sosok terdekat
jarak = [cv2.distanceTransform((lab != b).astype(np.uint8), cv2.DIST_L2, 5) for b in besar]
milik = np.argmin(np.stack(jarak), axis=0)
info = []
for i in range(n):
    m = (milik == i) & (a > 0)
    # buang serpihan yang jauh (> 60 px) dari sosok
    m &= jarak[i] < 60
    sub = arr.copy(); sub[:, :, 3] = np.where(m, a, 0)
    ys, xs = np.where(sub[:, :, 3] > 20)
    crop = Image.fromarray(sub).crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    crop.save(f"{out}/{i}.png")
    sa = np.array(crop)[:, :, 3]
    h, w = sa.shape
    yy, xx = np.where(sa[: max(4, int(h * 0.12)), :] > 60)
    xb = np.where((sa[int(h * 0.94):, :] > 60).sum(0) > 0)[0]
    info.append({"w": int(w), "h": int(h), "kepala": round(float(xx.mean()), 1), "tumit": int(xb[0]), "kanan": int(xb[-1]), "kontak": hitung_kontak(sa)})
json.dump(info, open(f"{out}/info.json", "w"), indent=1)
for i, d in enumerate(info):
    print(" ", i, d)
