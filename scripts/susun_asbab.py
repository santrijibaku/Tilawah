"""Susun timeline video "AsbabNuzulKisah" (gaya video hadist Riyadus Shalihin).

  python3 scripts/susun_asbab.py

Membaca:
  src/data/asbab-naskah.json                 naskah 3 part (kalimat, adegan, arti, pelajaran)
  public/narasi/asbab-2-144/waktu.json       waktu ucapan tiap kalimat narator (ElevenLabs)
  public/narasi/asbab-2-144/waktu-kata-alafasy.json  waktu tiap kata bacaan Alafasy
Menulis:
  public/narasi/asbab-2-144/part-2.mp3       narasi part 2 + bacaan ayat Alafasy disisipkan
  src/data/asbab-kisah.json                  timeline siap render (dipakai src/AsbabKisah.tsx)
"""
import json, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB = ROOT / "public"
JEDA_AWAL, JEDA_AKHIR = 0.35, 0.6
MAKS = 55.0

def durasi(f):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(f)])
    return float(out)

def main():
    n = json.loads((ROOT / "src/data/asbab-naskah.json").read_text(encoding="utf-8"))
    waktu = json.loads((PUB / "narasi/asbab-2-144/waktu.json").read_text(encoding="utf-8"))
    kata = json.loads((PUB / n["bacaan"]["waktu_kata"]).read_text(encoding="utf-8"))
    hasil_part = []

    for p in n["part"]:
        nama = Path(p["narasi"]).name
        seg = [list(x) for x in waktu[nama]]
        assert len(seg) == len(p["kalimat"]), f"part {p['nomor']}: jumlah kalimat != jumlah ucapan"
        rekaman = p["narasi"]
        bacaan = None

        if "sisip_bacaan_setelah" in p:
            k = p["sisip_bacaan_setelah"]
            potong = round((seg[k][1] + seg[k + 1][0]) / 2, 3)
            audio_ayat = PUB / n["bacaan"]["audio"]
            sisip = round(JEDA_AWAL + durasi(audio_ayat) + JEDA_AKHIR, 3)
            keluar = PUB / Path(p["narasi"]).with_name(f"part-{p['nomor']}.mp3")
            subprocess.check_call([
                "ffmpeg", "-v", "error", "-y", "-i", str(PUB / p["narasi"]), "-i", str(audio_ayat),
                "-filter_complex",
                f"[0:a]atrim=0:{potong},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo[a1];"
                f"anullsrc=r=44100:cl=stereo,atrim=0:{JEDA_AWAL}[s1];"
                f"[1:a]aresample=44100,aformat=channel_layouts=stereo[ar];"
                f"anullsrc=r=44100:cl=stereo,atrim=0:{JEDA_AKHIR}[s2];"
                f"[0:a]atrim=start={potong},asetpts=N/SR/TB,aresample=44100,aformat=channel_layouts=stereo[a2];"
                f"[a1][s1][ar][s2][a2]concat=n=5:v=0:a=1[out]",
                "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", str(keluar),
            ])
            rekaman = str(keluar.relative_to(PUB))
            for s in seg[k + 1:]:
                s[0] += sisip
                s[1] += sisip
            m = potong + JEDA_AWAL
            bacaan = {
                "mulai": round(m, 2),
                "selesai": round(m + kata["selesai"], 2),
                "kata": [round(m + t, 2) for t in kata["kata"]],
                "adegan_mulai": potong,
            }

        dur = round(seg[-1][1] + p["ekor"], 2)
        assert dur <= MAKS, f"part {p['nomor']} {dur} detik, lebih dari {MAKS}"

        # Waktu kalimat narator
        mulai = [0.0] + [round(s[0] - 0.15, 2) for s in seg[1:]]
        teks = []
        for i, isi in enumerate(p["kalimat"]):
            selesai = mulai[i + 1] if i + 1 < len(mulai) else dur
            teks.append({"mulai": mulai[i], "selesai": selesai, "isi": isi, "lama_ucap": round(seg[i][1] - seg[i][0], 2)})

        # Arti ayat muncul mengikuti bacaan (tanpa suara narator)
        if bacaan:
            k = p["sisip_bacaan_setelah"]
            teks[k]["selesai"] = bacaan["adegan_mulai"]
            arti = n["arti"]
            for j, a in enumerate(arti):
                am = round(bacaan["kata"][a["kata"]] - 0.1, 2)
                ak = round(bacaan["kata"][arti[j + 1]["kata"]] - 0.1, 2) if j + 1 < len(arti) else round(bacaan["selesai"] + 0.4, 2)
                teks.append({"mulai": am, "selesai": ak, "isi": a["isi"], "lama_ucap": round(min(3.0, (ak - am) * 0.6), 2)})
            teks.sort(key=lambda t: t["mulai"])

        def awal(dari):
            if dari == "bacaan":
                return bacaan["adegan_mulai"]
            return 0.0 if dari == 0 else mulai[dari]

        adegan = []
        for i, a in enumerate(p["adegan"]):
            b = {k: v for k, v in a.items() if k not in ("dari", "follow_dari", "ceklis_dari")}
            b["mulai"] = awal(a["dari"])
            b["selesai"] = awal(p["adegan"][i + 1]["dari"]) if i + 1 < len(p["adegan"]) else dur
            if "ceklis_dari" in a:
                b["ceklis_mulai"] = [mulai[k] for k in a["ceklis_dari"]]
            if "follow_dari" in a:
                b["follow_mulai"] = mulai[a["follow_dari"]]
            adegan.append(b)

        hasil_part.append({"nomor": p["nomor"], "durasi": dur, "rekaman": rekaman, "bacaan": bacaan, "adegan": adegan, "teks": teks})
        print(f"Part {p['nomor']}: {dur} detik")

    ayat = json.loads((ROOT / "src/data/ayat.json").read_text(encoding="utf-8"))
    keluaran = {k: v for k, v in n.items() if k not in ("part", "bacaan")}
    keluaran["arab"] = ayat["arab"]
    keluaran["part"] = hasil_part
    (ROOT / "src/data/asbab-kisah.json").write_text(json.dumps(keluaran, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("Tersimpan: src/data/asbab-kisah.json")

if __name__ == "__main__":
    main()
