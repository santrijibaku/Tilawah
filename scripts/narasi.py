"""Buat suara narator dari naskah di src/hadist.json memakai Piper (TTS offline).

Pemakaian:
  pip install piper-tts
  python -m piper.download_voices id_ID-news_tts-medium
  python scripts/narasi.py --nomor 1 --model id_ID-news_tts-medium.onnx

Hasil: public/narasi/hadist-<nomor>/<urutan>.wav, lalu hadist.json diberi
"narasi": "narasi/hadist-<nomor>" agar video memutar suaranya.
"""
import argparse, json, re, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "hadist.json"

# Cara baca singkatan/simbol supaya pengucapannya benar
UCAPAN = {
    "ﷺ": "shallallahu 'alaihi wasallam",
    "HR.": "hadist riwayat",
}

def bersihkan(t: str) -> str:
    t = t.replace("*", "")
    for k, v in UCAPAN.items():
        t = t.replace(k, v)
    return re.sub(r"\s+", " ", t).strip()

def sesuaikan_waktu(v, lama_suara, jeda):
    """Geser semua waktu di naskah video supaya tiap kalimat cukup untuk suaranya.
    Waktu di dalam satu kalimat ikut diregangkan sebanding (peta waktu linear)."""
    teks = v["teks"]
    lama_titik, baru_titik = [0.0], [0.0]
    geser = 0.0
    for i, t in enumerate(teks):
        a, b = t["mulai"], t["selesai"]
        butuh = max(b - a, lama_suara[i] + jeda)
        lama_titik += [a, b]
        baru_titik += [a + geser, a + geser + butuh]
        geser += butuh - (b - a)
    lama_titik.append(v["durasi"])
    baru_titik.append(v["durasi"] + geser)

    def peta(x):
        for k in range(1, len(lama_titik)):
            x0, x1 = lama_titik[k - 1], lama_titik[k]
            if x <= x1 or k == len(lama_titik) - 1:
                y0, y1 = baru_titik[k - 1], baru_titik[k]
                if x1 == x0:
                    return y1
                return round(y0 + (x - x0) * (y1 - y0) / (x1 - x0), 2)

    def ubah(obj, kunci):
        for k in kunci:
            if k in obj:
                obj[k] = peta(obj[k])

    for t in teks:
        ubah(t, ["mulai", "selesai"])
    for l in v.get("label", []):
        ubah(l, ["mulai", "selesai"])
    for ad in v["adegan"]:
        ubah(ad, ["mulai", "selesai", "cahaya_mulai", "follow_mulai"])
        for g in ad.get("gelembung", []):
            ubah(g, ["mulai", "selesai"])
    v["durasi"] = round(v["durasi"] + geser, 2)
    print(f"Waktu video disesuaikan: durasi sekarang {v['durasi']} detik")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nomor", type=int, default=1)
    ap.add_argument("--model", required=True)
    ap.add_argument("--kecepatan", type=float, default=1.0, help="<1 lebih cepat, >1 lebih lambat")
    ap.add_argument("--jeda", type=float, default=0.4, help="jeda (detik) setelah tiap kalimat")
    ap.add_argument("--tanpa-sesuaikan", action="store_true", help="jangan geser waktu video")
    a = ap.parse_args()

    from piper import PiperVoice, SynthesisConfig  # paket: piper-tts
    suara = PiperVoice.load(a.model)
    d = json.loads(DATA.read_text(encoding="utf-8"))
    h = next(x for x in d["hadist"] if x["nomor"] == a.nomor)
    folder = f"narasi/hadist-{a.nomor}"
    out = ROOT / "public" / folder
    out.mkdir(parents=True, exist_ok=True)

    lama_suara = []
    for i, t in enumerate(h["video"]["teks"]):
        ucap = t.get("narasi") or bersihkan(t["isi"])
        f = out / f"{i}.wav"
        with wave.open(str(f), "wb") as w:
            suara.synthesize_wav(ucap, w, syn_config=SynthesisConfig(length_scale=a.kecepatan))
        with wave.open(str(f)) as w:
            lama = w.getnframes() / w.getframerate()
        lama_suara.append(lama)
        slot = t["selesai"] - t["mulai"]
        tanda = "  <-- lebih panjang dari waktu teks!" if lama > slot else ""
        print(f"{i:2d}. {lama:4.1f}s / {slot:4.1f}s  {ucap}{tanda}")

    if not a.tanpa_sesuaikan:
        sesuaikan_waktu(h["video"], lama_suara, a.jeda)
    h["video"]["narasi"] = folder
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Selesai. Render ulang: npm run render")

if __name__ == "__main__":
    main()
