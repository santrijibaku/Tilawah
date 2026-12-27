#!/usr/bin/env python3
"""Reel serial (9:16) dari video panjang syarah: memilih adegan yang teksnya sudah di-ACC, memakai ulang rekamannya.
Pakai: python3 scripts/buat_reel_syarah.py [awal id ...]   -> src/reel/<id>.json + public/narasi/reel-syarah/<id>.mp3"""
import json, subprocess, sys
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parent.parent
SR = 44100
# [nomor adegan di src/syarah/<id>.json, rukun ke-, jumlah kalimat yang dipakai (None = semua)]
PILIH = {
    "rukun-islam": {"episode": 1, "lanjut": "Enam Rukun Iman", "adegan": [
        (0, 0, None), (3, 0, None), (8, 1, None), (9, 1, None), (14, 2, None), (16, 2, None), (21, 3, None), (22, 3, None),
        (28, 4, None), (29, 4, 3), (32, 5, None), (36, 0, None)]},
    "rukun-iman": {"episode": 2, "lanjut": "Makna Laa Ilaaha Illallah", "adegan": [
        (0, 0, None), (3, 0, None), (9, 1, None), (11, 1, None), (14, 2, None), (15, 2, None), (19, 3, None), (22, 3, None),
        (25, 4, None), (27, 4, None), (31, 5, None), (32, 5, None), (37, 6, None), (43, 0, None)]},
}
# Seri bersambung: satu bab video panjang dipecah per bagian (~1 menit), penjabaran tidak diringkas.
SERI = {"rukun-islam": {"kepala": "RUKUN ISLAM", "tutup": ("SERI BERIKUTNYA", "Enam Rukun Iman"), "bagian": [
    ("Arti Islam", [(0, 0, None), (3, 0, None), (4, 0, None), (5, 0, None), (6, 0, None), (36, 0, None)]),
    ("Syahadat", [(7, 1, None), (8, 1, None), (9, 1, None), (10, 1, None), (11, 1, None), (12, 1, None), (36, 0, None)]),
    ("Shalat", [(13, 2, None), (14, 2, None), (15, 2, None), (16, 2, None), (17, 2, None), (18, 2, None), (19, 2, None), (36, 0, None)]),
    # hadis kurma sedekah (adegan 26, 23 detik) hanya ada di video panjang, agar bagian ini tidak hampir 2 menit
    ("Zakat", [(20, 3, None), (21, 3, None), (22, 3, None), (23, 3, None), (24, 3, None), (25, 3, None), (36, 0, None)]),
    ("Puasa & Haji", [(27, 4, None), (28, 4, None), (29, 4, None), (30, 4, None), (32, 5, None), (33, 5, None), (34, 5, None), (36, 0, None)])]},
 "rukun-iman": {"kepala": "RUKUN IMAN", "awalan": "Iman kepada ", "tutup": ("SERI BERIKUTNYA", "Makna Laa Ilaaha Illallah"), "bagian": [
    (nama, [(i, r, None) for i in range(a, z + 1)] + [(43, 0, None)]) for r, (nama, a, z) in enumerate([
        ("Arti Iman", 2, 7), ("Allah", 8, 12), ("Malaikat", 13, 17), ("Kitab-Kitab", 18, 23), ("Para Rasul", 24, 29), ("Hari Akhir", 30, 35), ("Takdir", 36, 41)])]},
 # "rukun" di sini = kewajiban batin yang menyala: 1 tawakal, 2 tafwidh, 3 sabar, 4 ridha, 5 zuhud, 6 tobat
 "kalimat-tauhid": {"kepala": "LAA ILAAHA ILLALLAH", "tutup": ("SERI BERIKUTNYA", "Tanda-Tanda Baligh"), "bagian": [
    ("Arti Kalimatnya", [(i, 0, None) for i in (0, 3, 4, 5, 6, 43)]),
    ("Nama & Keutamaan", [(i, 0, None) for i in (7, 8, 9, 10, 11, 12, 43)]),
    ("Dua Belas Kewajiban", [(i, 0, None) for i in (13, 14, 15, 16, 17, 18, 19, 43)]),
    ("Tawakal", [(i, 1, None) for i in (20, 21, 22, 23, 24)] + [(43, 0, None)]),
    ("Tafwidh & Sabar", [(i, 2, None) for i in (25, 26, 27, 28)] + [(29, 3, None), (30, 3, None), (43, 0, None)]),
    ("Ridha & Zuhud", [(i, 4, None) for i in (31, 32, 33)] + [(i, 5, None) for i in (34, 35, 36)] + [(43, 0, None)]),
    ("Tobat", [(i, 6, None) for i in (37, 38, 39, 40, 41)] + [(43, 0, None)])]}}
