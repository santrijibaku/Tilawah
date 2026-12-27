"""Susun video panjang penjelasan Syekh Nawawi (Kasyifatus Saja) untuk satu bab Safinah.

Pakai: python3 scripts/buat_syarah.py rukun-islam
Naskah: naskah/panjang/<id>.json. Narasi: public/narasi/syarah-<id>/ (waktu per kata di waktu.json).
Hanya matan (rekaman lama safinah-NN) dan hadis yang dibacakan dalam bahasa Arab; kutipan syarah hanya tampil.
Koreksi: rekam ulang berkas itu saja, perbarui waktu.json, jalankan lagi.
Hasil: src/syarah/<id>.json + public/narasi/syarah-<id>/gabungan.mp3
"""
import json, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
N = ROOT / "public/narasi"
ID = sys.argv[1]
D = json.loads((ROOT / f"naskah/panjang/{ID}.json").read_text("utf-8"))
W = json.loads((N / f"syarah-{ID}/waktu.json").read_text("utf-8"))["kata"]
MATAN = json.loads((N / f"safinah-{D['matan']}/waktu.json").read_text("utf-8"))["arab"]["kata"]
TUTUP = {q["id"]: q["kata"] for q in json.loads((N / "safinah-08-2/waktu.json").read_text("utf-8"))["kalimat"]}
_wav, potongan, adegan, t = {}, [], [], 0.0

def wav(f):
    if f not in _wav:
        r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(N / f), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True)
        x = np.frombuffer(r.stdout, np.float32).copy()
        _wav[f] = x * (0.09 / np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2)))
    return _wav[f]

def sunyi(x, d, kiri, kanan):
    """Titik paling sunyi di sekitar detik d."""
    d = min(d, len(x) / SR - 0.02)
    c = np.arange(max(0.0, d - kiri), max(d - kiri, min(len(x) / SR, d + kanan)) + 0.001, 0.005)
    e = [np.sqrt(np.mean(x[max(0, int((q - 0.012) * SR)):int((q + 0.012) * SR) + 1] ** 2)) for q in c]
    return float(min((q for q, v in zip(c, e) if v <= min(e) + 0.0015), key=lambda q: abs(q - d)))

def bunyi(f, semua, i, j, mulai):
    """Bunyikan kata i..j; hasil: kata dengan waktu di garis waktu video."""
    x = wav(f); kata = semua[i:j]; a, b = kata[0][1], kata[-1][2]
    kiri = semua[i - 1][2] if i else 0.0; kanan = semua[j][1] if j < len(semua) else len(x) / SR
    p = sunyi(x, a - min(0.05, (a - kiri) / 2), min(0.15, max(0.0, a - kiri)), 0.03) if i else max(0.0, a - 0.35)
    q = sunyi(x, b + min(0.1, (kanan - b) / 2), 0.02, min(0.2, max(0.0, kanan - b)))
    y = x[int(p * SR):int(q * SR)].copy(); n = int(0.01 * SR)
    y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n)
    potongan.append((mulai + p - a, y))
    return [[k[0], round(k[1] - a + mulai, 3), round(k[2] - a + mulai, 3)] for k in kata]

def betulkan_awal():
    """Waktu mulai kata sesudah jeda kadang tercatat terlambat (awal kata terpotong): mundurkan sampai bunyinya benar-benar mulai."""
    for n, w in W.items():
        x = wav(f"syarah-{ID}/{n}.mp3")
        keras = lambda d: np.sqrt(np.mean(x[max(0, int((d - 0.01) * SR)):int((d + 0.01) * SR) + 1] ** 2)) > 0.007
        for i in range(1, len(w)):
            if w[i][1] - w[i - 1][2] <= 0.3: continue
            s = w[i][1]
            while s > w[i - 1][2] + 0.1 and keras(s): s -= 0.01
            if w[i][1] - s > 0.05: print(f"awal kata dibetulkan: {n} {w[i][0]} {w[i][1]:.2f} -> {s:.2f}"); w[i][1] = round(s, 3)
betulkan_awal()

def lafal(teks):
    for a, b in D["ucapan"].items(): teks = teks.replace(a, b)
    return teks

letak = {}
def ucap(nama, teks, mulai):
    """Ucapkan kalimat berikutnya dari rekaman; kata di layar memakai ejaan naskah."""
    i = letak.get(nama, 0); w = teks.split(); j = i + len(w)
    assert [k[0] for k in W[nama][i:j]] == lafal(teks).split(), (nama, teks, W[nama][i:j])
    letak[nama] = j
    k = bunyi(f"syarah-{ID}/{nama}.mp3", W[nama], i, j, mulai)
    h, n = [], 0
    while n < len(w):
        if w[n].lower() == "shallallahu": h.append(["ﷺ" + (":" if w[n + 2][-1] == ":" else ""), k[n][1], k[n + 2][2]]); n += 3
        else: h.append([w[n], k[n][1], k[n][2]]); n += 1
    return h

def ganti(nama, baru, teks, mulai):
    """Kalimat yang direkam ulang: ambil dari berkas `baru`, lewati kata yang sama di rekaman lama."""
    if not baru: return ucap(nama, teks, mulai)
    letak[nama] = letak.get(nama, 0) + len(teks.split())
    return ucap(baru, teks, mulai)

def petik(k):
    k[0][0] = "“" + k[0][0]; k[-1][0] += "”"; return k

