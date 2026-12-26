#!/usr/bin/env python3
"""Reel serial (9:16) dari video panjang syarah: memilih adegan yang teksnya sudah di-ACC, memakai ulang rekamannya.
Pakai: python3 scripts/buat_reel_syarah.py   -> src/reel/<id>.json + public/narasi/reel-syarah/<id>.mp3"""
import json, subprocess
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
AWAL, AKHIR = 0.35, 0.6

def daun(x):
    if isinstance(x, list) and x and isinstance(x[0], str): return [x]
    return [k for q in x for k in daun(q)] if isinstance(x, list) else []

def geser(x, d):
    if isinstance(x, list) and x and isinstance(x[0], str): return [x[0], round(x[1] - d, 3), round(x[2] - d, 3)]
    return [geser(q, d) for q in x]

for ID, P in PILIH.items():
    D = json.loads((ROOT / f"src/syarah/{ID}.json").read_text("utf-8"))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(ROOT / f"public/narasi/syarah-{ID}/gabungan.mp3"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    X = np.frombuffer(raw, np.float32)
    t, keluar, suara, tepi = 0.0, [], [], []
    for no, rukun, kalimat in P["adegan"]:
        a = D["adegan"][no]
        kunci = [k for k in ("kalimat", "pengantar", "arab", "teks", "teks2", "isi") if a.get(k)]
        isi = {k: a[k] for k in kunci}; batas = a["selesai"]
        if kalimat:
            ujung = [i for i, k in enumerate(a["teks"]) if k[0][-1] in ".?!"][kalimat - 1] + 1
            isi["teks"] = a["teks"][:ujung]; batas = (a["teks"][ujung - 1][2] + a["teks"][ujung][1]) / 2
        w = sorted((k for q in isi.values() for k in daun(q)), key=lambda k: k[1])
        m = max(a["mulai"], w[0][1] - AWAL); z = min(batas, w[-1][2] + (3.6 if a["jenis"] == "penutup" else AKHIR))
        if no != 0 and a["jenis"] == "hook": m = 0
        x = X[int(m * SR):int(z * SR)].copy()
        for q in (x[:400], x[-400:]): tepi.append(round(float(np.sqrt(np.mean(q ** 2))), 4))
        f = int(0.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
        lama = round(len(x) / SR * 30) / 30; n = round(lama * SR)
        x = x[:n] if len(x) >= n else np.pad(x, (0, n - len(x)))
        keluar.append({"jenis": a["jenis"], "mulai": round(t, 4), "selesai": round(t + lama, 4), "rukun": rukun, "hlm": a.get("hlm"), "kutip": a.get("kutip"),
                       **{k: geser(v, m - t) for k, v in isi.items()}})
        suara.append(x); t += lama
    y = np.concatenate(suara)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", str(SR), "-b:a", "192k",
                    str(ROOT / f"public/narasi/reel-syarah/{ID}.mp3")], input=y.tobytes(), check=True)
    (ROOT / f"src/reel/{ID}.json").write_text(json.dumps({"id": ID, "judul": D["judul"], "episode": P["episode"], "lanjut": P["lanjut"], "durasi": round(t, 4), "adegan": keluar}, ensure_ascii=False, indent=0), "utf-8")
    print(ID, round(t, 2), "s", round(t * 30), "frame; tepi paling keras", max(tepi))
