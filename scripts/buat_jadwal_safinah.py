"""Susun jadwal tayang seri Safinatun Najah + caption per platform.

  python3 scripts/buat_jadwal_safinah.py

Urutan: pengantar 1, pengantar 2, lalu pembahasan urut kitab.
Hasil:
  jadwal/safinah-jadwal-tayang.md    untuk dibaca (tabel + caption per video)
  jadwal/safinah-jadwal-tayang.json  untuk sesi penayangan (otomatis)
"""
import json, re
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ZONA = "Asia/Jakarta"  # WIB
HARI = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"]
BULAN = ["", "Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus",
         "September", "Oktober", "November", "Desember"]

# permintaan pemilik akun: Sabtu 19 Des 2026, pengantar 1 pukul 12.30, pengantar 2 pukul 18.30
MULAI = date(2026, 12, 19)
SLOT = ["12:30", "18:30"]  # dua tayangan per hari, berlanjut setelah pengantar

PLATFORM = {"INSTAGRAM": "instagram", "FACEBOOK": "facebook", "TIKTOK": "tiktok",
            "THREADS": "threads", "YOUTUBE SHORTS": "youtube_shorts"}


def baca_caption(f):
    teks = f.read_text(encoding="utf-8")
    bagian = re.split(r"^===== (.+?) =====\n", teks, flags=re.M)
    hasil = {}
    for nama, isi in zip(bagian[1::2], bagian[2::2]):
        isi = isi.strip()
        if nama == "YOUTUBE SHORTS":
            m = re.search(r"JUDUL:\n(.*?)\n\nDESKRIPSI:\n(.*?)\n\nTAG:\n(.*?)\n\nPENGATURAN UPLOAD:", isi, re.S)
            hasil["youtube_shorts"] = {"judul": m[1].strip(), "deskripsi": m[2].strip(),
                                       "tag": [t.strip() for t in m[3].split(",") if t.strip()]}
        else:
            hasil[PLATFORM[nama]] = isi
    return hasil


def tgl(d):
    return f"{HARI[d.weekday()]}, {d.day} {BULAN[d.month]} {d.year}"


def main():
    data = json.loads((ROOT / "src/safinah.json").read_text(encoding="utf-8"))
    vids = data["video"]
    assert [v["id"] for v in vids[:2]] == ["pengantar-1", "pengantar-2"]
    jadwal = []
    for i, v in enumerate(vids):
        d = MULAI + timedelta(days=i // len(SLOT))
        jam = SLOT[i % len(SLOT)]
        vid = f"safinah-{v['id']}"
        for f in (f"out/{vid}.mp4", f"caption/safinah/{vid}-sampul.jpg", f"caption/safinah/{vid}.txt"):
            assert (ROOT / f).exists(), f
        if v.get("pengantar"):
            label = f"Pengantar {v['pengantar']['ke']}/{v['pengantar']['dari']}"
        else:
            label = f"Bab {v['bab']} {v['nama_bab']} · Pembahasan {v['nomor']}" + (
                f" ({v['bagian']}/{v['jumlah_bagian']})" if v.get("bagian") else "")
        jadwal.append({
            "urutan": i + 1,
            "id": vid,
            "judul": v["judul"],
            "keterangan": label,
            "tanggal": d.isoformat(),
            "jam": jam,
            "zona_waktu": ZONA,
            "waktu_tayang": datetime.fromisoformat(f"{d.isoformat()}T{jam}:00+07:00").isoformat(),
            "durasi_detik": v["durasi"],
            "video": f"out/{vid}.mp4",
            "sampul": f"caption/safinah/{vid}-sampul.jpg",
            "file_caption": f"caption/safinah/{vid}.txt",
            "perlu_diperiksa_ustadz": bool(v.get("perlu_diperiksa") or v.get("terjemah_perlu_diperiksa")),
            "caption": baca_caption(ROOT / f"caption/safinah/{vid}.txt"),
        })

    out = ROOT / "jadwal"
    out.mkdir(exist_ok=True)
    (out / "safinah-jadwal-tayang.json").write_text(json.dumps({
        "seri": "Safinatun Najah",
        "akun": "@santri_langit.id",
        "platform": ["instagram", "facebook", "tiktok", "threads", "youtube_shorts"],
        "zona_waktu": ZONA,
        "aturan": "Tayang sesuai urutan; tiap video diunggah ke semua platform pada waktu_tayang yang sama. "
                  "Pengantar 1 & 2 ditetapkan pemilik akun (Sabtu 19 Des 2026, 12.30 & 18.30 WIB); "
                  "sisanya usulan: 2 video per hari pada jam yang sama.",
        "jadwal": jadwal,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    md = ["# Jadwal tayang seri Safinatun Najah (@santri_langit.id)", "",
          "Semua jam dalam **WIB**. Setiap video diunggah ke Instagram, Facebook, TikTok, Threads, dan YouTube Shorts "
          "pada jam yang sama, memakai caption dari berkas caption-nya.", "",
          "- Pengantar 1 & 2: ditetapkan pemilik akun (Sabtu, 19 Desember 2026, 12.30 & 18.30).",
          f"- Sisanya: usulan, 2 video per hari ({' & '.join(s.replace(':', '.') for s in SLOT)}), urut kitab. "
          f"Selesai {tgl(date.fromisoformat(jadwal[-1]['tanggal']))}.",
          "- Data untuk sesi penayangan: `jadwal/safinah-jadwal-tayang.json` (berisi caption lengkap tiap platform).", "",
          "| No | Tanggal | Jam | Video | Isi |", "|---|---|---|---|---|"]
    for j in jadwal:
        md.append(f"| {j['urutan']} | {tgl(date.fromisoformat(j['tanggal']))} | {j['jam'].replace(':', '.')} | "
                  f"`{j['id']}` | {j['keterangan']}: {j['judul']} |")
    md += ["", "## Caption 2 video pertama (Sabtu, 19 Desember 2026)", ""]
    for j in jadwal[:2]:
        md += [f"### {j['jam'].replace(':', '.')} WIB · {j['judul']} (`{j['id']}`)", "",
               f"Video: `{j['video']}` · Sampul: `{j['sampul']}`", ""]
        for k, nama in (("instagram", "Instagram"), ("facebook", "Facebook"), ("tiktok", "TikTok"), ("threads", "Threads")):
            md += [f"**{nama}**", "", "```", j["caption"][k], "```", ""]
        yt = j["caption"]["youtube_shorts"]
        md += ["**YouTube Shorts**", "", "Judul:", "```", yt["judul"], "```", "Deskripsi:", "```", yt["deskripsi"], "```",
               "Tag:", "```", ", ".join(yt["tag"]), "```", ""]
    md += ["Caption video lainnya: `caption/safinah/<id>.txt` atau `caption/safinah/SEMUA-CAPTION.md`.", ""]
    (out / "safinah-jadwal-tayang.md").write_text("\n".join(md), encoding="utf-8")
    print(len(jadwal), "video,", jadwal[0]["waktu_tayang"], "s/d", jadwal[-1]["waktu_tayang"])


if __name__ == "__main__":
    main()
