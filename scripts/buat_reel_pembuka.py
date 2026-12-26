#!/usr/bin/env python3
"""Reel pembuka seri: naskah/panjang/pembuka-seri.json + public/narasi/pembuka-seri/pembuka{1,2}.{mp3,json}
-> src/reel/pembuka-seri.json + public/narasi/reel-syarah/pembuka-seri.mp3. Lalu: scripts/buat_reel_hf.py <gsap> pembuka-seri"""
import json, subprocess
from pathlib import Path
import numpy as np
ROOT = Path(__file__).resolve().parent.parent; SR = 44100; P = ROOT / "public/narasi/pembuka-seri"
N = json.loads((ROOT / "naskah/panjang/pembuka-seri.json").read_text("utf-8")); A = N["adegan"]
rekaman = []
for f in ("pembuka1", "pembuka2"):
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(P / f"{f}.mp3"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout, np.float32)
    rekaman.append((x, json.loads((P / f"{f}.json").read_text("utf-8"))))
SAF = ["Safinatun Najah", "Kasyifatus Saja"]
TAMBAH = {  # label, fokus kitab (1 = Safinah, 2 = Kasyifah) saat kata ke-n, kolom perbandingan
    1: {"label": "KASYIFATUS SAJA · MUKADIMAH, HLM. 2", "fokus": [["kasyifatus", 2]]},
    2: {"label": "SAFINATUN NAJAH · DISEBUT DI HLM. 2", "fokus": [["safinatun", 1]]},
    3: {"label": "APA BEDANYA?", "fokus": [["safinatun", 1], ["kasyifatus", 2]], "kolom": [["safinatun", "Matan", "kitab aslinya, ringkas"], ["kasyifatus", "Syarah", "menjelaskan matan"]]},
    4: {"label": "CONTOH: RUKUN ISLAM", "fokus": [["safinatun", 1], ["kasyifatus", 2]], "kolom": [["safinatun", "Disebutkan", "lima rukunnya"], ["kasyifatus", "Dijelaskan", "maksud setiap rukun"]]},
    5: {"label": "KASYIFATUS SAJA · MUKADIMAH, HLM. 2", "fokus": [["beliau", 2]]}, 6: {"label": "KASYIFATUS SAJA · MUKADIMAH, HLM. 2"}, 7: {"label": "KASYIFATUS SAJA · MUKADIMAH, HLM. 2"},
    8: {"label": "SERI PENJELASAN", "fokus": [["di", 0]], "tanpa_kutip": True}}
t = 0.0; out, suara = [], []; r = 0; k = 0
for i, a in enumerate(A):
    n = len(a["teks"].split())
    if k + n > len(rekaman[r][1]): assert k == len(rekaman[r][1]); r += 1; k = 0
    X, W = rekaman[r]; w = W[k:k + n]; assert [q[0] for q in w] == a["teks"].split(), (i, w)
    m = max(w[0][1] - .35, (W[k - 1][2] + w[0][1]) / 2 if k else 0) if i else 0
    z = w[-1][2] + (3.6 if a["jenis"] == "tutup" else .55)
    if k + n < len(W): z = min(z, (w[-1][2] + W[k + n][1]) / 2)
    k += n
    x = X[int(m * SR):int(z * SR)].copy(); f = int(.012 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f)
    L = round((z - m + (.25 if a["jenis"] != "tutup" else 0)) * 30) / 30; x = np.pad(x, (0, max(0, round(L * SR) - len(x))))[:round(L * SR)]
    g = [[q[0], round(q[1] - m + t, 3), round(q[2] - m + t, 3)] for q in w]
    kal = [[]]
    for q in g:
        kal[-1].append(q)
        if q[0][-1] in ".?": kal.append([])
    kal = [q for q in kal if q]
    e = {"jenis": {"hook": "hook", "tutup": "penutup"}.get(a["jenis"], "syarah"), "mulai": round(t, 4), "selesai": round(t + L, 4), "rukun": 0, "hlm": "2", "kutip": a.get("arab") or ""}
    if e["jenis"] == "hook": e["kalimat"] = kal
    elif e["jenis"] == "penutup": e["teks"] = [g[:3], g[3:8], g[8:]]
    else: e["teks"] = g
    T = dict(TAMBAH.get(i, {})); cari = lambda c: next(q[1] for q in g if q[0].lower().strip("“").startswith(c))
    if "fokus" in T: T["fokus"] = [[cari(c), b] for c, b in T["fokus"]]
    if "kolom" in T: T["kolom"] = [[cari(c), s, u, v] for (c, u, v), s in zip(T["kolom"], SAF)]
    e.update(T); out.append(e); suara.append(x); t += L
y = np.concatenate(suara)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", str(SR), "-b:a", "192k", str(ROOT / "public/narasi/reel-syarah/pembuka-seri.mp3")], input=y.astype(np.float32).tobytes(), check=True)
(ROOT / "src/reel/pembuka-seri.json").write_text(json.dumps({"id": "pembuka-seri", "judul": "Apa Itu Kasyifatus Saja?", "sumber": "pembuka", "kepala": "SERI PENJELASAN · PEMBUKA", "bersambung": ["BERSAMBUNG KE RUKUN ISLAM · BAGIAN 1", "Arti Islam"], "episode": 0, "lanjut": "", "durasi": round(t, 4), "adegan": out}, ensure_ascii=False, indent=0), "utf-8")
print(round(t, 2), "s", [(e["jenis"], e["mulai"]) for e in out])
