# Kit 3D santri langit

Semua skill, kode, dan aset yang dipakai untuk video Riyadus 3D (uji v5 dan video 40 penuh), dikumpulkan supaya bisa dipakai seri lain (Asbabun Nuzul, dll.).
Aturan dan cara kerja ada di skill `.claude/skills/kit-3d/SKILL.md`.

## Isi
| Folder | Isi |
|---|---|
| `src/Dunia3D.tsx` | Tokoh `Manusia` (kerangka, IK tangan, siklus langkah, jubah berkain, tanpa wajah), masjid, rumah, lantai, ruang dalam, fungsi bantu `sm`, `ease`, `mix`, `mixV` |
| `src/Detail3D.tsx` | Transisi `Sapu`, `Debu`, `BerkasCahaya`, `Pendar`, `BayangKontak`, tekstur batu pasir, pintu ukir, kisi jendela, tekstur rambut dan lilitan sorban |
| `src/Objek3D.tsx` | Objek: koin dinar, kantong, guci, keranjang, bangku, lentera, kambing, palem, air mancur, tenda, **sosok cahaya Nabi ﷺ** (`SosokNur3D`) + **kaligrafi محمد / ﷺ** (`NamaNur3D`) |
| `src/PolyHaven.tsx` | Pemuat tekstur foto dan HDRI (`usePramuatPH`, `BahanPH`, `useHDRI`) |
| `src/fonts.ts` | Pemuat font lokal (Amiri untuk Arab, Lora untuk teks) |
| `contoh/Uji3D.tsx` | Koreografi lengkap: berjalan (`buatJalur`, `gerak`), serah terima barang, menoleh, kamera (`Cam`, `Kanvas`) |
| `contoh/Video3D40.tsx` | Video penuh: daftar bidikan `SHOT`, susun dengan sapuan (`Lapis`), latar 3D di bawah teks lama |
| `contoh/UjiTokoh.tsx`, `contoh/UjiObjek.tsx` | Komposisi foto periksa tokoh dan objek |
| `contoh/UjiKarakter.tsx` | Teks berjalan dan akun yang dipakai Uji3D |
| `pengantar/` | Pembuka tokoh 3D (`Pembuka3D.tsx`) dan hasilnya `pembuka-3d.mp4` (dipakai sebagai jembatan setelah hook) |
| `public/polyhaven/` | Tekstur dan HDRI CC0 (lihat `LISENSI.md`) |
| `public/tokoh/` | Klip dan gambar tokoh pengantar |
| `public/fonts/` | Font lokal |
| `scripts/render_bagi.sh` | Render 4 proses sekaligus (±2,5x lebih cepat) |
| `scripts/gabung_hook.sh` | Hook dulu, lalu tokoh pengantar, lalu cerita |
| `scripts/cek_kedip.py` | Cari frame yang berkedip |
| `scripts/foto_frame.sh`, `foto_tokoh.sh`, `foto_objek.sh` | Foto periksa sebelum render penuh |
| `catatan/` | Riwayat uji (`RIWAYAT-UJI.md`) dan foto hasil v5 |

## Paket yang dibutuhkan
`npm i three@^0.169.0 @react-three/fiber@^8.17.10 @remotion/three@^4.0.549` dan `npm i -D @types/three` (Remotion 4.0.549).

## Cara pasang di proyek lain
1. Salin `kit-3d/src/*` ke `src/`, `kit-3d/public/*` ke `public/`, `kit-3d/scripts/*` ke `scripts/`.
2. Salin contoh yang dibutuhkan dari `kit-3d/contoh/` ke `src/` lalu daftarkan di `Root.tsx`.
   `Video3D40.tsx` memakai `HadistShorts` (komposisi Riyadus). Untuk seri lain, ganti dengan komposisi teks seri itu dan beri mode "tanpa latar" (lihat perubahan `TanpaLatarCtx` di HadistShorts cabang `riyadus-3d`).
3. Render: `bash scripts/render_bagi.sh src/index.ts <Komposisi> out/x.mp4 '{}' 4`.
