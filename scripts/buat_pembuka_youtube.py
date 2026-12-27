#!/usr/bin/env python3
"""Pembuka seri versi YouTube (16:9): naskah/panjang/pembuka-youtube.json + rekaman public/narasi/pembuka-seri/pembuka*.mp3
-> src/reel/pembuka-youtube.json + public/narasi/reel-syarah/pembuka-youtube.mp3. Lalu: scripts/buat_reel_hf.py <gsap> pembuka-youtube"""
import json, re, subprocess
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parent.parent; SR = 44100; P = ROOT / "public/narasi/pembuka-seri"
A = json.loads((ROOT / "naskah/panjang/pembuka-youtube.json").read_text("utf-8"))["adegan"]
ANGKA = {"1276": "seribu dua ratus tujuh puluh enam", "1277": "seribu dua ratus tujuh puluh tujuh"}
nm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
R = []
for f in sorted(P.glob("pembuka*.json")):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(f.with_suffix(".mp3")), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)
    R.append((x, json.loads(f.read_text("utf-8"))))
SAF, KAS = "Safinatun Najah", "Kasyifatus Saja"
isi = lambda judul, *b, **k: {"daftar": {"judul": judul, "baris": [list(q) for q in b]}, **k}
KS = "KASYIFATUS SAJA · "
# per adegan: judul di bawah kitab, label kartu, kitab yang menyala (1 Safinah, 2 Kasyifah, 0 keduanya)
T = [{}, {"judul": "Apa itu Kasyifatus Saja?", "label": KS + "MUKADIMAH, HLM. 2", "fokus": [["kasyifatus", 2]]},
     {"judul": "Kitab yang dijelaskan", "label": "SAFINATUN NAJAH · DISEBUT DI HLM. 2", "fokus": [["safinatun", 1]]},
     {"judul": "Kapan dan di mana ditulis?", "label": KS + "PENUTUP KITAB, HLM. 153", "fokus": [["syekh", 2]], **isi("RIWAYAT PENULISAN", ("Tempat", "Makkah", "makkah"), ("Mulai", "Dzulqa'dah 1276 H", "dzulqa"), ("Selesai", "akhir Safar 1277 H", "akhir"))},
     {"judul": "Matan dan syarah", "label": "APA BEDANYA?", "fokus": [["safinatun", 1], ["kasyifatus", 2]], "kolom": [["safinatun", SAF, "Matan", "kitab aslinya, ringkas"], ["kasyifatus", KAS, "Syarah", "menjelaskan matan"]]},
     {"judul": "Matan dan syarah", "label": "CONTOH: RUKUN ISLAM", "fokus": [["safinatun", 1], ["kasyifatus", 2]], "kolom": [["safinatun", SAF, "Disebutkan", "lima rukunnya"], ["kasyifatus", KAS, "Dijelaskan", "maksud setiap rukun"]]},
     {"judul": "Isi kitab · 1. Dasar agama", "label": KS + "DAFTAR ISI", "fokus": [["lalu", 2]], **isi("DASAR AGAMA", ("Rukun Islam", "hlm. 6", "rukun"), ("Rukun iman", "hlm. 10", "iman"), ("Laa ilaaha illallah", "hlm. 17", "laa"))},
     {"judul": "Isi kitab · 2. Bersuci", "label": KS + "DAFTAR ISI", **isi("BERSUCI", ("Istinja", "hlm. 21", "istinja"), ("Wudhu", "hlm. 22", "wudhu"), ("Mandi", "hlm. 30", "mandi"), ("Tayamum", "hlm. 44", "tayamum"), ("Najis", "hlm. 49", "najis"), ("Haid", "hlm. 57", "haid"))},
     {"judul": "Isi kitab · 3. Shalat", "label": KS + "DAFTAR ISI", **isi("SHALAT", ("Syarat", "hlm. 60", "syaratnya"), ("Rukun", "hlm. 65", "rukunnya"), ("Waktu", "hlm. 82", "waktunya"), ("Pembatal", "hlm. 94", "membatalkannya"), ("Berjamaah", "hlm. 101", "berjamaah"), ("Jamak", "hlm. 111", "jamak"), ("Qashar", "hlm. 113", "qashar"), ("Jumat", "hlm. 116", "jumat"))},
     {"judul": "Isi kitab · 4. Jenazah, 5. Zakat", "label": KS + "DAFTAR ISI", **isi("JENAZAH DAN ZAKAT", ("Jenazah", "hlm. 123", "jenazah"), ("Zakat", "hlm. 133", "zakat"))},
     {"judul": "Isi kitab · 6. Puasa", "label": KS + "MUKADIMAH, HLM. 2"},
     {"judul": "Kata Syekh Nawawi", "label": KS + "MUKADIMAH, HLM. 2"}, {"judul": "Kata Syekh Nawawi", "label": KS + "MUKADIMAH, HLM. 2"}, {"judul": "Kata Syekh Nawawi", "label": KS + "MUKADIMAH, HLM. 2"}, {"judul": "Kata Syekh Nawawi", "label": KS + "MUKADIMAH, HLM. 2"},
     {"judul": "Kata Syekh Nawawi", "label": KS + "MUKADIMAH, HLM. 3"},
     {"judul": "Seri penjelasan", "label": "SERI PENJELASAN", "fokus": [["di", 0]]}, {}]
