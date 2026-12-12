"""Ekstrak terjemah matan Safinatun Najah (Abu Razin Al Batawi, Maktabah Ar Razin, 2011)
dari PDF ke src/safinah.json. Hanya terjemah matan: teks Arab PDF (rusak) dibuang,
catatan kaki & catatan penerjemah ("-pent.") dibuang.

  curl -L -o /tmp/safinah.pdf https://archive.org/download/Kitab_Terjemahan/TerjemahMatanSafiinatunNajaah.pdf
  python3 scripts/ekstrak_safinah.py /tmp/safinah.pdf

Penomoran: "nomor" = urutan 1-65 seluruh kitab; "nomor_bab" = urutan di dalam bab
(seperti tertulis di PDF: "Pembahasan Pertama", dst.).
Teks Arab matan TIDAK diambil dari PDF. Isi "arab" diisi dari bahan-safinah/ atau naskah.
"""
import json, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "safinah.json"

BAB = [
    ("I", "Pendahuluan", "Rukun Islam dan Rukun Iman", 3),
    ("II", "Thaharah", "Bersuci", 18),
    ("III", "Shalat", "Shalat", 28),
    ("IV", "Jenazah", "Jenazah", 7),
    ("V", "Zakat", "Zakat", 1),
    ("VI", "Puasa", "Puasa", 8),
]

ARAB = re.compile(r"[؀-ۿﭐ-﷿ﹰ-﻿]")
BIDI = re.compile(r"[‎‏‪-‮]")
SAMPAH = re.compile(r"^((BAB|Bab) [IVX]+( PENDAHULUAN)?|Rukun Islam dan Rukun Iman|Pembahasan Thaharah \(Bersuci dari hadats\)|Shalat|Pengurusan Jenazah|Zakat|Puasa|\[TERJEMAH MATAN SAFIINATUN NAJAAH\]|Syaikh Salim Bin Sumair Al Hadhramiy|Maktabah Ar Razin : www\.arabic\.web\.id|\d{1,2})$")
JUDUL = re.compile(r"^Pembahasan\s+([A-Za-z ]+?)\s*:\s*(.+)$")
POIN = re.compile(r"^(\d{1,2})\s*[\.\-–]\s*(.*)$")
CATKAKI = re.compile(r"^(\d{1,2})\s+([A-Z].*)$")  # "3 Orang kafir ..." (tanpa titik / strip)


def baris_pdf(pdf):
    teks = subprocess.check_output(["pdftotext", str(pdf), "-"]).decode("utf-8")
    hasil = []
    for l in teks.split("\n"):
        l = BIDI.sub("", l).replace("\f", "").strip()
        if not l or ARAB.search(l) or SAMPAH.match(l):
            continue
        hasil.append(l)
    return hasil


def rapikan(t):
    t = re.sub(r"\s*\([^()]*-\s*pent\.?\)", "", t)          # catatan penerjemah (...-pent.)
    t = re.sub(r"(?<=[A-Za-z’'])\d{1,2}\b", "", t)          # penanda catatan kaki: "Harby3"
    t = t.replace("`", "’")
    t = re.sub(r"\s+([.,:;])", r"\1", t)
    return re.sub(r"\s+", " ", t).strip()


