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

## Isi folder

| File | Gunanya |
|------|---------|
| `scripts/siapkan-surah.mjs` | Mengunduh teks Arab, terjemah, dan audio tiap ayat |
| `scripts/render.mjs` | Menyuruh Remotion membuat file MP4 |
| `src/Root.tsx` | Mengukur panjang audio tiap ayat → menentukan durasi video |
| `src/Tilawah.tsx` | Tampilan video: warna, huruf, posisi teks |
| `public/surah/` | Bahan yang sudah diunduh (teks dan audio) |

Ingin mengubah warna? Buka `src/Tilawah.tsx`, cari bagian **Pengaturan tampilan** di atas.