assert len(T) == len(A)
t = 0.0; out, suara = [], []
for i, a in enumerate(A):
    ucap = [(d, k, len(ANGKA.get(nm(d), d).split())) for d in a["teks"].split() for k, _ in enumerate(ANGKA.get(nm(d), d).split())]
    cari = [nm(q) for d in a["teks"].split() for q in ANGKA.get(nm(d), d).split()]; n = len(cari)
    X, W, k = next((X, W, k) for X, W in R for k in range(len(W) - n + 1) if [nm(q[0]) for q in W[k:k + n]] == cari)
    w = W[k:k + n]; m = max(w[0][1] - .35, (W[k - 1][2] + w[0][1]) / 2 if k else 0) if i else 0
    z = min(w[-1][2] + (4.2 if a["jenis"] == "tutup" else .6), (w[-1][2] + W[k + n][1]) / 2 if k + n < len(W) else 1e9)
    x = X[int(m * SR):int(z * SR)].copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    L = round((z - m + (.45 if a["jenis"] != "tutup" else 0)) * 30) / 30; x = np.pad(x, (0, max(0, round(L * SR) - len(x))))[:round(L * SR)]
    g = []
    for (d, no, _), q in zip(ucap, w):
        if no: g[-1][2] = round(q[2] - m + t, 3)
        else: g.append([d, round(q[1] - m + t, 3), round(q[2] - m + t, 3)])
    kal = [[]]
    for q in g:
        kal[-1].append(q)
        if q[0][-1] in ".?": kal.append([])
    e = {"jenis": {"hook": "hook", "tutup": "penutup"}.get(a["jenis"], "syarah"), "mulai": round(t, 4), "selesai": round(t + L, 4), "rukun": 0, "hlm": "", "kutip": a.get("arab") or ""}
    if e["jenis"] == "hook": e["kalimat"] = [q for q in kal if q]
    elif e["jenis"] == "penutup": e["teks"] = [g[:3], g[3:8], g[8:]]
    else: e["teks"] = g
    C = lambda c: next(q[1] for q in g if nm(q[0]).startswith(c)); h = dict(T[i])
    if "fokus" in h: h["fokus"] = [[C(c), b] for c, b in h["fokus"]]
    if "kolom" in h: h["kolom"] = [[C(c), *q] for c, *q in h["kolom"]]
    e.update(h); out.append(e); suara.append(x); t += L
y = np.concatenate(suara).astype(np.float32)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", str(SR), "-b:a", "192k", str(ROOT / "public/narasi/reel-syarah/pembuka-youtube.mp3")], input=y.tobytes(), check=True)
(ROOT / "src/reel/pembuka-youtube.json").write_text(json.dumps({"id": "pembuka-youtube", "judul": "Mengenal Kasyifatus Saja", "sumber": "pembuka", "lebar": True, "kepala": "SERI PENJELASAN SAFINATUN NAJAH", "bersambung": ["BERIKUTNYA", "Lima Rukun Islam"], "episode": 0, "lanjut": "", "durasi": round(t, 4), "adegan": out}, ensure_ascii=False, indent=0), "utf-8")
print(round(t, 2), "s", [e["mulai"] for e in out])
