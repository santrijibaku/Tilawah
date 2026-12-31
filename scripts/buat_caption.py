"""Buat caption & tagar untuk setiap video (Instagram, Facebook, TikTok, Threads).
Data diambil dari src/hadist.json; judul pembuka & tagar topik di bawah."""
import json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = json.load(open(f"{ROOT}/src/hadist.json", encoding="utf-8"))["hadist"]

# nomor: (judul pembuka, [tagar topik])
TOPIK = {
    1: ("Jangan remehkan orang yang pemalu 🌿", ["malu", "rasamalu", "imanislam", "akhlakmulia"]),
    2: ("Malu itu tidak pernah membawa keburukan 🤍", ["malu", "rasamalu", "akhlakmulia", "kebaikan"]),
    3: ("Iman punya 70-an cabang. Kamu sudah di cabang mana? 🌳", ["cabangiman", "iman", "tauhid", "lailahaillallah"]),
    4: ("Rasulullah ﷺ lebih pemalu daripada gadis di balik tirai 🌸", ["akhlaknabi", "malu", "teladanrasulullah", "sirahnabawiyah"]),
    5: ("Rahasia rumah tangga itu amanah, bukan konten 🏠", ["rumahtangga", "suamiistri", "rahasiapasangan", "keluargasakinah"]),
    6: ("Tiga tanda munafik, semoga kita dijauhkan 🕯️", ["tandamunafik", "jujur", "amanah", "tepatijanji"]),
    7: ("Jangan seperti si fulan: dulu rajin, lalu berhenti 🌙", ["qiyamullail", "shalatmalam", "istiqomah", "amalrutin"]),
    8: ("Separuh kurma pun bisa menyelamatkan 🌴", ["sedekah", "sedekahsubuh", "berbagi", "kurma"]),
    9: ("Sedekah yang tidak butuh uang 💬", ["kalimatthayyibah", "sedekah", "jagalisan", "katakatabaik"]),
    10: ("Kebaikan paling ringan: wajah yang berseri ☀️", ["senyum", "senyumitusedekah", "kebaikankecil", "ukhuwah"]),
    11: ("Cara Rasulullah ﷺ bicara agar dipahami 🗣️", ["caraberbicara", "komunikasi", "salam", "akhlaknabi"]),
    12: ("Ucapan Rasulullah ﷺ: jelas, tenang, mudah dipahami ✨", ["caraberbicara", "komunikasi", "adabbicara", "akhlaknabi"]),
    13: ("Pesan Rasulullah ﷺ di Haji Wada' 🕋", ["hajiwada", "persaudaraan", "ukhuwahislamiyah", "persatuanumat"]),
    14: ("Tanda orang faham agama: shalat panjang, khutbah singkat 🕌", ["shalat", "khutbahjumat", "khusyuk", "faqih"]),
    15: ("Nasihat yang membuat mata menangis 💧", ["sunnah", "khulafaurrasyidin", "nasihat", "takwa"]),
    16: ("Rasulullah ﷺ lebih banyak tersenyum 😊", ["senyum", "akhlaknabi", "sunnahsenyum", "ceria"]),
    17: ("Tiga tanda orang beriman dalam pergaulan 🤝", ["memuliakantamu", "silaturahim", "jagalisan", "diamituemas"]),
    18: ("Wanita yang dijanjikan rumah mutiara di surga 💎", ["khadijah", "ummulmukminin", "wanitasurga", "istrisalehah"]),
    19: ("Doa melepas orang yang bepergian 🐪", ["doasafar", "doamusafir", "doaharian", "safar"]),
    20: ("Sunnah hari raya yang sering terlupa 🌙", ["idulfitri", "iduladha", "sunnahhariraya", "lebaran"]),
    21: ("Masuk lewat satu jalan, keluar lewat jalan lain 🏔️", ["sunnahsafar", "makkah", "safar", "sirahnabawiyah"]),
    22: ("Kanan atau kiri, apa bedanya? 👣", ["dahulukankanan", "tayammun", "sunnahharian", "adabharian"]),
    23: ("Tangan kanan dan kiri punya tugasnya masing-masing ✋", ["tangankanan", "adabmakan", "kebersihan", "sunnahharian"]),
    24: ("Mendahulukan kanan, bahkan sampai akhir hayat 🤍", ["jenazah", "memandikanjenazah", "fikihjenazah", "zainab"]),
    25: ("Pakai sandal: kanan dulu atau kiri dulu? 🩴", ["adabmemakaisandal", "dahulukankanan", "sunnahharian", "sunnahkecil"]),
    26: ("Makan, minum, berpakaian: pakai tangan yang mana? 🥛", ["tangankanan", "adabmakan", "adabberpakaian", "sunnahharian"]),
    27: ("Saat wudhu, mana yang dibasuh dulu? 💦", ["wudhu", "tatacarawudhu", "dahulukankanan", "thaharah"]),
    28: ("Saat haji pun, Rasulullah ﷺ mendahulukan kanan 🕋", ["haji", "mina", "manasikhaji", "tahallul"]),
    29: ("Tiga adab makan dalam satu nasihat 🍽️", ["adabmakan", "bismillah", "makantangankanan", "adabanak"]),
    30: ("Lupa baca bismillah sebelum makan? Ini doanya 🤲", ["doamakan", "bismillah", "adabmakan", "doaharian"]),
    31: ("Kenapa Abu Bakar diam saat ditawari menikah? 🤫", ["menjagarahasia", "amanah", "kisahsahabat", "abubakar"]),
    32: ("Dibisiki Nabi ﷺ: menangis, lalu tersenyum. Apa rahasianya? 🤍", ["menjagarahasia", "fathimah", "kisahsahabat", "amanah"]),
    33: ("Anak kecil yang menjaga rahasia Rasulullah ﷺ 🤫", ["menjagarahasia", "anasbinmalik", "pendidikananak", "amanah"]),
    34: ("Tanda munafik yang keempat ⚠️", ["tandamunafik", "amanah", "tepatijanji", "akhlakmulia"]),
    35: ("Janji Nabi ﷺ tetap ditepati, walau beliau sudah wafat 🤝", ["tepatijanji", "janjiadalahutang", "kisahsahabat", "amanah"]),
    36: ("Hadist PERTAMA di Riyadhus Shalihin: tentang niat 🤍", ["niat", "ikhlas", "innamalamalubinniyat", "hadistpertama"]),
    37: ("Satu pasukan ditelan bumi. Lalu bagaimana yang tak berniat jahat? 🌍", ["niat", "ikhlas", "akhirzaman", "hariakhir"]),
    38: ("Hijrah sudah ditutup, tapi 2 hal ini tetap terbuka 🚪", ["niat", "hijrah", "ikhlas", "semangatkebaikan"]),
    39: ("Tidak ikut berangkat, tapi pahalanya sama. Kok bisa? 🤔", ["niat", "ikhlas", "kisahsahabat", "pahala"]),
    40: ("Sedekah ayah diambil anaknya sendiri. Pahalanya hilang? 💰", ["sedekah", "niat", "kisahsahabat", "ikhlas"]),
    41: ("Sakit parah, ingin sedekahkan hampir semua harta. Apa kata Nabi ﷺ? 🤲", ["nafkah", "sedekah", "niat", "kisahsahabat"]),
    42: ("Yang dilihat Allah bukan rupamu, tapi ini 🤍", ["hati", "amalshalih", "niat", "ikhlas"]),
    43: ("3 orang berangkat, hanya 1 yang di jalan Allah ⚖️", ["niat", "ikhlas", "lillahitaala", "jalanallah"]),
    44: ("Yang terbunuh pun bisa ikut berdosa. Kok bisa? ⚠️", ["niat", "jagahati", "persaudaraan", "damai"]),
    45: ("Setiap langkah ke masjid ternyata dihitung 👣", ["shalatberjamaah", "masjid", "niat", "keutamaanshalat"]),
    46: ("Baru berniat baik saja, sudah dicatat pahala ✨", ["niat", "kebaikan", "pahala", "hadistqudsi"]),
    47: ("3 orang terkurung di gua. Yang menyelamatkan: amal ikhlas 🪨", ["kisahgua", "ikhlas", "birrulwalidain", "amanah"]),
    48: ("Rasulullah ﷺ beristighfar lebih dari 70 kali sehari 📿", ["istighfar", "taubat", "astaghfirullah", "dzikir"]),
    49: ("\"Wahai manusia, bertaubatlah!\" Nabi ﷺ sendiri 100x sehari 🤲", ["taubat", "istighfar", "taubatnasuha", "dzikir"]),
    50: ("Allah lebih gembira dengan taubatmu daripada orang ini 🐪", ["taubat", "rahmatallah", "janganputusasa", "kisahhadist"]),
    51: ("Dosa siang, taubat malam. Dosa malam, taubat siang 🌙", ["taubat", "pintutaubat", "rahmatallah", "tandakiamat"]),
    52: ("Selama matahari masih terbit dari timur, kesempatan itu ada 🌅", ["taubat", "tandakiamat", "segerabertaubat", "pintutaubat"]),
    53: ("Kapan pintu taubat tertutup untuk seseorang? ⏳", ["taubat", "ajal", "sakaratulmaut", "janganmenunda"]),
    54: ("Ada pintu taubat di barat, lebarnya 70 tahun perjalanan 🚪", ["taubat", "pintutaubat", "cintaorangsaleh", "menuntutilmu"]),
    55: ("Membunuh 100 orang, masih bisa bertaubat? 🛤️", ["taubat", "kisahhadist", "lingkunganbaik", "rahmatallah"]),
    56: ("50 hari tak ada yang menyapanya, karena ia memilih jujur 🤍", ["taubat", "kejujuran", "kisahsahabat", "kaabbinmalik"]),
    57: ("Taubatnya cukup untuk 70 penduduk Madinah 🌙", ["taubat", "taubatnasuha", "kisahhadist", "rahmatallah"]),
    58: ("Punya satu lembah emas, manusia ingin dua 🪙", ["taubat", "qanaah", "cintadunia", "ingatmati"]),
    59: ("Yang satu membunuh yang lain, tapi keduanya masuk surga? 🌿", ["taubat", "hidayah", "husnulkhatimah", "janganputusasa"]),
    60: ("Bersuci itu separuh iman. Ini lanjutannya ✨", ["wudhu", "dzikir", "shalat", "amalanringan"]),
    61: ("Pemberian terbaik bukan harta, tapi ini 🎁", ["sabar", "qanaah", "iffah", "pemberianterbaik"]),
    62: ("Semua urusan orang beriman itu baik. Kok bisa? 🌤️", ["sabar", "syukur", "mukmin", "husnuzan"]),
    63: ("Fathimah menangis melihat ayahnya sakit. Apa jawaban Nabi ﷺ? 🤍", ["sabar", "wafatnabi", "fathimah", "kehilangan"]),
    64: ("Air mata Nabi ﷺ menetes. Sa'd bertanya: apa ini? 💧", ["sabar", "rahmat", "kasihsayang", "kehilangan"]),
    65: ("Disuruh belajar sihir, ia justru memilih iman (1/3) ✨", ["kisahhadist", "pemudadanraja", "tauhid", "sabar"]),
    66: ("Gunung berguncang, perahu terbalik, ia tetap selamat (2/3) 🌊", ["kisahhadist", "pemudadanraja", "tawakal", "sabar"]),
    67: ("Wafatnya membuat seluruh rakyat beriman (3/3) 🔥", ["kisahhadist", "pemudadanraja", "istiqomah", "sabar"]),
}
UMUM = ["hadist", "hadits", "hadistnabi", "riyadusshalihin", "adabislami", "sunnahnabi",
        "kajianislam", "nasihatislam", "dakwahislam", "muslimindonesia", "reelsislami", "santrilangit"]

