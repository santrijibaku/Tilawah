# Tilawah — Video Tilawah Al-Quran per Surah

Proyek ini membuat video tilawah Al-Quran secara otomatis:

- Teks Arab (besar, di tengah) dan terjemah Indonesia di bawahnya
- Latar hijau tua dengan bingkai emas
- Suara qari **Mishary Rashid Alafasy**
- Setiap ayat tampil selama audionya diputar

Sumber data: teks dari [api.alquran.cloud](https://alquran.cloud), audio dari [everyayah.com](https://everyayah.com).

Video yang sudah jadi (folder `video/`):
- [`surah-001-al-faatiha.mp4`](video/surah-001-al-faatiha.mp4) — Al-Fatihah
- [`surah-056-al-waaqia.mp4`](video/surah-056-al-waaqia.mp4) — Al-Waqi'ah

## Cara membuat video surah lain (di komputer)

Butuh komputer (Windows/Mac/Linux) dengan [Node.js](https://nodejs.org) terpasang.
Buka Terminal di folder proyek ini, lalu ketik:

```bash
npm install              # sekali saja, memasang bahan-bahan yang dibutuhkan
npm run siapkan -- 36    # unduh teks + audio surah 36 (Yasin)
npm run render -- 36     # buat videonya → hasilnya di folder out/
```

Ganti `36` dengan nomor surah yang diinginkan (1 sampai 114).
Untuk melihat pratinjau sebelum membuat video: `npm run studio`.

## Mengganti latar (background)

Ada tiga jenis latar:

1. **Hijau polos** — bawaan untuk semua surah.
2. **Animasi bertema** — digambar dengan kode, tanpa perlu file video. Saat ini ada
   tema **gua** (langit malam berbintang dilihat dari dalam gua) untuk Al-Kahfi.
   Daftar surah dan temanya diatur di `src/Root.tsx`, bagian `TEMA_SURAH`.
3. **Video alam milik sendiri** — taruh file video bernama `latar.mp4` di folder
   surahnya, misalnya `public/surah/018/latar.mp4`. Video otomatis dipakai, diulang
   sampai surah selesai, tanpa suara, dan sedikit digelapkan agar tulisan terbaca.
   Video alam gratis bisa dicari di pexels.com atau pixabay.com (pilih yang landscape).

## Isi folder

| File | Gunanya |
|------|---------|
| `scripts/siapkan-surah.mjs` | Mengunduh teks Arab, terjemah, dan audio tiap ayat |
| `scripts/render.mjs` | Menyuruh Remotion membuat file MP4 |
| `src/Root.tsx` | Mengukur panjang audio tiap ayat → menentukan durasi video |
| `src/Tilawah.tsx` | Tampilan video: warna, huruf, posisi teks |
| `src/latar/` | Pilihan latar: polos, gua, dan video sendiri |
| `public/surah/` | Bahan yang sudah diunduh (teks dan audio) |

Ingin mengubah warna? Buka `src/Tilawah.tsx`, cari bagian **Pengaturan tampilan** di atas.
