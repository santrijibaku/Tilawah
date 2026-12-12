"""Ambil kalimat Al-Hikam (Ibnu 'Athaillah as-Sakandari) dari terjemah online UGM
lalu tulis kalimat terpilih ke src/sufi.json.

  python scripts/ambil_hikam.py            # unduh (disimpan di .cache/hikam) lalu tulis
  python scripts/ambil_hikam.py --daftar   # tampilkan semua kalimat <= 25 kata untuk memilih

Kalimat diambil APA ADANYA dari blok kutipan pertama tiap halaman (hanya tanda
kutip pembuka/penutup yang dibuang). Nomor hikmah = nomor halaman di situs itu
(penomoran penerjemah, bisa berbeda dengan penomoran syarah lain).
Hanya kalimat terpilih yang disimpan ke repo; teks penjelasan tidak disalin.
"""
import argparse, html, json, re, time, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache" / "hikam"
OUT = ROOT / "src" / "sufi.json"
URL = "https://luk.staff.ugm.ac.id/kmi/sufi/Hikam/{:03d}.html"

# 60 kalimat pendek & berdiri sendiri (nomor halaman/hikmah di situs UGM).
# Tidak dipilih: no. 1 (blok pertama berisi hadits basmalah), no. 94 (isinya
# sama dengan no. 93 di situs), dan kalimat yang salah ketik di sumber.
PILIH = [3, 5, 11, 12, 13, 23, 25, 28, 40, 45, 47, 50, 52, 53, 57, 62, 63, 74, 79, 87,
         89, 97, 101, 102, 103, 104, 108, 110, 114, 120, 129, 130, 133, 134, 144, 146, 147,
         153, 162, 163, 166, 173, 176, 184, 189, 201, 203, 204, 208, 209, 211, 212, 222,
         226, 229, 233, 234, 243, 261, 264]

TEMA = ["kosmos", "pasir-gelap", "abu", "tanah-retak"]
MUSIK = ["renungan", "sunyi", "rindu"]

PENERJEMAH = "D.A. Pakih Sati, Lc."
TERBITAN = "Kitab Al-Hikam dan Penjelasannya, terj. D.A. Pakih Sati, Lc., Penerbit Noktah, 2017"


def unduh(n: int) -> str:
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{n:03d}.html"
    if not f.exists():
        with urllib.request.urlopen(URL.format(n), timeout=30) as r:
            f.write_bytes(r.read())
        time.sleep(0.3)
    return f.read_text(encoding="utf-8", errors="replace")


def teks(fragmen: str) -> str:
    t = re.sub(r"<[^>]+>", "", fragmen)
    t = html.unescape(t).replace("\xad", "-")
    return re.sub(r"\s+", " ", t).strip()


def urai(n: int):
    h = unduh(n)
    m = re.search(r"<H2>(.*?)</H2>", h, re.S)
    judul = teks(re.sub(r"<script.*?</script>", "", m.group(1), flags=re.S | re.I)) if m else ""
    judul = re.sub(r"^\d+\.\s*", "", judul)
    blok = [teks(d) for d in re.findall(r"<DL>(.*?)</DL>", h, re.S)]
    blok = [b for b in blok if "Pengasih lagi Maha Penyayang" not in b]
    kal = blok[0] if blok else ""
    kal = kal.strip().strip('"“”').strip()
    return judul, kal


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--daftar", action="store_true")
    a = ap.parse_args()

    if a.daftar:
        for n in range(1, 267):
            j, k = urai(n)
            if len(k.split()) <= 25:
                print(f"{n:3d} ({len(k.split())} kata) {k}")
        return

    lama = {}
    if OUT.exists():
        for e in json.loads(OUT.read_text(encoding="utf-8"))["kalimat"]:
            lama[e["nomor_hikmah"]] = e
    hasil = []
    for i, n in enumerate(PILIH, 1):
        judul, kal = urai(n)
        kata = len(kal.split())
        assert kal and kata <= 25, (n, kata, kal)
        e = {
            "nomor": i,
            "tokoh": "Ibnu 'Athaillah as-Sakandari",
            "kitab": "Al-Hikam",
            "nomor_hikmah": n,
            "judul_bab": judul,
            "kalimat": kal,
            "sumber_url": URL.format(n),
            "penerjemah": PENERJEMAH,
            "terbitan": TERBITAN,
            "lisensi_terjemah": "belum jelas",
            "perlu_diperiksa": True,
            "tema": TEMA[(i - 1) % len(TEMA)],
            "musik": MUSIK[(i - 1) % len(MUSIK)],
        }
        # pertahankan catatan yang sudah ada
        for k in ("catatan",):
            if k in lama.get(n, {}):
                e[k] = lama[n][k]
        hasil.append(e)
    data = {
        "keterangan": ("Kalimat hikmah untuk video Kata Sufi. Teks apa adanya dari terjemah online "
                       "di luk.staff.ugm.ac.id (penomoran mengikuti situs/penerjemah). "
                       "Semua entri perlu diperiksa ustadz sebelum diunggah."),
        "brand": {"nama": "@santri_langit.id", "logo": "brand/logo-santri-langit-2.jpg"},
        "kalimat": hasil,
    }
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{len(hasil)} kalimat ditulis ke {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
