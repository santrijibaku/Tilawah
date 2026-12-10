"""Samakan waktu video dengan rekaman suara utuh (ElevenLabs atau rekaman sendiri).

  python scripts/selaraskan.py --nomor 1 --audio narasi/hadist-1-elevenlabs/narasi.mp3 \
      --waktu public/narasi/hadist-1-elevenlabs/waktu.json

waktu.json berisi [mulai, selesai] ucapan tiap kalimat. Semua waktu adegan, label,
dan gelembung ikut digeser dengan peta waktu yang sama.
"""
import argparse, json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "hadist.json"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nomor", type=int, default=1)
    ap.add_argument("--audio", required=True, help="path di dalam folder public/")
    ap.add_argument("--waktu", required=True)
    ap.add_argument("--ekor", type=float, default=1.8, help="detik setelah kata terakhir")
    a = ap.parse_args()

    kal = json.loads(Path(a.waktu).read_text(encoding="utf-8"))["kalimat"]
    d = json.loads(DATA.read_text(encoding="utf-8"))
    h = next(x for x in d["hadist"] if x["nomor"] == a.nomor)
    v = h["video"]
    teks = v["teks"]
    assert len(kal) == len(teks), f"{len(kal)} waktu vs {len(teks)} kalimat"

    durasi_baru = round(kal[-1][1] + a.ekor, 2)
    mulai_baru = [max(0.0, round(m - 0.1, 2)) for m, _ in kal]
    selesai_baru = mulai_baru[1:] + [durasi_baru]

    # peta waktu lama -> baru, titik-titiknya awal tiap kalimat
    lama = [0.0] + [t["mulai"] for t in teks] + [v["durasi"]]
    baru = [0.0] + mulai_baru + [durasi_baru]

    def peta(x):
        for k in range(1, len(lama)):
            if x <= lama[k] or k == len(lama) - 1:
                x0, x1, y0, y1 = lama[k - 1], lama[k], baru[k - 1], baru[k]
                return round(y1 if x1 == x0 else y0 + (x - x0) * (y1 - y0) / (x1 - x0), 2)

    def ubah(o, kunci):
        for k in kunci:
            if k in o:
                o[k] = peta(o[k])

    for l in v.get("label", []):
        ubah(l, ["mulai", "selesai"])
    for ad in v["adegan"]:
        ubah(ad, ["mulai", "selesai", "cahaya_mulai", "follow_mulai"])
        for g in ad.get("gelembung", []):
            ubah(g, ["mulai", "selesai"])
    v["adegan"][-1]["selesai"] = durasi_baru
    for i, t in enumerate(teks):
        t["mulai"], t["selesai"] = mulai_baru[i], selesai_baru[i]
        t["lama_ucap"] = round(kal[i][1] - kal[i][0], 2)  # kata muncul mengikuti ucapan
    v["durasi"] = durasi_baru
    v["rekaman"] = a.audio
    v.pop("narasi", None)
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Selesai. Durasi video {durasi_baru} detik.")

if __name__ == "__main__":
    main()
