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

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nomor", type=int, default=1)
    ap.add_argument("--model", required=True)
    ap.add_argument("--kecepatan", type=float, default=1.0, help="<1 lebih cepat, >1 lebih lambat")
    a = ap.parse_args()

    from piper import PiperVoice, SynthesisConfig
    suara = PiperVoice.load(a.model)
    d = json.loads(DATA.read_text(encoding="utf-8"))
    h = next(x for x in d["hadist"] if x["nomor"] == a.nomor)
    folder = f"narasi/hadist-{a.nomor}"
    out = ROOT / "public" / folder
    out.mkdir(parents=True, exist_ok=True)

    for i, t in enumerate(h["video"]["teks"]):
        ucap = t.get("narasi") or bersihkan(t["isi"])
        f = out / f"{i}.wav"
        with wave.open(str(f), "wb") as w:
            suara.synthesize_wav(ucap, w, syn_config=SynthesisConfig(length_scale=a.kecepatan))
        with wave.open(str(f)) as w:
            lama = w.getnframes() / w.getframerate()
        slot = t["selesai"] - t["mulai"]
        tanda = "  <-- lebih panjang dari waktu teks!" if lama > slot else ""
        print(f"{i:2d}. {lama:4.1f}s / {slot:4.1f}s  {ucap}{tanda}")

    h["video"]["narasi"] = folder
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    print("Selesai. Render ulang: npm run render")

if __name__ == "__main__":
    main()
