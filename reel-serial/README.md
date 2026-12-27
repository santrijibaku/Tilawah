# Reel serial 9:16 (Instagram, TikTok, Facebook)

Penjelasan Syekh Nawawi (Kasyifatus Saja) per bab Safinatun Najah, versi pendek dari `video-panjang/`.
Teks & rekaman diambil dari video panjang yang sudah di-ACC. Bacaan Arab belum didengar ustadz.

Cara membuat: `scripts/buat_reel_syarah.py` (isi & suara) -> `scripts/buat_reel_hf.py <folder gsap>` (HTML + GSAP)
-> `npx hyperframes@0.10.74 render hyperframes/<id>` ; sampul: `node scripts/sampul_reel_hf.cjs <id> <keluaran.jpg>`.

- `rukun-islam/`: seri 5 bagian, penjabaran lengkap video panjang (kecuali hadis kurma sedekah di bagian Zakat).
- `ringkas/`: versi satu video per bab.
- `rukun-iman/`: seri 7 bagian, penjabaran lengkap video panjang.
- `kalimat-tauhid/`: seri *Laa ilaaha illallah* 7 bagian, dari video panjang 03 yang sudah di-ACC pemilik (27 Des 2026).
- `pembuka/`: video pembuka seri (apa itu Kasyifatus Saja, penulisnya, bedanya dengan Safinatun Najah).

## Alur kerja (ketentuan pemilik, 27 Des 2026)

1. Naskah di-ACC pemilik.
2. Buat versi panjang 16:9 untuk YouTube (`video-panjang/`).
3. Potong versi panjang itu menjadi beberapa bagian bersambung 9:16 (`reel-serial/`) untuk Instagram, Facebook, TikTok, dan medsos lain, dengan suara yang sama.