PENUTUP = ("Ringkasan pengajaran dari kitab Riyadhus Shalihin (Imam an-Nawawi). "
           "Mohon koreksi dengan santun kalau ada yang kurang tepat 🙏")
PENUTUP_MULAI = 5  # Video 1-4 sudah tayang: captionnya tidak diubah

def tagar(daftar):
    return " ".join("#" + t for t in daftar)

def rapi(t):
    return re.sub(r"\s+", " ", t).strip()

def sumber(h):
    return rapi(h["sumber"].replace("Muttafaq 'alaih", "Muttafaq 'alaih"))

# Video seri urutan kitab yang sudah disetujui (acc) untuk tayang
DISETUJUI = list(range(36, 68))  # kitab no. 1-30 (no. 30 dalam 3 bagian)

def file_video(n):
    lengkap = f"out/hadist-{n}-lengkap.mp4"  # versi dengan pembuka 2 tokoh
    return lengkap if os.path.exists(f"{ROOT}/{lengkap}") else f"out/hadist-{n}-kisah.mp4"

semua = ["# Caption & Tagar Video Hadist (santri_langit.id)\n",
         "Satu bagian per video. Salin blok yang sesuai platform.\n",
         "Catatan: teks dibuat dengan bantuan AI. Mohon dicek ulang (idealnya oleh ustadz) sebelum diunggah.\n"]

