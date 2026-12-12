"""Caption Instagram, Facebook, TikTok, Threads untuk video Kata Sufi.
Isi hanya: kalimat, atribusi (tokoh, kitab, nomor), kredit penerjemah, tagar. Tanpa penjelasan.

  python scripts/buat_caption_sufi.py  -> caption/sufi/SEMUA-CAPTION.md + caption/sufi/sufi-<nn>.txt
"""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
data = json.loads((ROOT / "src" / "sufi.json").read_text(encoding="utf-8"))["kalimat"]
OUT = ROOT / "caption" / "sufi"
OUT.mkdir(parents=True, exist_ok=True)

# kata kunci di kalimat/judul bab -> tagar topik (urutan = prioritas)
TOPIK = [
    ("ikhlas", "ikhlas"), ("riya", "ikhlas"), ("doa", "doa"), ("meminta", "doa"), ("permintaan", "doa"),
    ("takdir", "takdir"), ("nafsu", "hawanafsu"), ("syahwat", "hawanafsu"), ("hati", "hati"),
    ("cahaya", "cahayahati"), ("ilmu", "ilmu"), ("nasihat", "nasihat"), ("amal", "amal"),
    ("dosa", "taubat"), ("maksiat", "taubat"), ("takabur", "tawadhu"), ("kerendahan", "tawadhu"),
    ("kehinaan", "tawadhu"), ("puji", "tawadhu"), ("shalat", "shalat"), ("rezeki", "rezeki"),
    ("nikmat", "syukur"), ("usia", "umur"), ("umur", "umur"), ("dunia", "zuhud"), ("zuhud", "zuhud"),
    ("tamak", "zuhud"), ("bersahabat", "sahabat"), ("uzlah", "uzlah"), ("kesulitan", "sabar"),
    ("harapan", "harapan"), ("pemikiran", "tafakur"), ("adab", "adab"), ("ketaatan", "taat"),
    ("kefakiran", "tawadhu"), ("arif", "makrifat"), ("makrifat", "makrifat"),
]
UMUM = ["alhikam", "ibnuathaillah", "hikmah", "tasawuf", "katasufi", "nasihatulama",
        "muhasabah", "renungan", "kajianislam", "muslimindonesia", "reelsislami", "santrilangit"]


def topik(e):
    teks = (e["kalimat"] + " " + e.get("judul_bab", "")).lower()
    hasil = []
    for kunci, tag in TOPIK:
        if kunci in teks and tag not in hasil:
            hasil.append(tag)
    return (hasil or ["hikmah"])[:3]


def tagar(daftar):
    return " ".join("#" + t for t in dict.fromkeys(daftar))


semua = [
    "# Caption Video Kata Sufi (santri_langit.id)\n",
    "Satu bagian per video. Isi: kalimat, atribusi, kredit penerjemah, tagar. Tanpa penjelasan.\n",
    "Catatan: SEMUA kalimat perlu diperiksa ustadz sebelum diunggah (perlu_diperiksa: true). "
    "Lisensi terjemah belum jelas; kredit penerjemah wajib ikut.\n",
]
for e in data:
    n = e["nomor"]
    kal = f"“{e['kalimat']}”"
    atrib = f"— {e['tokoh']}, {e['kitab']}, hikmah no. {e['nomor_hikmah']}"
    kredit = f"Terjemah: {e['penerjemah']} ({e['terbitan'].split(', terj.')[0]}, Penerbit Noktah, 2017)"
    tp = topik(e)
    ig = f"{kal}\n\n{atrib}\n{kredit}\n\n{tagar(tp + UMUM)}"
    fb = f"{kal}\n\n{atrib}\n{kredit}\n\n{tagar(tp[:2] + ['alhikam', 'ibnuathaillah', 'santrilangit'])}"
    tt = f"{kal}\n{atrib}\n{kredit}\n\n{tagar(tp[:2] + ['alhikam', 'katasufi', 'hikmah', 'islam', 'fyp'])}"
    th = f"{kal}\n\n{atrib}\nTerjemah: {e['penerjemah']}\n\n#{tp[0]}"
    assert len(th) <= 500, (n, len(th))
    judul = f"Video {n:02d}: Al-Hikam no. {e['nomor_hikmah']} ({e['tema']})"
    semua.append(
        f"## {judul}\n\nFile video: out/sufi-{n:02d}.mp4 · Sumber: {e['sumber_url']}\n\n"
        f"### Instagram\n```\n{ig}\n```\n\n### Facebook\n```\n{fb}\n```\n\n"
        f"### TikTok\n```\n{tt}\n```\n\n### Threads (maks. 500 huruf, 1 tagar)\n```\n{th}\n```\n"
    )
    (OUT / f"sufi-{n:02d}.txt").write_text(
        f"{judul}\nFile video: out/sufi-{n:02d}.mp4\nSumber: {e['sumber_url']}\n\n"
        f"===== INSTAGRAM =====\n{ig}\n\n===== FACEBOOK =====\n{fb}\n\n"
        f"===== TIKTOK =====\n{tt}\n\n===== THREADS =====\n{th}\n",
        encoding="utf-8",
    )
(OUT / "SEMUA-CAPTION.md").write_text("\n".join(semua), encoding="utf-8")
print(f"{len(data)} caption selesai")
