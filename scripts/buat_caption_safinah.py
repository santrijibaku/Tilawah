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

# id video: (judul pembuka, [tagar topik], [tag YouTube topik])
TOPIK = {
    "01": ("Rukun Islam ada lima. Sudah hafal teks aslinya? 📖", ["rukunislam", "syahadat", "fikihdasar", "belajarfikih"],
           ["rukun islam", "rukun islam ada 5", "5 rukun islam", "arkanul islam", "أركان الإسلام", "syahadat"]),
    "02": ("Rukun iman ada enam. Ini teks matannya 🤍", ["rukuniman", "iman", "aqidah", "belajartauhid"],
           ["rukun iman", "rukun iman ada 6", "6 rukun iman", "arkanul iman", "أركان الإيمان", "aqidah"]),
    "03": ("Apa makna kalimat Laa ilaaha illallah? 🤍", ["laailahaillallah", "tauhid", "kalimattauhid", "aqidah"],
           ["makna laa ilaaha illallah", "arti la ilaha illallah", "laa ilaaha illallah", "kalimat tauhid", "لا إله إلا الله", "tauhid"]),
    "04": ("Kapan seseorang disebut baligh? Ini tandanya menurut Safinah 📖", ["baligh", "tandabaligh", "fikihdasar", "belajarfikih"],
           ["tanda baligh", "tanda tanda baligh", "ciri baligh", "baligh dalam islam", "علامات البلوغ", "fiqih remaja"]),
    "05": ("Istinja pakai batu, apa syaratnya? 🪨", ["istinja", "thaharah", "fikihdasar", "belajarfikih"],
           ["syarat istinja dengan batu", "istinja", "istijmar", "cara istinja", "شروط إجزاء الحجر", "thaharah"]),
    "06": ("Rukun wudhu ada enam. Sudah tahu teks aslinya? 💧", ["rukunwudhu", "wudhu", "thaharah", "belajarfikih"],
           ["rukun wudhu", "rukun wudhu ada 6", "fardhu wudhu", "cara wudhu", "فروض الوضوء", "wudhu"]),
    "07": ("Niat wudhu menurut matan Safinah 💧", ["niatwudhu", "wudhu", "niat", "belajarfikih"],
           ["niat wudhu", "pengertian niat", "tempat niat", "niat dalam hati", "النية", "wudhu"]),
    "08": ("Macam-macam air untuk bersuci 💧", ["macamair", "thaharah", "airmutlak", "belajarfikih"],
           ["macam macam air", "air mutlak", "air musta'mal", "air dua qullah", "أقسام المياه", "thaharah"]),
    "09": ("Apa saja yang mewajibkan mandi? 🚿", ["mandiwajib", "mandijunub", "thaharah", "belajarfikih"],
           ["sebab mandi wajib", "yang mewajibkan mandi", "mandi junub", "mandi wajib", "موجبات الغسل", "thaharah"]),
    "10": ("Rukun mandi wajib cuma dua 🚿", ["rukunmandi", "mandiwajib", "thaharah", "belajarfikih"],
           ["rukun mandi wajib", "fardhu mandi", "cara mandi wajib", "mandi junub", "فروض الغسل", "thaharah"]),
    "11": ("Syarat sah wudhu ada sepuluh 💧", ["syaratwudhu", "wudhu", "thaharah", "belajarfikih"],
           ["syarat wudhu", "syarat sah wudhu", "syarat wudhu ada 10", "wudhu", "شروط الوضوء", "thaharah"]),
    "12": ("Apa saja yang membatalkan wudhu? 💧", ["batalwudhu", "wudhu", "thaharah", "belajarfikih"],
           ["pembatal wudhu", "yang membatalkan wudhu", "batal wudhu", "wudhu", "نواقض الوضوء", "thaharah"]),
    "13": ("Larangan bagi yang sedang berhadats 📖", ["hadats", "haid", "junub", "belajarfikih"],
           ["larangan orang hadats", "larangan haid", "larangan junub", "hadats kecil", "ما يحرم بالحدث", "fiqih wanita"]),
    "14": ("Kapan boleh tayammum? 🪨", ["tayammum", "thaharah", "fikihdasar", "belajarfikih"],
           ["sebab tayammum", "kapan boleh tayammum", "tayammum", "cara tayammum", "أسباب التيمم", "thaharah"]),
    "15": ("Syarat tayammum ada sepuluh 🪨", ["syarattayammum", "tayammum", "thaharah", "belajarfikih"],
           ["syarat tayammum", "syarat sah tayammum", "tayammum", "cara tayammum", "شروط التيمم", "thaharah"]),
    "16": ("Rukun tayammum ada lima 🪨", ["rukuntayammum", "tayammum", "thaharah", "belajarfikih"],
           ["rukun tayammum", "fardhu tayammum", "cara tayammum", "tayammum", "فروض التيمم", "thaharah"]),
    "17": ("Apa yang membatalkan tayammum? 🪨", ["bataltayammum", "tayammum", "thaharah", "belajarfikih"],
           ["pembatal tayammum", "yang membatalkan tayammum", "tayammum", "batal tayammum", "مبطلات التيمم", "thaharah"]),
    "18": ("Najis yang bisa berubah jadi suci 📖", ["najis", "thaharah", "fikihdasar", "belajarfikih"],
           ["najis yang menjadi suci", "khamr menjadi cuka", "kulit bangkai disamak", "najis", "ما يطهر من النجاسات", "thaharah"]),
    "19": ("Najis ada tiga macam 📖", ["najis", "thaharah", "macamnajis", "belajarfikih"],
           ["macam macam najis", "najis mughalladzah", "najis mukhaffafah", "najis mutawassithah", "أقسام النجاسة", "thaharah"]),
    "20": ("Cara mensucikan najis menurut Safinah 💧", ["najis", "thaharah", "carasucikannajis", "belajarfikih"],
           ["cara mensucikan najis", "cara menghilangkan najis", "najis anjing", "najis", "إزالة النجاسة", "thaharah"]),
    "21": ("Haid: paling sedikit, umumnya, paling lama 📖", ["haid", "fikihwanita", "thaharah", "belajarfikih"],
           ["darah haid", "masa haid", "lama haid", "fiqih wanita", "الحيض", "thaharah"]),
}
YT_UMUM = ["safinatun najah", "safinah", "kitab safinah", "matan safinatun najah", "سفينة النجاة",
           "terjemah safinatun najah", "fiqih syafii", "kitab kuning", "ngaji kitab", "belajar fiqih", "santri", "kajian islam"]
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
         "Catatan: isi hanya teks matan & terjemah Abu Razin Al Batawi. Terjemah WAJIB diperiksa ustadz sebelum diunggah.\n",
         "Sampul tiap video: caption/safinah/safinah-<id>-sampul.jpg (dibuat oleh scripts/render-safinah.mjs).\n",
         "Suara narasi & bacaan Arab dibuat dengan AI (ElevenLabs). Di TikTok, aktifkan label \"konten AI\" saat unggah bila diminta.\n"]

