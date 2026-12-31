"""Buat jadwal tayang Safinatun Najah: jadwal/safinah.json + jadwal/JADWAL-SAFINAH.md.

  python3 scripts/buat_jadwal_safinah.py [id_pertama] [tanggal_pertama]
  (bawaan: 14-1 mulai 2027-01-06)

Hanya JADWAL (file). Penayangan/pengunggahan dikerjakan di sesi lain.
Satu video per hari sesuai urutan pembahasan kitab; jam per platform mengikuti pola
yang sudah berjalan di Buffer (IG 05.30, Threads & TikTok 05.40, FB 05.50, YouTube 05.55 WIB).
"""
import datetime, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JAM = {"instagram": "05:30", "threads": "05:40", "tiktok": "05:40", "facebook": "05:50", "youtube_shorts": "05:55"}
BAGIAN = {"instagram": "INSTAGRAM", "facebook": "FACEBOOK", "tiktok": "TIKTOK", "threads": "THREADS", "youtube_shorts": "YOUTUBE SHORTS"}


def main():
    mulai_id = sys.argv[1] if len(sys.argv) > 1 else "14-1"
    tgl0 = datetime.date.fromisoformat(sys.argv[2] if len(sys.argv) > 2 else "2027-01-06")
    d = json.loads((ROOT / "src/safinah.json").read_text(encoding="utf-8"))
    video = [v for v in d["video"] if not v.get("pengantar")]
    ids = [v["id"] for v in video]
    video = video[ids.index(mulai_id):]

    jadwal = []
    for k, v in enumerate(video):
        tgl = tgl0 + datetime.timedelta(days=k)
        teks = (ROOT / f"caption/safinah/safinah-{v['id']}.txt").read_text(encoding="utf-8")
        sec = dict(re.findall(r"===== ([A-Z ]+) =====\n(.*?)(?=\n===== |\Z)", teks, re.S))
        yt = sec["YOUTUBE SHORTS"]
        bagian = f" (bagian {v['bagian']}/{v['jumlah_bagian']})" if v.get("bagian") else ""
        jadwal.append({
            "urutan": k + 1,
            "id": f"safinah-{v['id']}",
            "judul": v["judul"] + bagian,
            "nomor_pembahasan": v["nomor"],
            "bab": f"{v['bab']} {v['nama_bab']}",
            "tanggal": str(tgl),
            "waktu_tayang": {p: f"{tgl}T{j}:00+07:00" for p, j in JAM.items()},
            "durasi_detik": round(v["durasi"] + 0.5, 2),  # + sampul 0,5 dtk
            "video": f"out/safinah-{v['id']}.mp4",
            "sampul": f"caption/safinah/safinah-{v['id']}-sampul.jpg",
            "file_caption": f"caption/safinah/safinah-{v['id']}.txt",
            "caption": {p: sec[b].strip() for p, b in BAGIAN.items() if p != "youtube_shorts"},
            "youtube": {
                "judul": re.search(r"JUDUL:\n(.*?)\n", yt).group(1).strip(),
                "deskripsi": re.search(r"DESKRIPSI:\n(.*?)\n\nTAG:", yt, re.S).group(1).strip(),
                "tag": re.search(r"TAG:\n(.*?)\n", yt).group(1).strip(),
                "kategori": "Education (27)", "tipe": "short", "untuk_anak": False,
            },
            **({"digabung_dari": json.loads((ROOT / f"naskah/safinah-{v['id']}.json").read_text(encoding="utf-8"))["digabung_dari"]}
               if "digabung_dari" in json.loads((ROOT / f"naskah/safinah-{v['id']}.json").read_text(encoding="utf-8")) else {}),
        })

    out = ROOT / "jadwal"
    out.mkdir(exist_ok=True)
    (out / "safinah.json").write_text(json.dumps({
        "seri": "Safinatun Najah", "akun": "@santri_langit.id", "zona_waktu": "Asia/Jakarta",
        "catatan": ("Jadwal saja; penayangan dikerjakan di sesi lain. Sampai 13-5 (5 Jan 2027) sudah terjadwal di Buffer. "
                    "Mulai 14-1: satu video per hari, urut pembahasan kitab. Pembahasan 19, 21, 25, 34, 47 memakai "
                    "bagian hasil gabungan (31 Des 2026); id lama 19-3, 21-3, 25-4, 34-5, 47-3 tidak ada lagi."),
        "jam_per_platform_wib": JAM,
        "jadwal": jadwal,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    baris = ["# Jadwal tayang Safinatun Najah (@santri_langit.id)", "",
             "Jadwal saja — penayangan/pengunggahan dikerjakan di sesi lain. Detail caption per platform: `jadwal/safinah.json`",
             "atau `caption/safinah/safinah-<id>.txt`.", "",
             "- Sampai **13-5** (5 Jan 2027) sudah terjadwal di Buffer.",
             f"- Mulai **{mulai_id}**: 1 video per hari, urut pembahasan kitab. Jam (WIB): IG 05.30 · Threads & TikTok 05.40 · FB 05.50 · YouTube 05.55.",
             "- ⭐ = bagian hasil gabungan (31 Des 2026). Id lama 19-3, 21-3, 25-4, 34-5, 47-3 sudah tidak ada.", "",
             "| No | Tanggal | Video | Judul | Bab | Durasi |", "|---|---|---|---|---|---|"]
    hari = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]
    for j in jadwal:
        t = datetime.date.fromisoformat(j["tanggal"])
        bintang = " ⭐" if j.get("digabung_dari") else ""
        baris.append(f"| {j['urutan']} | {hari[t.weekday()]} {t.strftime('%d-%m-%Y')} | {j['id']}{bintang} | {j['judul']} | {j['bab']} | {j['durasi_detik']} dtk |")
    (out / "JADWAL-SAFINAH.md").write_text("\n".join(baris) + "\n", encoding="utf-8")
    print(f"{len(jadwal)} video: {jadwal[0]['tanggal']} s.d. {jadwal[-1]['tanggal']}")


if __name__ == "__main__":
    main()
