"""Susun video panjang Riyadhus Shalihin (16:9) dari naskah & rekaman yang SUDAH ada (tanpa suara/teks baru).

Pakai: python3 scripts/buat_panjang_riyadus.py 39
Urutan: hook -> kartu judul -> kisah & sabda -> teks hadist lengkap + terjemah -> faedah -> makna -> penutup & sumber.
Hasil: src/panjang-riyadus.json + public/narasi/panjang-riyadus-<nomor>/gabungan.mp3
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR = 48000
NO = int(sys.argv[1]) if len(sys.argv) > 1 else 39
h = next(x for x in json.loads((ROOT / "src/hadist.json").read_text("utf-8"))["hadist"] if x["nomor"] == NO)
v = h["video"]
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / "public" / v["rekaman"]), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                     capture_output=True, check=True).stdout
rekaman = np.frombuffer(raw, np.float32)
bersih = lambda s: re.sub(r"\s+", " ", re.sub(r"[\u200c-\u200f\u202a-\u202e]", "", s)).strip()

# Teks lengkap dibagi per riwayat; pemotongannya khusus tiap hadist (tidak ada kata yang diubah).
LENGKAP = {39: [
    {"label": "RIWAYAT MUSLIM · DARI JABIR", "arab": ("وعن أبي", "رواه مسلم"), "ter": ("Jabir bin", "(HR. Muslim).")},
    {"label": "RIWAYAT AL-BUKHARI · DARI ANAS", "arab": ("ورواه البخاري", "حبسهم العذر\""), "ter": ("Al-Bukhari meriwayatkan", "oleh uzur.\"")},
]}[NO]
def iris(s, a, b):
    i = s.index(a); return s[i:s.index(b, i) + len(b)]

adegan, bunyi, t = [], [], 0.0
def tambah(jenis, lama, **isi):
    global t
    adegan.append({"jenis": jenis, "mulai": round(t, 3), "selesai": round(t + lama, 3), **isi}); t += lama

def salin(a):
    """Salin satu adegan video pendek beserta potongan rekamannya."""
    geser = t - a["mulai"]
    bunyi.append((t, a["mulai"], a["selesai"]))
    teks = [{"isi": q["isi"], "arab": bool(q.get("bacaan_arab")), "mulai": round(q["mulai"] + geser, 3), "selesai": round(q["selesai"] + geser, 3),
             "lama": q.get("lama_ucap", 0)} for q in v["teks"] if a["mulai"] <= q["mulai"] < a["selesai"]]
    kalimat = [q for q in teks if not q["arab"]]
    latar = a.get("latar_per_kalimat") or [a["latar"]]
    extra = {}
    if a["jenis"] == "sabda":
        extra = {"arab": h["sabda_arab"], "kata": [round(k + geser, 3) for k in v["arab"]["kata"]], "akhir_arab": round(v["arab"]["selesai"] + geser, 3)}
    tambah(a["jenis"], a["selesai"] - a["mulai"], teks=teks, latar=latar, mulai_latar=[adegan_mulai if i == 0 else q["mulai"]
           for i, q in enumerate(kalimat) for adegan_mulai in [round(t, 3)]][:len(latar)], **extra)

A = v["adegan"]
salin(A[0])
tambah("judul", 4.5, latar=["lembah"], perawi=h["perawi"], sumber=h["sumber"], bab=h["bab_singkat"], nomor=h["nomor_kitab"])
for a in A[1:]:
    if a["jenis"] == "pelajaran": break
    salin(a)
arab = bersih(h["arab"]).replace("ماسرتم", "ما سرتم")   # dataset kehilangan spasi
for i, r in enumerate(LENGKAP):
    ar = re.sub(r"\(\(|\)\)", "", iris(arab, *r["arab"])).strip(" ).("); ter = iris(h["terjemah_id"], *r["ter"])
    # waktu baca: Arab ~1,4 kata/detik, terjemah ~2,2 kata/detik
    tambah("lengkap", 2 + len(ar.split()) / 1.4, latar=["lembah_senja"], mode="arab", isi=ar, label=r["label"], ke=i + 1, dari=len(LENGKAP))
    tambah("lengkap", 2 + len(ter.split()) / 2.2, latar=["lembah_senja"], mode="terjemah", isi=ter, label=r["label"], ke=i + 1, dari=len(LENGKAP))
salin(next(a for a in A if a["jenis"] == "pelajaran")); adegan[-1]["poin"] = h["pelajaran"]
tambah("makna", 2 + len(h["makna"].split()) / 2.2, latar=["fajar"], isi=h["makna"])
salin(A[-1])
adegan[-1]["selesai"] = round(adegan[-1]["selesai"] + 3, 3); t += 3    # waktu untuk membaca sumber

N = round(t * 30); durasi = N / 30; adegan[-1]["selesai"] = durasi
mix = np.zeros(int(durasi * SR), np.float32)
for m, a, b in bunyi:
    x = rekaman[int(a * SR):int(b * SR)].copy(); n = int(0.01 * SR)
    x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
    j = int(m * SR); x = x[:len(mix) - j]; mix[j:j + len(x)] += x
nama = f"narasi/panjang-riyadus-{NO}"; (ROOT / "public" / nama).mkdir(parents=True, exist_ok=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11",
                "-ar", str(SR), "-b:a", "160k", str(ROOT / "public" / nama / "gabungan.mp3")], input=mix.tobytes(), check=True)
(ROOT / "src/panjang-riyadus.json").write_text(json.dumps({"nomor": NO, "durasi": durasi, "rekaman": nama + "/gabungan.mp3", "adegan": adegan},
                                                          ensure_ascii=False, indent=1), "utf-8")
print("durasi", durasi, "frame", N)
for a in adegan: print(f"{int(a['mulai']//60)}:{a['mulai']%60:05.2f} {a['jenis']:10s} {a['selesai']-a['mulai']:5.1f}s", a.get("isi", "")[:300], a["latar"], a.get("mulai_latar", ""))
