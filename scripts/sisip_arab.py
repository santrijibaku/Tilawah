"""Sisipkan bacaan Arab sabda ke rekaman narasi, lalu geser waktu video.

  python scripts/sisip_arab.py --nomor 1

Membaca public/narasi/bacaan-arab.json dan public/narasi/hadist-N-elevenlabs/{narasi,arab}.mp3.
Hasil: narasi-lengkap.mp3 dan hadist.json diperbarui (video.arab, waktu digeser).
Jalankan SETELAH scripts/selaraskan.py, sekali saja per hadist.
"""
import argparse, json, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "src" / "hadist.json"
JEDA_AWAL, JEDA_AKHIR = 0.35, 0.6

def durasi(f):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)])
    return float(out)

def titik_hening(f, t, mundur=0.8):
    """Cari titik hening terakhir (<= t) agar awal kata berikutnya tidak ikut terpotong.
    Catatan waktu kata dari ElevenLabs kadang terlambat 0,1-0,3 dtk."""
    import math, struct
    mulai = max(0.0, t - mundur)
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-ss", str(mulai), "-t", str(t - mulai + 0.01), "-i", str(f),
                                   "-ac", "1", "-ar", "8000", "-f", "s16le", "-"])
    a = struct.unpack("<%dh" % (len(raw) // 2), raw)
    blok = 80  # 10 ms
    rms = [math.sqrt(sum(x * x for x in a[i:i + blok]) / max(1, len(a[i:i + blok]))) for i in range(0, len(a), blok)]
    for i in range(len(rms) - 1, -1, -1):
        if rms[i] < 60 and (i == 0 or rms[i - 1] < 60):
            return round(mulai + i * blok / 8000, 3)
    return t

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--nomor", type=int, required=True)
    a = ap.parse_args()
    info = json.loads((ROOT / "public/narasi/bacaan-arab.json").read_text(encoding="utf-8"))["hadist"][str(a.nomor)]
    folder = ROOT / f"public/narasi/hadist-{a.nomor}-elevenlabs"
    narasi, arab, hasil = folder / "narasi.mp3", folder / "arab.mp3", folder / "narasi-lengkap.mp3"

    d = json.loads(DATA.read_text(encoding="utf-8"))
    h = next(x for x in d["hadist"] if x["nomor"] == a.nomor)
    v = h["video"]
    assert "arab" not in v, "Bacaan Arab sudah disisipkan untuk hadist ini."
    q = info["sisip_sebelum"]
    t0 = t0_asli = v["teks"][q]["mulai"]           # 0.1 dtk sebelum terjemah sabda diucapkan
    potong = titik_hening(narasi, round(t0 + 0.05, 3))
    lama_arab = durasi(arab)
    sisip = round(JEDA_AWAL + lama_arab + JEDA_AKHIR, 3)

    subprocess.check_call([
        "ffmpeg", "-v", "error", "-y", "-i", str(narasi), "-i", str(arab),
        "-filter_complex",
        f"[0:a]atrim=0:{potong},asetpts=N/SR/TB,aresample=44100[a1];"
        f"anullsrc=r=44100:cl=mono,atrim=0:{JEDA_AWAL}[s1];"
        f"[1:a]aresample=44100,aformat=channel_layouts=mono,volume=1.15[ar];"
        f"anullsrc=r=44100:cl=mono,atrim=0:{JEDA_AKHIR}[s2];"
        f"[0:a]atrim=start={potong},asetpts=N/SR/TB,aresample=44100[a2];"
        f"[a1]aformat=channel_layouts=mono[a1m];[a2]aformat=channel_layouts=mono[a2m];"
        f"[a1m][s1][ar][s2][a2m]concat=n=5:v=0:a=1[out]",
        "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", str(hasil),
    ])

    # titik potong bisa sedikit lebih awal dari t0 (mencari hening): kalimat yang melewati potong diakhiri di potong
    t0 = min(t0, potong)
    for i, t in enumerate(v["teks"]):
        if i != q and t["mulai"] < potong < t["selesai"]:
            t["selesai"] = round(potong - 0.01, 3)
    geser = lambda x: round(x + sisip, 2) if x >= potong else x
    def ubah(o, kunci):
        for k in kunci:
            if k in o:
                o[k] = geser(o[k])
    for t in v["teks"]:
        ubah(t, ["mulai", "selesai"])
    for l in v.get("label", []):
        ubah(l, ["mulai", "selesai"])
    for ad in v["adegan"]:
        # batas adegan sabda yang jatuh di antara titik potong & awal terjemah sabda: tarik ke titik potong,
        # supaya kartu sabda muncul bersamaan dengan bacaan Arab (bukan sesudahnya)
        for k in ("mulai", "selesai"):
            if potong <= ad[k] <= t0_asli + 0.1:
                ad[k] = potong - 0.001
        ubah(ad, ["mulai", "selesai", "cahaya_mulai", "follow_mulai"])
        for g in ad.get("gelembung", []):
            ubah(g, ["mulai", "selesai"])
    # kalimat sebelum sabda berakhir di t0; slot kosong diisi bacaan Arab (tanpa teks bawah)
    # terjemah sabda baru muncul setelah bacaan Arab, bersamaan dengan suara narator
    v["teks"][q]["mulai"] = round(t0 + sisip, 2)
    v["teks"].insert(q, {"mulai": t0, "selesai": round(t0 + sisip, 2), "isi": "", "bacaan_arab": True})
    mulai_arab = round(potong + JEDA_AWAL, 2)
    v["arab"] = {
        "mulai": mulai_arab,
        "selesai": round(mulai_arab + info["selesai"], 2),
        "kata": [round(mulai_arab + k, 2) for k in info["kata"]],
    }
    v["durasi"] = round(v["durasi"] + sisip, 2)
    v["rekaman"] = f"narasi/hadist-{a.nomor}-elevenlabs/narasi-lengkap.mp3"
    DATA.write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Hadist {a.nomor}: bacaan Arab {lama_arab:.2f} dtk disisipkan di {potong} dtk; durasi {v['durasi']} dtk")

if __name__ == "__main__":
    main()
