"""Potong satu pose tokoh menjadi wayang 3 bagian (badan, kaki kiri, kaki kanan) untuk gerak jalan buatan sendiri (0 kredit).

Pemakaian: python3 scripts/potong_wayang.py <pose.png> <folder_keluar> <y_potong> <x_tengah> [terang_jubah=100]
- kaki-kiri/kanan: piksel di bawah y_potong yang GELAP (kulit, sandal; kecerahan <= terang_jubah), dibelah di x_tengah
- badan    : semua piksel lain (termasuk ujung jubah yang terang di bawah y_potong) -> jubah tidak ikut terbawa kaki
Kaki digambar DI BELAKANG badan.
Semua keluaran berukuran sama dengan pose asli, jadi titik jangkarnya sama.
"""
import sys, os
import numpy as np
from PIL import Image

src, out, yp, xt = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
terang = int(sys.argv[5]) if len(sys.argv) > 5 else 100
a = np.array(Image.open(src).convert('RGBA'))
h, w = a.shape[:2]
os.makedirs(out, exist_ok=True)
lum = a[:, :, :3].astype(int).mean(axis=2)
yy = np.arange(h)[:, None].repeat(w, 1)
kakiM = (yy >= yp) & (lum <= terang)
badan = a.copy(); badan[kakiM, 3] = 0
kiri = a.copy(); kiri[~kakiM, 3] = 0; kiri[:, xt:, 3] = 0
kanan = a.copy(); kanan[~kakiM, 3] = 0; kanan[:, :xt, 3] = 0
for n, img in (('badan', badan), ('kaki-kiri', kiri), ('kaki-kanan', kanan)):
    Image.fromarray(img).save(f'{out}/{n}.png')
print(w, h)