def tambah(jenis, selesai, **isi):
    global t
    adegan.append({"jenis": jenis, "mulai": round(t, 3), "selesai": round(selesai, 3), **isi}); t = selesai

ANGKA = ["satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan"]
s = 0.35; kal = []
for q in D["hook"]: kal.append(ucap("pembuka", q, s)); s = kal[-1][-1][2] + 0.45
tambah("hook", s + 0.2, kalimat=kal)
k = ucap("pembuka", D["hook_judul"], t + 0.3)
tambah("judul", k[-1][2] + 1.4, daftar=[b.get("pendek", b["judul"]) for b in D["bagian"]])
for n, b in enumerate(D["bagian"], 1):
    f = f"bagian{n}"
    k = ucap(f, f"Bagian {ANGKA[n - 1]}. {b['judul']}.", t + 0.5)
    tambah("bagian", k[-1][2] + 1.2, bagian=n, judul=b["judul"])
    for q in b["segmen"]:
        if "matan" in q:
            ar = bunyi(f"safinah-{D['matan']}/arab.mp3", MATAN, *q["matan"], t + 0.8)
            k = ucap(f, q["teks"], ar[-1][2] + 0.8)
            tambah("matan", k[-1][2] + 1.1, bagian=n, label="MATAN SAFINATUN NAJAH", arab=ar, teks=k)
        elif "hadis" in q:
            h = "hadis-" + q["hadis"]
            buka = ucap(f, q["buka"], t + 0.7)
            ar = bunyi(f"syarah-{ID}/{h}.mp3", W[h], 0, len(W[h]), buka[-1][2] + 0.6)
            k = petik(ganti(f, q.get("rekam_arti"), q["arti"], ar[-1][2] + 0.7)); x = {}
            if q.get("teks"): x["teks2"] = ucap(f, q["teks"], k[-1][2] + 0.6)
            tambah("matan", x.get("teks2", k)[-1][2] + 1.2, bagian=n, label=f"SABDA NABI ﷺ · DIKUTIP DI HLM. {q['hlm']}", arab=ar, pengantar=buka, teks=k, **x)
        else:
            k = ucap(q["rekam_baru"], q["teks"], t + 0.8) if q.get("rekam_baru") else ganti(f, q.get("rekam"), q["teks"], t + 0.8)
            tambah("syarah", k[-1][2] + 1.1, bagian=n, hlm=q["hlm"], kutip=q["kutip"], teks=k, gambar=q.get("gambar"), daftar=q.get("daftar"))
a = ucap("ringkasan", D["ringkasan"]["buka"], t + 0.8); isi = []; s = a[-1][2] + 0.5
for q in D["ringkasan"]["isi"]: isi.append(ucap("ringkasan", q, s)); s = isi[-1][-1][2] + 0.7
tambah("ringkasan", s + 1.2, pengantar=a, isi=isi)
assert all(letak[f] == len(W[f]) for f in letak), "ada kata rekaman yang tidak terpakai"
semua = [k for q in TUTUP.values() for k in q]; pos = lambda q: next(i for i, k in enumerate(semua) if k is TUTUP[q][0])
i, j = pos("simpan"), pos("bagikan")
a = bunyi("safinah-08-2/narasi.mp3", semua, i, i + len(TUTUP["simpan"]), t + 0.8)
b = bunyi("safinah-08-2/narasi.mp3", semua, j, j + len(TUTUP["bagikan"]), a[-1][2] + 0.35)
tambah("penutup", b[-1][2] + 4.5, teks=[a, b])

F = round(t * 30); durasi = F / 30; adegan[-1]["selesai"] = durasi
mix = np.zeros(int(durasi * SR) + SR, np.float32); akhir = 0
for m, x in potongan:
    j = int(m * SR); lebih = max(0, akhir - j)
    # ekor potongan boleh bertumpuk hanya bila keduanya sunyi
    if lebih >= 200 and max(np.abs(mix[j:akhir]).max(), np.abs(x[:lebih]).max()) >= 0.03: print("TUMPANG TINDIH", round(m, 2), lebih / SR)
    mix[j:j + len(x)] += x; akhir = max(akhir, j + len(x))
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-t", str(durasi), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar", str(SR), "-b:a", "160k", str(N / f"syarah-{ID}/gabungan.mp3")], input=mix.tobytes(), check=True)
(ROOT / "src/syarah").mkdir(exist_ok=True)
(ROOT / f"src/syarah/{ID}.json").write_text(json.dumps({"id": ID, "judul": D["judul"], "hlm": D["hlm"], "durasi": durasi, "adegan": adegan}, ensure_ascii=False, indent=0), "utf-8")
print("durasi", durasi, "frame", F)
for a in adegan: print(f"{int(a['mulai']//60)}:{a['mulai']%60:04.1f} {a['selesai']-a['mulai']:5.1f}s {a['jenis']:9s}", a.get("judul", ""), " ".join(k[0] for k in a["teks"])[:70] if a["jenis"] in ("syarah", "matan") else "")
tepi = [(round(m, 1), round(float(np.sqrt(np.mean(x[480:1000] ** 2))) / 0.09, 2), round(float(np.sqrt(np.mean(x[-1000:-480] ** 2))) / 0.09, 2)) for m, x in potongan]
print("tepi potongan yang masih berbunyi:", [q for q in tepi if max(q[1:]) > 0.35])