for h in data:
    n = h["nomor"]
    judul, topik = TOPIK[n]
    arti = rapi(h["sabda_arti"])
    if not arti.startswith('"'):
        arti = f'"{arti}"'
    rujukan = f"({rapi(h['perawi'])} · {sumber(h)})"
    poin = "\n".join("✅ " + p for p in h["pelajaran"])
    tutup = f"{PENUTUP}\n\n" if n >= PENUTUP_MULAI else ""
    arab = rapi(h["sabda_arab"])

    ig = (f"{judul}\n\n{arab}\n\n{arti}\n{rujukan}\n\n{rapi(h['makna'])}\n\n"
          f"Pelajaran:\n{poin}\n\n"
          f"Simpan video ini & bagikan ke orang yang kamu sayang 🤍\n"
          f"📖 Riyadus Shalihin no. {h['nomor_kitab']}\n\n"
          f"{tutup}{tagar(topik + UMUM)}")
    fb = (f"{judul}\n\n{arti}\n{rujukan}\n\n{rapi(h['makna'])}\n\n"
          f"Pelajaran:\n{poin}\n\n"
          f"Bagikan, semoga jadi amal jariyah 🤍\n📖 Riyadus Shalihin no. {h['nomor_kitab']}\n\n"
          f"{tutup}{tagar(topik[:2] + ['hadist', 'riyadusshalihin', 'santrilangit'])}")
    tt = (f"{judul}\n{arti}\n{rujukan}\n📖 Riyadus Shalihin no. {h['nomor_kitab']}\n\n{poin}\n\n"
          f"Simpan & bagikan 🤍\n\n"
          f"{tutup}{tagar(topik[:3] + ['hadist', 'hadistnabi', 'islam', 'fyp', 'dakwahislam'])}")
    yt_judul = f"{judul} #Shorts"
    if len(yt_judul) > 100:
        raise SystemExit(f"Judul Shorts video {n} {len(yt_judul)} huruf")
    yt = (f"{arti}\n{rujukan}\n📖 Riyadus Shalihin no. {h['nomor_kitab']}\n\n{rapi(h['makna'])}\n\n"
          f"Pelajaran:\n{poin}\n\nSubscribe & bagikan, semoga jadi amal jariyah 🤍\n\n"
          f"{tutup}{tagar(['Shorts'] + topik[:3] + ['hadist', 'riyadusshalihin', 'santrilangit'])}")
    th = f"{judul}\n\n{arti}\n{rujukan} · Riyadus Shalihin no. {h['nomor_kitab']}\n\n{poin}\n\n{tutup}#{topik[0]}"
    if len(th) > 500:  # poin dipangkas dulu, kalimat penutup tetap
        th = f"{judul}\n\n{arti}\n{rujukan} · Riyadus Shalihin no. {h['nomor_kitab']}\n\n{tutup}#{topik[0]}"
    if len(th) > 500:
        raise SystemExit(f"Threads video {n} masih {len(th)} karakter")

    blok = (f"## Video {n}: {judul}\n\n"
            f"### Instagram\n```\n{ig}\n```\n\n"
            f"### Facebook\n```\n{fb}\n```\n\n"
            f"### TikTok\n```\n{tt}\n```\n\n"
            f"### YouTube Shorts\nJudul:\n```\n{yt_judul}\n```\nDeskripsi:\n```\n{yt}\n```\n\n"
            f"### Threads (maks. 500 huruf, 1 tagar)\n```\n{th}\n```\n")
    semua.append(blok)
    with open(f"{ROOT}/caption/video-{n:02d}.txt", "w", encoding="utf-8") as f:
        f.write(f"VIDEO {n}: {judul}\nFile video: {file_video(n)}\n\n"
                f"===== INSTAGRAM =====\n{ig}\n\n===== FACEBOOK =====\n{fb}\n\n"
                f"===== TIKTOK =====\n{tt}\n\n"
                f"===== YOUTUBE SHORTS =====\nJudul:\n{yt_judul}\n\nDeskripsi:\n{yt}\n\n===== THREADS =====\n{th}\n")

