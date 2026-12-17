"""Hitung titik kontak tokoh dengan tanah (telapak kaki / kain yang menyentuh tanah).

kontak = daftar [x0, x1] (piksel, koordinat gambar) dari bagian tokoh yang berada di dasar gambar.
Dipakai untuk menggambar bayangan kontak tepat di bawah kaki, agar tokoh terasa menapak.

Pemakaian: python3 scripts/kontak.py <folder> [<folder> ...]   (memperbarui <folder>/info.json)
"""
import json, sys
import numpy as np
from PIL import Image


def hitung_kontak(alpha: np.ndarray) -> list:
    h = alpha.shape[0]
    tebal = max(4, int(h * 0.015))
    cols = np.where((alpha[h - tebal:, :] > 90).sum(0) > 0)[0]
    if len(cols) == 0:
        return []
    kel, s, p = [], cols[0], cols[0]
    for c in cols[1:]:
        if c - p > 6:
            kel.append([int(s), int(p) + 1])
            s = c
        p = c
    kel.append([int(s), int(p) + 1])
    return [k for k in kel if k[1] - k[0] >= 6]


if __name__ == "__main__":
    for folder in sys.argv[1:]:
        p = f"{folder}/info.json"
        info = json.load(open(p))
        for i, d in enumerate(info):
            a = np.array(Image.open(f"{folder}/{i}.png").convert("RGBA"))[:, :, 3]
            d["kontak"] = hitung_kontak(a)
        json.dump(info, open(p, "w"), indent=1)
        print(folder, [d["kontak"] for d in info])
