"""Susun video panjang Safinah (16:9) dari klip yang SUDAH ada. Tidak membuat suara atau teks baru.

Pakai: python3 scripts/buat_panjang_safinah.py      (butuh ffmpeg + numpy)
Hasil: src/panjang-safinah.json (garis waktu) + public/narasi/panjang-safinah-air/gabungan.mp3
Potongan audio dipilih memakai waktu kata di public/narasi/safinah-<id>/waktu.json.
"""
import json, re, subprocess
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
VIDEO = {v["id"]: v for v in json.loads((ROOT / "src/safinah.json").read_text("utf-8"))["video"]}
WAKTU, WAV = {}, {}

def waktu(i):
    if i not in WAKTU:
        WAKTU[i] = json.loads((ROOT / f"public/narasi/safinah-{i}/waktu.json").read_text("utf-8"))
    return WAKTU[i]

def wav(i, jenis):
    """Audio mono; bacaan Arab & narasi disamakan kerasnya (RMS bagian bersuara)."""
    if (i, jenis) not in WAV:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / f"public/narasi/safinah-{i}/{jenis}.mp3"),
                            "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, np.float32).copy()
        x *= 0.09 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))
        WAV[i, jenis] = x
    return WAV[i, jenis]

potongan = []   # (mulai, sampel)
adegan, klip = [], []
t = 0.0

def sunyi(x, d, kiri, kanan):
    """Titik paling sunyi di sekitar detik d (waktu kata ElevenLabs bisa meleset sedikit)."""
    c = np.arange(max(0.0, d - kiri), min(len(x) / SR, d + kanan), 0.005)
    if not len(c): return d
    e = [np.sqrt(np.mean(x[max(0, int((q - 0.012) * SR)):int((q + 0.012) * SR)] ** 2)) for q in c]
    ok = [q for q, v in zip(c, e) if v <= min(e) + 0.0015]     # dari yang sama sunyinya, ambil yang terdekat
    return float(min(ok, key=lambda q: abs(q - d)))

