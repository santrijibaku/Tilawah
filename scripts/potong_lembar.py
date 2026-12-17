"""Potong lembar sprite AI (latar transparan) menjadi gambar per frame + info jangkar.

Pemakaian: python3 scripts/potong_lembar.py <lembar.png> <jumlah> <folder_keluar>
Menulis <folder>/<i>.png dan <folder>/info.json berisi w, h, kepala (x rata-rata kepala),
tumit (x piksel paling kiri di dasar), kanan (x piksel paling kanan di dasar),
kontak (rentang x bagian yang menyentuh tanah, lihat kontak.py).
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kontak import hitung_kontak
import numpy as np
from PIL import Image

src, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
os.makedirs(out, exist_ok=True)
im = Image.open(src)
a = np.array(im)[:, :, 3]
W = a.shape[1]
colsum = (a > 20).sum(0)
cuts = [0]
for k in range(1, n):
    c = int(W * k / n)
    lo, hi = c - int(W / n * 0.35), c + int(W / n * 0.35)
    # pilih kolom paling kosong; bila beberapa kosong, ambil yang paling dekat tengah
    seg = colsum[lo:hi]
    kandidat = np.where(seg == seg.min())[0]
    cuts.append(lo + int(kandidat[np.argmin(np.abs(kandidat - (c - lo)))]))
cuts.append(W)
info = []
for i in range(n):
    x0, x1 = cuts[i], cuts[i + 1]
    sub = a[:, x0:x1]
    cols = np.where((sub > 20).sum(0) > 0)[0]
    rows = np.where((sub > 20).sum(1) > 0)[0]
    bx0, bx1 = x0 + cols[0], x0 + cols[-1] + 1
    y0, y1 = rows[0], rows[-1] + 1
    crop = im.crop((bx0, y0, bx1, y1))
    crop.save(f"{out}/{i}.png")
    sa = np.array(crop)[:, :, 3]
    h, w = sa.shape
    ys, xs = np.where(sa[: max(4, int(h * 0.12)), :] > 60)
    xb = np.where((sa[int(h * 0.94):, :] > 60).sum(0) > 0)[0]
    info.append({"w": int(w), "h": int(h), "kepala": round(float(xs.mean()), 1), "tumit": int(xb[0]), "kanan": int(xb[-1]), "kontak": hitung_kontak(sa)})
json.dump(info, open(f"{out}/info.json", "w"), indent=1)
print(src, cuts)
for i, d in enumerate(info):
    print(" ", i, d)
