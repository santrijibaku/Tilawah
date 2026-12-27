"""Waktu nyala tiap kata teks layar = waktu ucapan kata itu di rekaman (bukan dibagi rata).

  python3 scripts/waktu_kata.py 2-115        # jalankan SESUDAH susun_asbab.py

Kata dideteksi dengan faster-whisper (lokal, gratis), lalu dicocokkan ke kata naskah (difflib).
Kata yang tidak cocok (mis. ﷺ) diisi di antara tetangganya. Hasil: teks[i].kata = detik mulai tiap kata,
relatif terhadap teks[i].mulai. Model: env WHISPER_MODEL (folder faster-whisper-small).
"""
import json, os, re, subprocess, sys, difflib
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
MODEL = os.environ.get("WHISPER_MODEL", "small")

def norm(w):
    w = w.lower().replace("*", "")
    w = re.sub(r"[^a-z0-9]", "", w)
    return {"solat": "shalat", "sholat": "shalat"}.get(w, w)

def kata_rekaman(m, f):
    raw = subprocess.run(["ffmpeg", "-v", "quiet", "-i", str(f), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    seg, _ = m.transcribe(a, language="id", beam_size=5, word_timestamps=True)
    out = []
    for s in seg:
        for w in s.words:
            for bag in re.split(r"[\s-]+", w.word.strip()):
                if norm(bag): out.append((norm(bag), w.start))
    return out

def main(nama):
    m = WhisperModel(MODEL, device="cpu", compute_type="int8")
    p_kisah = ROOT / "src/data/kisah" / f"{nama}.json"
    k = json.loads(p_kisah.read_text(encoding="utf-8"))
    for p in k["part"]:
        rek = kata_rekaman(m, ROOT / "public" / p["rekaman"])
        naskah = []  # (indeks kalimat, indeks kata, kata ternormal)
        for ti, t in enumerate(p["teks"]):
            for ki, w in enumerate(t["isi"].split()):
                bag = [b for b in re.split(r"[-]+", w) if norm(b)] or [w]
                naskah.append((ti, ki, norm(bag[0])))
        sm = difflib.SequenceMatcher(None, [n[2] for n in naskah], [r[0] for r in rek], autojunk=False)
        waktu = [None] * len(naskah)
        for a, b, size in sm.get_matching_blocks():
            for j in range(size): waktu[a + j] = rek[b + j][1]
        # isi celah: kata pertama kalimat tanpa padanan -> awal ucapan kalimat; selebihnya interpolasi
        for ti, t in enumerate(p["teks"]):
            idx = [i for i, n in enumerate(naskah) if n[0] == ti]
            awal = t["mulai"] + 0.35 if ti else 0.05
            for i in idx:
                if waktu[i] is None or waktu[i] < t["mulai"] - 0.2: continue
            nilai = [max(waktu[i], t["mulai"] + 0.1) if waktu[i] is not None and t["mulai"] - 1.0 <= waktu[i] <= t["selesai"] else None for i in idx]
            if nilai and nilai[0] is None:
                nilai[0] = next((v for v in nilai if v is not None), awal)
                nilai[0] = min(nilai[0], max(awal, nilai[0]))
            for j in range(len(nilai)):
                if nilai[j] is None:
                    sebelum = nilai[j - 1]
                    sesudah = next(((v, jj) for jj, v in enumerate(nilai[j + 1:], j + 1) if v is not None), None)
                    nilai[j] = sebelum + (sesudah[0] - sebelum) / (sesudah[1] - j + 1) if sesudah else sebelum + 0.3
            for j in range(1, len(nilai)): nilai[j] = max(nilai[j], nilai[j - 1])
            t["kata"] = [round(max(0.0, v - t["mulai"]), 3) for v in nilai]
        print(nama, "part", p["nomor"], "cocok", sum(w is not None for w in waktu), "/", len(naskah))
    p_kisah.write_text(json.dumps(k, ensure_ascii=False, indent=1), encoding="utf-8")

if __name__ == "__main__":
    for n in sys.argv[1:]: main(n)