def bunyi(i, jenis, a, b, mulai):
    if i not in klip: klip.append(i)
    a0 = a; a = sunyi(wav(i, jenis), a, 0.22, 0.1); b = sunyi(wav(i, jenis), b, 0.1, 0.22); mulai += a - a0
    x = wav(i, jenis)[int(a * SR):int(b * SR)].copy()
    n = min(int(0.012 * SR), len(x) // 2)
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    potongan.append((mulai, x))
    return mulai + (b - a)

def kalimat(i, id_):
    return next(k for k in waktu(i)["kalimat"] if k["id"] == id_)

def kata_narasi(i, id_, a=0, b=None):
    k = kalimat(i, id_)["kata"][a:b]
    return k[0][1], k[-1][2]

def ucap(i, id_, mulai, a=0, b=None, tarik=0):
    """Bunyikan kata ke-a..b dari satu kalimat narasi. Hasil: [mulai, selesai] di garis waktu.
    tarik: ikutkan sekian kata sebelumnya bila kata itu menyatu bunyinya (waktu yang dilaporkan tetap dari kata ke-a)."""
    x, y = kata_narasi(i, id_, a, b)
    x0 = x; mulai0 = mulai
    if tarik: x = kata_narasi(i, id_, a - tarik, b)[0]; mulai -= x0 - x
    # beri napas sedikit di ujung, tetapi jangan sampai menyentuh kata tetangga
    semua = [k for q in waktu(i)["kalimat"] for k in q["kata"]]
    kiri = max([k[2] for k in semua if k[2] <= x + 1e-6] or [0]); kanan = min([k[1] for k in semua if k[1] >= y - 1e-6] or [y + 0.15])
    p, q = min(0.06, (x - kiri) / 2), min(0.15, (kanan - y) / 2)
    bunyi(i, "narasi", x - p, y + q, mulai - p)
    return [round(mulai0, 3), round(mulai0 + y - x0, 3)]

def tambah(jenis, mulai, selesai, **isi):
    global t
    adegan.append({"jenis": jenis, "mulai": round(mulai, 3), "selesai": round(selesai, 3), **isi})
    t = selesai

def baris(i, poin):
    """Teks satu poin (atau 'pembuka') + indeks kata Arabnya di waktu.json."""
    v = VIDEO[i]
    b = [v["arab"]["fasal"], v["arab"]["pembuka"], *v["arab"]["poin"]]
    n = [len(x.split()) for x in b]
    j = 1 if poin == "pembuka" else poin + 1
    awal = sum(n[:j])
    ter = v["terjemah"]["pembuka"] if poin == "pembuka" else v["terjemah"]["poin"][poin - 1]
    return b[j], awal, awal + n[j], ter

def poin(i, p, bagian, nomor=None):
    """Satu layar: matan Arab dibacakan dulu, lalu terjemahnya."""
    global t
    v = VIDEO[i]
    arab, a, b, ter = baris(i, p)
    kata = waktu(i)["arab"]["kata"][a:b]
    sama = lambda s: re.sub(r"[.،:؛\s]", "", s).replace("إِلٰه", "إِلَه")
    assert [sama(k[0]) for k in kata] == [sama(w) for w in arab.split()], (i, p)
    m = t + 0.7
    x = kata[0][1]
    sesudah = waktu(i)["arab"]["kata"][b:b + 1]
    ujung = min(kata[-1][2] + 0.2, (sesudah[0][1] + kata[-1][2]) / 2 if sesudah else 1e9)
    bunyi(i, "arab", max(0, x - 0.02), ujung, m - 0.02)
    akhir_arab = m + kata[-1][2] - x
    tw = ucap(i, "pembuka" if p == "pembuka" else f"poin{p}", akhir_arab + 0.8)
    tambah("poin", t, tw[1] + 0.9, bagian=bagian, no=v["nomor"], judul=v["judul"], angka=nomor, arab=arab,
           kata=[round(m + k[1] - x, 3) for k in kata], akhir_arab=round(akhir_arab, 3), terjemah=ter, waktu=tw)

# ---------- Bab air ----------
DAFTAR = [
    {"judul": "Air ada dua macam", "ket": "No. 8 · Macam-macam Air"},
    {"judul": "Jika kejatuhan najis", "ket": "No. 8 · Macam-macam Air"},
    {"judul": "Air dalam pembahasan lain", "ket": "No. 10, 11, 14, 17 & 20"},
]
ucap("08-1", "judul", 0.15, 0, 6)     # "Safinatun Najah. Pembahasan kedelapan: Macam-macam Air."
tambah("judul", 0, 5.0, judul="Macam-macam Air", judul_arab=VIDEO["08-1"]["judul_arab"], bab="BAB II · THAHARAH", daftar=DAFTAR)

def kartu_bagian(n, i):
    ucap(i, "judul", t + 0.5, -2, None)     # "Bagian satu." dst.
    tambah("bagian", t, t + 2.4, bagian=n, dari=3, **DAFTAR[n - 1])

kartu_bagian(1, "08-1"); poin("08-1", 1, 1)
kartu_bagian(2, "08-2"); poin("08-2", 1, 2)
kartu_bagian(3, "11-3")

def pembahasan(i, a, b):
    """Kartu kecil judul pembahasan, dengan suara judul dari klipnya."""
    w = ucap(i, "judul", t + 0.4, a, b)
    v = VIDEO[i]
    tambah("pembahasan", t, w[1] + 0.6, bagian=3, no=v["nomor"], judul=v["judul"], judul_arab=v["judul_arab"])

pembahasan("10", 2, None);    poin("10", 2, 3, 2)
pembahasan("11-1", 2, -2);    poin("11-1", 4, 3, 4); poin("11-2", 1, 3, 5); poin("11-3", 1, 3, 8)
pembahasan("14-1", 2, -2);    poin("14-1", "pembuka", 3); [poin("14-1", n, 3, n) for n in (1, 2, 3)]
pembahasan("17", 2, None);    poin("17", 3, 3, 3)
pembahasan("20-1", 2, -2);    poin("20-1", 1, 3); poin("20-1", 2, 3)
if VIDEO["20-2"]["terjemah"]["pembuka"]: poin("20-2", "pembuka", 3)
[poin("20-2", n + 1, 3, 1 + n) for n in range(len(VIDEO["20-2"]["terjemah"]["poin"]))]
poin("20-3", 1, 3, 2)

# ---------- Ringkasan: kalimat yang sama dari Bagian 1 & 2, disusun sebagai tabel ----------
def cari(i, awal, akhir):
    k = [w[0].strip(".,:") for w in kalimat(i, "poin1")["kata"]]
    A, B = awal.split(), akhir.split()
    f = lambda q, s: next(n for n in range(s, len(k)) if k[n:n + len(q)] == q)
    a = f(A, 0); return a, f(B, a) + len(B)
mulai = t; s = t + 1.2; sel = []
for i, a, b, isi in [
    ("08-1", "Air yang sedikit adalah", "dua qullah", "kurang dari dua qullah"),
    ("08-2", "Air yang sedikit akan", "tidak berubah", "menjadi najis jika kejatuhan najis ke dalamnya, sekalipun tidak berubah"),
    ("08-1", "air yang banyak adalah", "atau lebih", "sampai dua qullah atau lebih"),
    ("08-2", "air yang banyak maka", "atau baunya", "tidak akan menjadi najis kecuali air tersebut telah berubah rasa, warna atau baunya"),
]:
    w = ucap(i, "poin1", s, *cari(i, a, b), tarik=1 if a == "air yang banyak maka" else 0);   # "Adapun"
    sel.append({"isi": isi, "waktu": w}); s = w[1] + 0.8
tambah("ringkasan", mulai, s + 1.6, sel=sel)

a = ucap("08-2", "simpan", t + 0.8); b = ucap("08-2", "bagikan", a[1] + 0.35)
tambah("penutup", t, b[1] + 1.8, judul="Macam-macam Air", teks=[
    {"isi": "Simpan video ini,", "waktu": a}, {"isi": "dan bagikan ke orang yang kamu sayang.", "waktu": b}])

# ---------- Tulis ----------
N = int(round(t * 30)); durasi = N / 30
adegan[-1]["selesai"] = durasi
mix = np.zeros(int(durasi * SR), np.float32)
for m, x in potongan:
    j = int(m * SR); mix[j:j + len(x)] += x
out = ROOT / "public/narasi/panjang-safinah-air"; out.mkdir(parents=True, exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af",
                "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", str(SR), "-b:a", "160k", str(out / "gabungan.mp3")], input=mix.tobytes(), check=True)
(ROOT / "src/panjang-safinah.json").write_text(json.dumps({"id": "air", "durasi": durasi, "klip": klip,
    "rekaman": "narasi/panjang-safinah-air/gabungan.mp3", "adegan": adegan}, ensure_ascii=False, indent=1), "utf-8")
print("durasi", durasi, "klip", klip)
for a in adegan: print(f"{int(a['mulai']//60)}:{a['mulai']%60:05.2f} {a['jenis']:11s} {a['selesai']-a['mulai']:5.1f}s", a.get("judul", ""), a.get("angka") or "", a.get("terjemah", "")[:60])