for bab, q in SERI.items():
    J = [x[0] for x in q["bagian"]]
    for n, (nama, adg) in enumerate(q["bagian"], 1):
        PILIH[f"{bab}-{n}"] = {"sumber": bab, "episode": n, "adegan": adg, "judul": nama, "awalan": q.get("awalan", "") if n > 1 else "", "kepala": f"{q['kepala']} · BAGIAN {n}/{len(J)}",
                               "bersambung": ["BERSAMBUNG KE BAGIAN " + str(n + 1), q.get("awalan", "") + J[n]] if n < len(J) else list(q["tutup"]), "lanjut": ""}
AWAL, AKHIR = 0.35, 0.6

def daun(x):
    if isinstance(x, list) and x and isinstance(x[0], str): return [x]
    return [k for q in x for k in daun(q)] if isinstance(x, list) else []

def geser(x, d):
    if isinstance(x, list) and x and isinstance(x[0], str): return [x[0], round(x[1] - d, 3), round(x[2] - d, 3)]
    return [geser(q, d) for q in x]

for ID, P in PILIH.items():
    if len(sys.argv) > 1 and not any(ID.startswith(q) for q in sys.argv[1:]): continue
    B = P.get("sumber", ID)
    D = json.loads((ROOT / f"src/syarah/{B}.json").read_text("utf-8"))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / f"public/narasi/syarah-{B}/gabungan.mp3"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    X = np.frombuffer(raw, np.float32)
    t, keluar, suara, tepi = 0.0, [], [], []
    for no, rukun, kalimat in P["adegan"]:
        a = D["adegan"][no]
        kunci = [k for k in ("kalimat", "pengantar", "arab", "teks", "teks2", "isi") if a.get(k)]
        isi = {k: a[k] for k in kunci}; batas = a["selesai"]
        if kalimat:
            ujung = [i for i, k in enumerate(a["teks"]) if k[0][-1] in ".?!"][kalimat - 1] + 1
            isi["teks"] = a["teks"][:ujung]; batas = (a["teks"][ujung - 1][2] + a["teks"][ujung][1]) / 2
        if a["jenis"] == "bagian":  # "Bagian dua. Syahadat." (tanpa waktu kata)
            isi = {"kalimat": [["", a["mulai"] + 0.5, a["selesai"] - 1.2]]}
        w = sorted((k for q in isi.values() for k in daun(q)), key=lambda k: k[1])
        m = max(a["mulai"], w[0][1] - AWAL); z = min(batas, w[-1][2] + (3.6 if a["jenis"] == "penutup" else AKHIR))
        if a["jenis"] == "hook": m = 0
        x = X[int(m * SR):int(z * SR)].copy()
        for q in (x[:400], x[-400:]): tepi.append(round(float(np.sqrt(np.mean(q ** 2))), 4))
        f = int(0.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        lama = round(len(x) / SR * 30) / 30; n = round(lama * SR)
        x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
        keluar.append({"jenis": a["jenis"], "mulai": round(t, 4), "selesai": round(t + lama, 4), "rukun": rukun, "hlm": a.get("hlm"), "kutip": a.get("kutip"),
                       **{k: a[k] for k in ("label", "daftar", "gambar") if a.get(k) and P.get("sumber")},
                       **{k: geser(v, m - t) for k, v in isi.items()}})
        suara.append(x); t += lama
    y = np.concatenate(suara)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", str(SR), "-b:a", "192k",
                    str(ROOT / f"public/narasi/reel-syarah/{ID}.mp3")], input=y.tobytes(), check=True)
    (ROOT / f"src/reel/{ID}.json").write_text(json.dumps({"id": ID, "judul": P.get("judul", D["judul"]), **{k: P[k] for k in ("sumber", "kepala", "awalan", "bersambung") if k in P}, "episode": P["episode"], "lanjut": P["lanjut"], "durasi": round(t, 4), "adegan": keluar}, ensure_ascii=False, indent=0), "utf-8")
    print(ID, round(t, 2), "s", round(t * 30), "frame; tepi paling keras", max(tepi))