for v in data:
    vid = v["id"]
    if vid not in TOPIK and vid.split("-")[0] in TOPIK:
        TOPIK[vid] = TOPIK[vid.split("-")[0]]
    if vid not in TOPIK:
        print(f"Lewati safinah-{vid}: judul pembuka & tagar belum ditulis di TOPIK")
        continue
    judul, topik, yt_topik = TOPIK[vid]
    awal = v.get("nomor_poin_awal", 1)
    bagian = f" (bagian {v['bagian']}/{v['jumlah_bagian']})" if v.get("bagian") else ""
    rujukan = f"📖 Safinatun Najah no. {v['nomor']}{bagian}: {v['judul']}"
    no = (lambda i: "") if v.get("tanpa_nomor") else (lambda i: f"{awal + i}. ")
    arab = "\n".join(([rapi(v["arab"]["pembuka"])] if v["arab"]["pembuka"] else []) + [f"{no(i)}{rapi(a)}" for i, a in enumerate(v["arab"]["poin"])])
    arti = "\n".join(([rapi(v["terjemah"]["pembuka"])] if v["terjemah"]["pembuka"] else []) + [f"{no(i)}{rapi(p)}" for i, p in enumerate(v["terjemah"]["poin"])])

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

    # YouTube Shorts: judul maks. 100 huruf, tag maks. 500 huruf
    yt_judul = f"{v['judul']}{bagian} | Safinatun Najah no. {v['nomor']} | Teks Arab & Terjemah #Shorts"
    if len(yt_judul) > 100:
        yt_judul = f"{v['judul']}{bagian} | Safinatun Najah no. {v['nomor']} #Shorts"
    if len(yt_judul) > 100:
        yt_judul = f"{v['judul']}{bagian} | Safinah {v['nomor']} #Shorts"
    assert len(yt_judul) <= 100, yt_judul
    yt_desk = (f"{judul}\n\nMatan Safinatun Najah (سفينة النجاة) no. {v['nomor']}{bagian}: {v['judul']}.\n"
               f"Bab {v['bab']} · {v['nama_bab']} · pembahasan {v['nomor_bab']}. Hanya teks matan: Arab & terjemah.\n\n"
               f"{arab}\n\n{arti}\n\n"
               f"📜 Kitab: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami\n"
               f"🇮🇩 Terjemah: Abu Razin Al Batawi (Maktabah Ar Razin, 2011)\n"
               f"🎙️ Suara narasi & bacaan Arab: AI (ElevenLabs)\n\n"
               f"Simpan & bagikan ke orang yang kamu sayang 🤍\nIkuti channel ini untuk pembahasan berikutnya.\n\n"
               f"#SafinatunNajah #FiqihSyafii #KitabKuning #{topik[0]}")
    tag_yt = []
    for t in yt_topik + YT_UMUM:
        if len(", ".join(tag_yt + [t])) <= 480:
            tag_yt.append(t)
    yt = (f"JUDUL:\n{yt_judul}\n\nDESKRIPSI:\n{yt_desk}\n\nTAG:\n{', '.join(tag_yt)}\n\n"
          f"PENGATURAN UPLOAD:\n"
          f"• Thumbnail        → caption/safinah/safinah-{vid}-sampul.jpg (Shorts: pilih bingkai/sampul di aplikasi YouTube)\n"
          f"• Playlist         → \"Safinatun Najah\" (buat sekali, lalu pakai terus)\n"
          f"• Audiens          → Tidak, video ini tidak dibuat untuk anak-anak\n"
          f"• Konten diubah/sintetis → Tidak wajib (suara AI tidak meniru orang nyata); sudah disebut di deskripsi\n"
          f"• Kategori         → Pendidikan;  Bahasa video → Indonesia\n"
          f"• Visibilitas      → Jadwalkan, 1 video per hari, urut nomor pembahasan")

    blok = (f"## Video safinah-{vid}: {v['judul']}{bagian}\n\n"
            f"### Instagram\n```\n{ig}\n```\n\n### Facebook\n```\n{fb}\n```\n\n"
            f"### TikTok\n```\n{tt}\n```\n\n### Threads (maks. 500 huruf, 1 tagar; {len(th)} huruf)\n```\n{th}\n```\n\n"
            f"### YouTube Shorts\n```\n{yt}\n```\n")
    semua.append(blok)
    with open(f"{OUT}/safinah-{vid}.txt", "w", encoding="utf-8") as f:
        f.write(f"VIDEO safinah-{vid}: {v['judul']}{bagian}\nFile video: out/safinah-{vid}.mp4\n\n"
                f"===== INSTAGRAM =====\n{ig}\n\n===== FACEBOOK =====\n{fb}\n\n"
                f"===== TIKTOK =====\n{tt}\n\n===== THREADS =====\n{th}\n\n===== YOUTUBE SHORTS =====\n{yt}\n")

with open(f"{OUT}/SEMUA-CAPTION.md", "w", encoding="utf-8") as f:
    f.write("\n".join(semua))
print(f"{len(semua) - 5} video selesai")
