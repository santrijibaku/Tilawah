"""Caption & tagar video Safinatun Najah (Instagram, Facebook, TikTok, Threads).
Isi caption HANYA teks matan (Arab + terjemah) dari src/safinah.json -> video[].
Judul pembuka boleh pertanyaan, tetapi tanpa hukum/penjelasan di luar matan.

  python3 scripts/buat_caption_safinah.py
Hasil: caption/safinah/SEMUA-CAPTION.md dan caption/safinah/safinah-<id>.txt
"""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = json.load(open(f"{ROOT}/src/safinah.json", encoding="utf-8"))["video"]
OUT = f"{ROOT}/caption/safinah"

# id video: (judul pembuka, [tagar topik])
TOPIK = {
    "01": ("Rukun Islam ada lima. Sudah hafal teks aslinya? 📖", ["rukunislam", "syahadat", "fikihdasar", "belajarfikih"]),
    "02": ("Rukun iman ada enam. Ini teks matannya 🤍", ["rukuniman", "iman", "aqidah", "belajartauhid"]),
}
UMUM = ["safinatunnajah", "safinah", "fiqihsyafii", "kitabkuning", "ngajikitab", "santri",
        "kajianislam", "belajarislam", "dakwahislam", "muslimindonesia", "reelsislami", "santrilangit"]
KREDIT = "Sumber: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami. Terjemah: Abu Razin Al Batawi (Maktabah Ar Razin)"


def tagar(daftar):
    return " ".join("#" + t for t in daftar)


def rapi(t):
    return re.sub(r"\s+", " ", t).strip()


os.makedirs(OUT, exist_ok=True)
semua = ["# Caption & Tagar Video Safinatun Najah (santri_langit.id)\n",
         "Satu bagian per video. Salin blok yang sesuai platform.\n",
         "Catatan: isi hanya teks matan & terjemah Abu Razin Al Batawi. Terjemah WAJIB diperiksa ustadz sebelum diunggah.\n"]

for v in data:
    vid = v["id"]
    if vid not in TOPIK:
        print(f"Lewati safinah-{vid}: judul pembuka & tagar belum ditulis di TOPIK")
        continue
    judul, topik = TOPIK[vid]
    awal = v.get("nomor_poin_awal", 1)
    bagian = f" (bagian {v['bagian']}/{v['jumlah_bagian']})" if v.get("bagian") else ""
    rujukan = f"📖 Safinatun Najah no. {v['nomor']}{bagian}: {v['judul']}"
    arab = "\n".join([rapi(v["arab"]["pembuka"])] + [f"{awal + i}. {rapi(a)}" for i, a in enumerate(v["arab"]["poin"])])
    arti = "\n".join([rapi(v["terjemah"]["pembuka"])] + [f"{awal + i}. {rapi(p)}" for i, p in enumerate(v["terjemah"]["poin"])])

    ig = (f"{judul}\n\n{rujukan}\n\n{arab}\n\n{arti}\n\n"
          f"Simpan video ini & bagikan ke orang yang kamu sayang 🤍\n\n{KREDIT}\n\n{tagar(topik + UMUM)}")
    fb = (f"{judul}\n\n{rujukan}\n\n{arti}\n\nBagikan, semoga jadi amal jariyah 🤍\n\n{KREDIT}\n\n"
          f"{tagar(topik[:2] + ['safinatunnajah', 'fiqihsyafii', 'santrilangit'])}")
    tt = (f"{judul}\n{rujukan}\n\n{arti}\n\nSimpan & bagikan 🤍\n\n"
          f"{tagar(topik[:3] + ['safinatunnajah', 'kitabkuning', 'islam', 'fyp', 'dakwahislam'])}")
    th = f"{judul}\n\n{arti}\n\n{rujukan}\n\n#{topik[0]}"
    if len(th) > 500:
        th = f"{judul}\n\n{rujukan}\n\n#{topik[0]}"
    assert len(th) <= 500

    blok = (f"## Video safinah-{vid}: {v['judul']}{bagian}\n\n"
            f"### Instagram\n```\n{ig}\n```\n\n### Facebook\n```\n{fb}\n```\n\n"
            f"### TikTok\n```\n{tt}\n```\n\n### Threads (maks. 500 huruf, 1 tagar; {len(th)} huruf)\n```\n{th}\n```\n")
    semua.append(blok)
    with open(f"{OUT}/safinah-{vid}.txt", "w", encoding="utf-8") as f:
        f.write(f"VIDEO safinah-{vid}: {v['judul']}{bagian}\nFile video: out/safinah-{vid}.mp4\n\n"
                f"===== INSTAGRAM =====\n{ig}\n\n===== FACEBOOK =====\n{fb}\n\n"
                f"===== TIKTOK =====\n{tt}\n\n===== THREADS =====\n{th}\n")

with open(f"{OUT}/SEMUA-CAPTION.md", "w", encoding="utf-8") as f:
    f.write("\n".join(semua))
print(f"{len(semua) - 3} video selesai")
