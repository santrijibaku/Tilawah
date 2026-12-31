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
    "pengantar-1": ("Siapa penulis kitab Safinatun Najah? 📖", ["syekhsalimbinsumair", "ulamanusantara", "biografiulama", "belajarfikih"],
                    ["penulis safinatun najah", "syekh salim bin sumair", "salim bin sumair al hadhrami", "biografi ulama", "سالم بن سمير الحضرمي"]),
    "pengantar-2": ("Kenalan dulu dengan kitab Safinatun Najah 📖", ["mengenalkitab", "pesantren", "fikihdasar", "belajarfikih"],
                    ["kitab safinatun najah", "mengenal safinatun najah", "kitab fiqih dasar", "kasyifatus saja", "سفينة النجاة"]),
    "22": ("Udzur shalat ada dua. Ini teks matannya 📖", ["udzurshalat", "shalat", "fikihshalat", "belajarfikih"],
           ["udzur shalat", "tidur dan lupa shalat", "fiqih shalat", "أعذار الصلاة", "shalat"]),
    "23": ("Syarat sah shalat ada delapan. Sudah tahu semuanya? 📖", ["syaratsahshalat", "shalat", "fikihshalat", "belajarfikih"],
           ["syarat sah shalat", "syarat shalat", "fiqih shalat", "شروط الصلاة", "shalat"]),
    "24": ("Rukun shalat ada tujuh belas. Simak teks matannya 📖", ["rukunshalat", "shalat", "fikihshalat", "belajarfikih"],
           ["rukun shalat", "rukun shalat 17", "fiqih shalat", "أركان الصلاة", "shalat"]),
    "25": ("Niat shalat ada tiga derajat. Ini teks matannya 🤍", ["niatshalat", "shalat", "fikihshalat", "belajarfikih"],
           ["niat shalat", "tata cara niat", "fiqih shalat", "النية في الصلاة", "shalat"]),
    "26": ("Syarat takbiratul ihram ada enam belas 📖", ["takbiratulihram", "shalat", "fikihshalat", "belajarfikih"],
           ["takbiratul ihram", "syarat takbiratul ihram", "fiqih shalat", "تكبيرة الإحرام", "shalat"]),
    "27": ("Syarat membaca Al-Fatihah dalam shalat ada sepuluh 📖", ["alfatihah", "shalat", "fikihshalat", "belajarfikih"],
           ["syarat membaca al fatihah", "al fatihah dalam shalat", "fiqih shalat", "شروط الفاتحة", "shalat"]),
    "28": ("Tasydid pada surat Al-Fatihah ada empat belas 📖", ["alfatihah", "tasydid", "tajwid", "fikihshalat"],
           ["tasydid al fatihah", "14 tasydid al fatihah", "bacaan al fatihah", "تشديدات الفاتحة", "shalat"]),
    "29": ("Kapan mengangkat tangan dalam shalat? Ini teks matannya 📖", ["angkattangan", "shalat", "fikihshalat", "belajarfikih"],
           ["mengangkat tangan dalam shalat", "sunnah shalat", "fiqih shalat", "رفع اليدين", "shalat"]),
    "30": ("Syarat sah sujud ada tujuh 📖", ["sujud", "shalat", "fikihshalat", "belajarfikih"],
           ["syarat sah sujud", "anggota sujud", "fiqih shalat", "شروط السجود", "shalat"]),
    "31": ("Tasydid pada bacaan tasyahhud. Sudah tepat bacaanmu? 📖", ["tasyahhud", "tasydid", "shalat", "fikihshalat"],
           ["tasydid tasyahud", "bacaan tasyahud akhir", "fiqih shalat", "تشديدات التشهد", "shalat"]),
    "32": ("Tasydid pada bacaan shalawat dalam tasyahhud 📖", ["shalawat", "tasyahhud", "tasydid", "fikihshalat"],
           ["tasydid shalawat", "shalawat tasyahud", "fiqih shalat", "تشديدات الصلاة على النبي", "shalat"]),
    "33": ("Lafal salam pada akhir shalat. Ini teks matannya 🤍", ["salam", "shalat", "fikihshalat", "belajarfikih"],
           ["lafal salam shalat", "salam tasyahud akhir", "fiqih shalat", "السلام في الصلاة", "shalat"]),
    "34": ("Waktu-waktu shalat wajib ada lima 📖", ["waktushalat", "shalatwajib", "fikihshalat", "belajarfikih"],
           ["waktu shalat", "waktu shalat wajib", "fiqih shalat", "أوقات الصلاة", "shalat"]),
    "35": ("Waktu-waktu yang tidak boleh untuk shalat 📖", ["waktuterlarang", "shalat", "fikihshalat", "belajarfikih"],
           ["waktu terlarang shalat", "waktu haram shalat", "fiqih shalat", "أوقات النهي", "shalat"]),
    "36": ("Tempat saktah (jeda) dalam shalat ada enam 📖", ["saktah", "shalat", "fikihshalat", "belajarfikih"],
           ["saktah dalam shalat", "jeda dalam shalat", "fiqih shalat", "السكتات في الصلاة", "shalat"]),
    "37": ("Rukun shalat yang wajib thuma'ninah ada empat 📖", ["thumaninah", "shalat", "fikihshalat", "belajarfikih"],
           ["thumaninah", "rukun thumaninah", "fiqih shalat", "الطمأنينة", "shalat"]),
    "38": ("Sebab sujud sahwi ada empat 📖", ["sujudsahwi", "shalat", "fikihshalat", "belajarfikih"],
           ["sujud sahwi", "sebab sujud sahwi", "fiqih shalat", "سجود السهو", "shalat"]),
    "39": ("Sunnah ab'adh dalam shalat. Ini teks matannya 📖", ["sunnahabadh", "shalat", "fikihshalat", "belajarfikih"],
           ["sunnah abadh", "sunnah ab'adh shalat", "fiqih shalat", "أبعاض الصلاة", "shalat"]),
    "40": ("Perkara yang membatalkan shalat ada empat belas 📖", ["pembatalshalat", "shalat", "fikihshalat", "belajarfikih"],
           ["pembatal shalat", "yang membatalkan shalat", "fiqih shalat", "مبطلات الصلاة", "shalat"]),
    "41": ("Kapan imam wajib berniat menjadi imam? 📖", ["imamshalat", "shalatberjamaah", "fikihshalat", "belajarfikih"],
           ["niat imam", "niat menjadi imam", "shalat berjamaah", "نية الإمامة", "shalat"]),
    "42": ("Syarat makmum mengikuti imam ada sebelas 📖", ["makmum", "shalatberjamaah", "fikihshalat", "belajarfikih"],
           ["syarat makmum", "syarat mengikuti imam", "shalat berjamaah", "شروط القدوة", "shalat"]),
    "43": ("Model shalat berjamaah yang sah dan tidak sah 📖", ["shalatberjamaah", "imam", "fikihshalat", "belajarfikih"],
           ["shalat berjamaah", "makmum dan imam", "fiqih shalat", "صور القدوة", "shalat"]),
    "44": ("Syarat sah jamak taqdim ada empat 📖", ["jamaktaqdim", "shalatjamak", "fikihshalat", "belajarfikih"],
           ["jamak taqdim", "syarat jamak taqdim", "shalat jamak", "جمع التقديم", "shalat"]),
    "45": ("Syarat sah jamak ta'khir ada dua 📖", ["jamaktakhir", "shalatjamak", "fikihshalat", "belajarfikih"],
           ["jamak takhir", "syarat jamak takhir", "shalat jamak", "جمع التأخير", "shalat"]),
    "46": ("Syarat qashar shalat ada tujuh 📖", ["qashar", "shalatmusafir", "fikihshalat", "belajarfikih"],
           ["shalat qashar", "syarat qashar", "shalat musafir", "شروط القصر", "shalat"]),
    "47": ("Syarat sah shalat Jum'at ada enam 📖", ["shalatjumat", "jumat", "fikihshalat", "belajarfikih"],
           ["syarat sah shalat jumat", "shalat jumat", "fiqih shalat", "شروط الجمعة", "shalat"]),
    "48": ("Rukun khutbah Jum'at ada lima 📖", ["khutbahjumat", "jumat", "fikihshalat", "belajarfikih"],
           ["rukun khutbah jumat", "khutbah jumat", "fiqih shalat", "أركان الخطبتين", "shalat"]),
    "49": ("Syarat sah khutbah Jum'at ada sepuluh 📖", ["khutbahjumat", "jumat", "fikihshalat", "belajarfikih"],
           ["syarat khutbah jumat", "khutbah jumat", "fiqih shalat", "شروط الخطبتين", "shalat"]),
}
YT_UMUM = ["safinatun najah", "safinah", "kitab safinah", "matan safinatun najah", "سفينة النجاة",
           "terjemah safinatun najah", "fiqih syafii", "kitab kuning", "ngaji kitab", "belajar fiqih", "santri", "kajian islam"]
