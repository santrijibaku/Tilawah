"""Ubah lukisan latar/sprite menjadi gaya CEL ANIME + CAT AIR (sekali proses, 0 kredit, render tetap cepat).

Pemakaian: python3 scripts/gaya_celair.py <masuk.png> <keluar.png> [--sprite]
- cel   : warna diratakan (mean-shift + kuantisasi lembut) dan garis tinta tipis dari tepi
- cat air: tepi pigmen lebih gelap, butiran kertas, sedikit luntur warna, langit lebih cerah
Alfa (sprite transparan) dipertahankan.
"""
import sys
import numpy as np, cv2

def kertas(h, w, seed=7):
    rng = np.random.default_rng(seed)
    n = rng.normal(0, 1, (h // 4 + 1, w // 4 + 1)).astype(np.float32)
    n = cv2.resize(n, (w, h), interpolation=cv2.INTER_CUBIC)
    halus = cv2.GaussianBlur(rng.normal(0, 1, (h, w)).astype(np.float32), (0, 0), 1.2)
    return 1 + 0.035 * n + 0.025 * halus

def gaya(img, sprite=False):
    alfa = img[:, :, 3] if img.shape[2] == 4 else None
    bgr = img[:, :, :3]
    h, w = bgr.shape[:2]
    # 1) ratakan warna seperti cel: mean-shift lalu kuantisasi lembut per kanal
    datar = cv2.pyrMeanShiftFiltering(bgr, sp=9 if sprite else 12, sr=22 if sprite else 26)
    lab = cv2.cvtColor(datar, cv2.COLOR_BGR2LAB).astype(np.float32)
    L = lab[:, :, 0]
    tingkat = 7.0
    Lq = np.round(L / 255 * tingkat) / tingkat * 255
    lab[:, :, 0] = 0.55 * Lq + 0.45 * L  # setengah cel, setengah gradasi lembut (cat air)
    lab[:, :, 1:] = 128 + (lab[:, :, 1:] - 128) * 1.12  # warna sedikit lebih segar
    datar = cv2.cvtColor(np.clip(lab, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR).astype(np.float32) / 255
    # 2) tepi pigmen cat air: area warna sedikit lebih gelap di pinggirnya
    abu = cv2.cvtColor((datar * 255).astype(np.uint8), cv2.COLOR_BGR2GRAY)
    tepi = cv2.Canny(cv2.GaussianBlur(abu, (0, 0), 1.6), 30, 80).astype(np.float32) / 255
    rim = cv2.GaussianBlur(tepi, (0, 0), 2.2)
    datar *= (1 - 0.18 * np.clip(rim * 3, 0, 1))[:, :, None]
    # 3) garis tinta tipis (cel), warnanya coklat tua, tidak hitam pekat
    garis = cv2.GaussianBlur(tepi, (0, 0), 0.7)
    tinta = np.array([0.10, 0.13, 0.20], np.float32)  # BGR coklat tua
    kuat = np.clip(garis * (0.9 if sprite else 0.55), 0, 1)[:, :, None]
    datar = datar * (1 - kuat) + tinta * kuat
    # 4) luntur warna & butiran kertas
    luntur = cv2.GaussianBlur(datar, (0, 0), 3)
    datar = 0.85 * datar + 0.15 * luntur
    if not sprite:
        datar *= kertas(h, w)[:, :, None]
    keluar = (np.clip(datar, 0, 1) * 255).astype(np.uint8)
    if alfa is not None:
        keluar = np.dstack([keluar, alfa])
    return keluar

if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    img = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    cv2.imwrite(dst, gaya(img, '--sprite' in sys.argv))