def main():
    pdf = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/safinah.pdf")
    L = baris_pdf(pdf)
    # potong di PENUTUP kitab
    if "PENUTUP" in L:
        L = L[: L.index("PENUTUP")]
    bagian, cur, catkaki = [], None, []
    for l in L:
        m = JUDUL.match(l)
        if m:
            cur = {"judul_pdf": l, "judul": rapikan(m.group(2)), "baris": []}
            bagian.append(cur)
            continue
        if cur is None:  # muqaddimah (basmalah, hamdalah) sebelum pembahasan pertama
            continue
        if CATKAKI.match(l) and not POIN.match(l):
            catkaki.append(l)
            continue
        cur["baris"].append(l)

    assert len(bagian) == 65, f"ditemukan {len(bagian)} pembahasan, seharusnya 65"
    data_bab, i = [], 0
    pembahasan = []
    for romawi, nama, sub, jml in BAB:
        data_bab.append({"bab": romawi, "nama": nama, "keterangan": sub, "jumlah": jml})
        for k in range(jml):
            b = bagian[i]
            i += 1
            # Pecah jadi blok: tiap blok = kalimat pengantar (mis. "Rukun Islam ada lima, yaitu:")
            # lalu poin bernomor ("1." / "1-"). Baris lain = sambungan baris sebelumnya.
            blok = [{"teks": [], "poin": []}]
            for l in b["baris"]:
                m, cur_b = POIN.match(l), blok[-1]
                if m:
                    cur_b["poin"].append(m.group(2))
                elif cur_b["poin"] and not l.endswith(":") and not (l[:1].isupper() and re.search(r"[.:]$", cur_b["poin"][-1])):
                    cur_b["poin"][-1] += " " + l
                elif cur_b["poin"]:
                    blok.append({"teks": [l], "poin": []})
                elif cur_b["teks"] and not re.search(r"[.:]$", cur_b["teks"][-1]):
                    cur_b["teks"][-1] += " " + l
                else:
                    cur_b["teks"].append(l)
            blok = [{"teks": [rapikan(x) for x in bl["teks"]], "poin": [rapikan(x) for x in bl["poin"]]} for bl in blok]
            pembahasan.append({
                "nomor": i,
                "bab": romawi,
                "nama_bab": nama,
                "nomor_bab": k + 1,
                "judul": b["judul"],
                "judul_pdf": b["judul_pdf"],
                "blok": blok,
                "terjemah_asli": "\n".join(b["baris"]),
                "arab": None,
                "terjemah_perlu_diperiksa": True,
            })

    catatan = {
        "Sunnah Ab'adh": "Matan menyebut 'enam' tetapi daftar berisi tujuh butir. Tampilkan sesuai matan; perlu diperiksa ustadz.",
        "Harta yang Wajib Dikeluarkan Zakat": "Angka '4/10 (2,5%)' pada harta perdagangan kemungkinan salah ketik (2,5% = 1/40). Tampilkan sesuai terjemah; perlu diperiksa ustadz.",
        "Isti'anah": "Pembahasan isti'anah (minta bantuan saat wudhu) terletak di bab Jenazah sesuai urutan matan. Tampilkan sesuai urutan; perlu diperiksa ustadz.",
        "Kondisi yang dibolehkan tayammum": "Memuat daftar golongan yang tidak dihormati (ghairu muhtaram). Perlu penjelasan & pemeriksaan ustadz sebelum ditayangkan.",
    }
    for p in pembahasan:
        for kunci, isi in catatan.items():
            if kunci.lower() in p["judul"].lower():
                p["perlu_diperiksa"] = True
                p["catatan_periksa"] = isi

    d = {
        "_catatan": "Terjemah matan Safinatun Najah. Diekstrak otomatis oleh scripts/ekstrak_safinah.py. "
                    "SEMUA terjemah wajib diperiksa ustadz sebelum ditayangkan.",
        "kitab": "Safinatun Najah (سفينة النجاة)",
        "penulis": "Syekh Salim bin Sumair al-Hadhrami",
        "terjemah": "Abu Razin Al Batawi (Maktabah Ar Razin, Cetakan I, Mei 2011)",
        "sumber_terjemah": "https://archive.org/download/Kitab_Terjemahan/TerjemahMatanSafiinatunNajaah.pdf",
        "izin_terjemah": "Maktabah Ar Razin: boleh diperbanyak sebagian/seluruhnya selama bukan untuk tujuan komersil (halaman hak cipta PDF).",
        "catatan_kaki_dibuang": catkaki,
        "bab": data_bab,
        "pembahasan": pembahasan,
    }
    if OUT.exists():  # pertahankan video yang sudah disusun & teks Arab yang sudah diisi
        lama = json.loads(OUT.read_text(encoding="utf-8"))
        d["video"] = lama.get("video", [])
        arab = {p["nomor"]: p.get("arab") for p in lama.get("pembahasan", [])}
        for p in pembahasan:
            p["arab"] = arab.get(p["nomor"]) or p["arab"]
    OUT.write_text(json.dumps(d, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{len(pembahasan)} pembahasan -> {OUT.relative_to(ROOT)}; {len(catkaki)} catatan kaki dibuang")


if __name__ == "__main__":
    main()
