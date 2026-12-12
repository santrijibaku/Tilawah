"""Buat tekstur latar gelap bergaya film untuk video Kata Sufi (100% buatan sendiri,
aman monetisasi). Hasil di public/sufi/:
  latar-<tema>.jpg   (1350x2400, dianimasikan dengan zoom/geser pelan di Remotion)
  asap.png           (lapisan kabut/asap transparan)
  grain-<0..7>.png   (butiran film, berganti tiap frame)

  pip install numpy scipy pillow
  python scripts/buat_tekstur.py
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "sufi"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1350, 2400
rng = np.random.default_rng(7)


def noise(w, h, skala, seed):
    """Noise halus: grid acak diperbesar bikubik."""
    r = np.random.default_rng(seed)
    gw, gh = max(2, int(w / skala) + 2), max(2, int(h / skala) + 2)
    g = Image.fromarray((r.random((gh, gw)) * 255).astype(np.uint8))
    return np.asarray(g.resize((w, h), Image.BICUBIC), dtype=np.float32) / 255.0


def fbm(w, h, skala, oktaf, seed, gain=0.5):
    total, amp, norm = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(oktaf):
        total += amp * noise(w, h, skala / (2 ** o), seed + o * 31)
        norm += amp
        amp *= gain
    return total / norm


def normal(a):
    a = a - a.min()
    return a / (a.max() + 1e-6)


def shading(tinggi, kuat=6.0):
    gy, gx = np.gradient(tinggi)
    return np.clip(0.5 + (gx * -0.6 + gy * -0.8) * kuat * 40, 0, 1)


def vignette(w, h, kuat=0.75):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.sqrt(((x - w / 2) / (w / 2)) ** 2 + ((y - h * 0.45) / (h / 2)) ** 2)
    return np.clip(1 - kuat * d ** 1.8, 0.08, 1)


def simpan(rgb, nama):
    img = Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8))
    img.save(OUT / nama, quality=88)
    print(nama)


def retakan(w, h, jumlah, seed, lebar):
    """Garis retak dari batas sel Voronoi (F2 - F1 kecil)."""
    r = np.random.default_rng(seed)
    titik = r.random((jumlah, 2)) * [w, h]
    y, x = np.mgrid[0:h, 0:w]
    # goyangkan koordinat supaya garis tidak lurus
    gx = (fbm(w, h, 180, 3, seed + 1) - 0.5) * 60
    gy = (fbm(w, h, 180, 3, seed + 2) - 0.5) * 60
    q = np.stack([(x + gx).ravel(), (y + gy).ravel()], 1)
    d, _ = cKDTree(titik).query(q, k=2)
    beda = (d[:, 1] - d[:, 0]).reshape(h, w)
    return np.clip(1 - beda / lebar, 0, 1) ** 1.5


def tanah_retak():
    tanah = fbm(W, H, 260, 6, 11)
    butir = fbm(W, H, 6, 2, 12)
    tinggi = tanah * 0.7 + butir * 0.3
    besar = retakan(W, H, 70, 13, 9)
    kecil = retakan(W, H, 420, 14, 3.5) * 0.7
    cr = np.maximum(besar, kecil)
    tinggi = tinggi - cr * 0.6
    s = shading(tinggi, 7)
    nilai = (0.16 + 0.22 * tanah + 0.10 * butir) * (0.55 + 0.6 * s) * (1 - cr * 0.85)
    nilai *= vignette(W, H)
    rgb = np.stack([nilai * 1.0, nilai * 0.95, nilai * 0.9], -1)
    simpan(rgb, "latar-tanah-retak.jpg")


def pasir_gelap():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    lengkung = fbm(W, H, 420, 4, 21) * 420
    putus = fbm(W, H, 120, 3, 24)
    riak = np.sin((y * 0.9 + x * 0.3 + lengkung) / 6.5) * (0.35 + 0.65 * putus)
    riak2 = np.sin((y * 0.6 - x * 0.35 + lengkung * 1.4) / 15.0) * 0.35
    bukit = fbm(W, H, 700, 3, 22)
    tinggi = (riak + riak2) * 0.012 + bukit * 0.9 + fbm(W, H, 3, 1, 23) * 0.01
    s = shading(tinggi, 9)
    nilai = (0.12 + 0.2 * bukit) * (0.4 + 0.9 * s) * vignette(W, H, 0.8)
    rgb = np.stack([nilai * 1.05, nilai * 0.97, nilai * 0.86], -1)
    simpan(rgb, "latar-pasir-gelap.jpg")


def kosmos():
    neb = fbm(W, H, 600, 6, 31)
    neb2 = fbm(W, H, 300, 5, 32)
    pita = np.exp(-(((np.mgrid[0:H, 0:W][0] - H * 0.42) + (np.mgrid[0:H, 0:W][1] - W / 2) * 0.6) / 520.0) ** 2)
    awan = np.clip((neb - 0.36) * 2.0, 0, 1) ** 1.2 * (0.3 + 0.9 * pita)
    rgb = np.zeros((H, W, 3), np.float32)
    rgb[..., 0] = 0.02 + awan * 0.34 + neb2 * awan * 0.18
    rgb[..., 1] = 0.02 + awan * 0.30
    rgb[..., 2] = 0.03 + awan * 0.42
    r = np.random.default_rng(33)
    n = 2600
    sx, sy = r.integers(0, W, n), r.integers(0, H, n)
    terang = r.random(n) ** 6
    bintang = np.zeros((H, W), np.float32)
    bintang[sy, sx] = 0.5 + terang * 1.5
    bintang = np.asarray(Image.fromarray((bintang * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.0)), np.float32) / 255 * 3.5
    rgb += bintang[..., None] * np.array([0.95, 0.95, 1.0])
    rgb *= vignette(W, H, 0.6)[..., None]
    simpan(rgb, "latar-kosmos.jpg")


def abu():
    a = fbm(W, H, 420, 6, 41)
    b = fbm(W, H, 160, 5, 42)
    asap = np.clip((a * 0.7 + b * 0.3 - 0.45) * 2.4, 0, 1) ** 1.6
    nilai = (0.05 + asap * 0.5 + b * 0.06) * vignette(W, H, 0.6)
    rgb = np.stack([nilai, nilai * 0.98, nilai * 0.95], -1)
    simpan(rgb, "latar-abu.jpg")


def hujan():
    """Permukaan basah gelap: batu halus dengan genangan dan pantulan samar."""
    batu = fbm(W, H, 140, 5, 61)
    genang = np.clip((fbm(W, H, 500, 4, 62) - 0.5) * 3, 0, 1)
    tinggi = batu * (1 - genang * 0.9)
    s = shading(tinggi, 5)
    kilau = genang * (0.5 + 0.5 * fbm(W, H, 60, 3, 63)) * 0.25
    nilai = (0.07 + 0.13 * batu) * (0.5 + 0.6 * s) * (1 - genang * 0.5) + kilau
    nilai *= vignette(W, H, 0.7)
    rgb = np.stack([nilai * 0.86, nilai * 0.95, nilai * 1.08], -1)
    simpan(rgb, "latar-hujan.jpg")


def cahaya():
    """Ruang gelap berkabut dengan sumber cahaya lembut dari atas."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    kabut = fbm(W, H, 380, 6, 71)
    pusat = np.exp(-(((x - W * 0.5) / (W * 0.55)) ** 2 + ((y - H * 0.12) / (H * 0.55)) ** 2))
    nilai = 0.03 + pusat * (0.22 + 0.35 * kabut) + kabut * 0.05
    nilai *= vignette(W, H, 0.55)
    rgb = np.stack([nilai * 1.08, nilai * 1.0, nilai * 0.84], -1)
    simpan(rgb, "latar-cahaya.jpg")


def lapisan_asap():
    w, h = 1080, 1920
    a = fbm(w, h, 380, 5, 51)
    alfa = np.clip((a - 0.48) * 2.6, 0, 1) ** 1.8 * 0.55
    img = np.zeros((h, w, 4), np.uint8)
    img[..., :3] = 225
    img[..., 3] = (alfa * 255).astype(np.uint8)
    Image.fromarray(img, "RGBA").save(OUT / "asap.png", optimize=True)
    print("asap.png")


def grain():
    for i in range(8):
        r = np.random.default_rng(100 + i)
        g = (r.normal(0.5, 0.2, (640, 360)).clip(0, 1) * 255).astype(np.uint8)
        Image.fromarray(g, "L").save(OUT / f"grain-{i}.png", optimize=True)
    print("grain-0..7.png")


if __name__ == "__main__":
    tanah_retak()
    pasir_gelap()
    kosmos()
    abu()
    hujan()
    cahaya()
    lapisan_asap()
    grain()