UMUM = ["safinatunnajah", "safinah", "fiqihsyafii", "kitabkuning", "ngajikitab", "santri",
        "kajianislam", "belajarislam", "dakwahislam", "muslimindonesia", "reelsislami", "santrilangit"]
KREDIT = "Sumber: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami. Terjemah: Abu Razin Al Batawi (Maktabah Ar Razin)"


MAKS_TAGAR = 5  # Instagram (sejak Des 2025) & TikTok (sejak Agu 2025) membatasi 5 tagar per postingan


def tagar(daftar, maks=None):
    unik = list(dict.fromkeys(daftar))[:maks]
    return " ".join("#" + t for t in unik)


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
    pg = v.get("pengantar")
    if pg:
        bagian = f" (pengantar {pg['ke']}/{pg['dari']})"
    rujukan = (f"📖 Pengantar seri Safinatun Najah ({pg['ke']}/{pg['dari']}): {v['judul']}" if pg
               else f"📖 Safinatun Najah no. {v['nomor']}{bagian}: {v['judul']}")
    no = (lambda i: "") if v.get("tanpa_nomor") else (lambda i: f"{awal + i}. ")
    arab = "\n".join(([rapi(v["arab"]["pembuka"])] if v["arab"]["pembuka"] else []) + [f"{no(i)}{rapi(a)}" for i, a in enumerate(v["arab"]["poin"])])
    if pg:  # pengantar: tampilkan semua baris Arab (nama penulis / judul kitab)
        arab = "\n".join(rapi(x) for x in [v["arab"]["fasal"], v["arab"]["pembuka"], *v["arab"]["poin"]] if x)
    arti = "\n".join(([rapi(v["terjemah"]["pembuka"])] if v["terjemah"]["pembuka"] else []) + [f"{no(i)}{rapi(p)}" for i, p in enumerate(v["terjemah"]["poin"])])

    kredit = KREDIT.replace("Sumber:", "Kitab:").replace("Terjemah:", "Terjemah matan di seri ini:") if pg else KREDIT
    ig = (f"{judul}\n\n{rujukan}\n\n{arab}\n\n{arti}\n\n"
          f"Simpan video ini & bagikan ke orang yang kamu sayang 🤍\n\n{kredit}\n\n{tagar(topik[:2] + ['safinatunnajah', 'fiqihsyafii', 'santrilangit'], MAKS_TAGAR)}")
    fb = (f"{judul}\n\n{rujukan}\n\n{arti}\n\nBagikan, semoga jadi amal jariyah 🤍\n\n{kredit}\n\n"
          f"{tagar(topik[:2] + ['safinatunnajah', 'fiqihsyafii', 'santrilangit'])}")
    tt = (f"{judul}\n{rujukan}\n\n{arti}\n\nSimpan & bagikan 🤍\n\n"
          f"{tagar(topik[:2] + ['safinatunnajah', 'kitabkuning', 'fyp'], MAKS_TAGAR)}")
    th = f"{judul}\n\n{arti}\n\n{rujukan}\n\n#{topik[0]}"
    if len(th) > 500:
        th = f"{judul}\n\n{rujukan}\n\n#{topik[0]}"
    assert len(th) <= 500

    # YouTube Shorts: judul maks. 100 huruf, tag maks. 500 huruf
    yt_judul = f"{v['judul']}{bagian} | Safinatun Najah no. {v['nomor']} | Teks Arab & Terjemah #Shorts"
    if pg:
        yt_judul = f"{v['judul']} | Pengantar Seri Safinatun Najah {pg['ke']}/{pg['dari']} #Shorts"
    if len(yt_judul) > 100:
        yt_judul = f"{v['judul']}{bagian} | Safinatun Najah no. {v['nomor']} #Shorts"
    if len(yt_judul) > 100:
        yt_judul = f"{v['judul']}{bagian} | Safinah {v['nomor']} #Shorts"
    assert len(yt_judul) <= 100, yt_judul
    info = (f"Pengantar seri Safinatun Najah (سفينة النجاة) {pg['ke']}/{pg['dari']}: {v['judul']}.\n"
            f"Seri ini menampilkan teks Arab matan & terjemahnya, satu pembahasan per video.\n\n") if pg else None
    yt_desk = (f"{judul}\n\nMatan Safinatun Najah (سفينة النجاة) no. {v['nomor']}{bagian}: {v['judul']}.\n"
               f"Bab {v['bab']} · {v['nama_bab']} · pembahasan {v['nomor_bab']}. Hanya teks matan: Arab & terjemah.\n\n"
               f"{arab}\n\n{arti}\n\n"
               f"📜 Kitab: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami\n"
               f"🇮🇩 Terjemah: Abu Razin Al Batawi (Maktabah Ar Razin, 2011)\n"
               f"🎙️ Suara narasi & bacaan Arab: AI (ElevenLabs)\n\n"
               f"Simpan & bagikan ke orang yang kamu sayang 🤍\nIkuti channel ini untuk pembahasan berikutnya.\n\n"
               f"#SafinatunNajah #FiqihSyafii #KitabKuning #{topik[0]}")
    if pg:  # ganti baris "Matan ... no. / Bab ..." dengan keterangan pengantar
        bagian_desk = yt_desk.split("\n\n", 2)
        yt_desk = bagian_desk[0] + "\n\n" + info + bagian_desk[2]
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

# kalimat pembuka (tanpa emoji) untuk gambar sampul di 0,5 detik pertama video (src/SafinahShorts.tsx)

_emoji = re.compile("[\U0001F000-\U0001FFFF\u2600-\u27BF\uFE0F\u200D]")
sampul = {v["id"]: _emoji.sub("", TOPIK[v["id"]][0]).strip() for v in data if v["id"] in TOPIK}
with open(f"{ROOT}/src/safinah-sampul.json", "w", encoding="utf-8") as f:
    json.dump(sampul, f, ensure_ascii=False, indent=1)
    f.write("\n")

with open(f"{OUT}/SEMUA-CAPTION.md", "w", encoding="utf-8") as f:
    f.write("\n".join(semua))
print(f"{len(semua) - 5} video selesai")