with open(f"{ROOT}/caption/SEMUA-CAPTION.md", "w", encoding="utf-8") as f:
    f.write("\n".join(semua))
per_nomor = {h["nomor"]: h for h in data}
siap = ["# Bahan Siap Tayang: Seri Urutan Kitab Riyadus Shalihin\n",
        "Sudah disetujui (acc). Tayangkan berurutan dari atas.\n",
        "| Urutan | No. kitab | Judul | File video | Caption |", "|---|---|---|---|---|"]
for i, n in enumerate(DISETUJUI, 1):
    siap.append(f"| {i} | {per_nomor[n]['nomor_kitab']} | {TOPIK[n][0]} | `{file_video(n)}` | `caption/video-{n:02d}.txt` |")
with open(f"{ROOT}/caption/SIAP-TAYANG.md", "w", encoding="utf-8") as f:
    f.write("\n".join(siap) + "\n")
# daftar upload (dibaca sesi/tugas lain): urut sesuai kitab, mulai dari niat
urutan = [{"urutan": i, "no_kitab": per_nomor[n]["nomor_kitab"], "video": n, "judul": TOPIK[n][0],
           "file_video": file_video(n), "caption": f"caption/video-{n:02d}.txt",
           "bagian_caption": f"caption/SEMUA-CAPTION.md#video-{n}"} for i, n in enumerate(DISETUJUI, 1)]
with open(f"{ROOT}/caption/URUTAN-UPLOAD.json", "w", encoding="utf-8") as f:
    json.dump({"seri": "Riyadus Shalihin, urut kitab (mulai no. 1: niat)",
               "aturan": "Unggah berurutan dari urutan 1. Hanya video di daftar ini yang sudah disetujui. Video 1-35 (urutan lama) tidak dipakai.",
               "video": urutan}, f, ensure_ascii=False, indent=2)
print(f"{len(data)} video selesai")
