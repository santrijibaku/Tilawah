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

Selain video, `npm run render` juga membuat di folder `out/`:
- `...-sampul.jpg` — gambar sampul (thumbnail) YouTube 1280×720
- `...-youtube.txt` — judul, deskripsi, **daftar bab**, **tag**, dan **daftar pengaturan upload** (audiens, kategori, playlist, dll.) untuk YouTube. Untuk membuat ulang file ini saja tanpa video: `npm run render -- 18 --hanya-teks`

Setiap video diawali **kartu pembuka** (nama surah, arti, jumlah ayat, ringkasan isi) dan
diakhiri **kartu penutup** (Shadaqallahul 'azhim, sumber, ajakan berlangganan).

- Nama channel & nama qari: ubah di `pengaturan.json`
- Nama Indonesia, arti, ringkasan, dan bagian kisah tiap surah: ubah di `src/info-surah.json`

## Memilih suara qari

| Sumber | Perintah | Surah tersedia | Monetisasi YouTube |
|---|---|---|---|
| Mishary Alafasy (everyayah.com) | `npm run siapkan -- 18` | 1–114 | ⚠️ Berisiko kena klaim hak cipta |
| Copyright Free Sadaqah (CC0) | `npm run siapkan -- 112 --sumber=cfs` | 1 dan 93–114 (kecuali 96) | ✅ Diizinkan tertulis oleh pembuatnya |

Untuk membuat videonya, tambahkan pilihan yang sama: `npm run render -- 112 --sumber=cfs`.

Rekaman Copyright Free Sadaqah berupa satu file per surah, jadi program **memotongnya per ayat
secara otomatis** dengan mencari jeda diam antar-ayat. Program memeriksa sendiri hasilnya dan
menampilkan ⚠️ jika ada potongan yang mencurigakan. Tetap tonton hasilnya sebelum diunggah
untuk memastikan teks dan suara pas.

Lisensi (dari situs mereka): *"These original Quran recitation audio recordings were recorded by
Copyright Free Sadaqah and are dedicated to the public domain under the Creative Commons CC0 1.0
Universal dedication... You may also monetize videos that use these recordings on YouTube."*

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

### Mencari video latar otomatis dari Pexels

Pexels memberi video gratis yang boleh dipakai tanpa masalah hak cipta
([lisensi Pexels](https://www.pexels.com/license/)). Butuh kunci API gratis dari pexels.com/api.

```bash
npm run cari-latar -- 18              # cari sesuai tema surah (lihat tema-latar.json)
npm run cari-latar -- 18 2            # kurang cocok? ambil pilihan ke-2, ke-3, dst.
npm run cari-latar -- 18 "waterfall"  # cari dengan kata kunci sendiri (bahasa Inggris)
npm run render -- 18                  # buat videonya dengan latar baru
```

- Video yang judulnya menunjukkan ada orang otomatis dilewati.
- Sumber video (link & nama pembuat) dicatat di `latar-sumber.json` di folder surahnya.
- Tema tiap surah bisa diubah di file `tema-latar.json`.
- Di komputer sendiri, simpan kuncinya di variabel `PEXELS_API_KEY`.
- Tidak ingin memakai video lagi? Hapus file `latar.mp4` di folder surahnya.

## Isi folder

| File | Gunanya |
|------|---------|
| `scripts/siapkan-surah.mjs` | Mengunduh teks Arab, terjemah, dan audio tiap ayat |
| `scripts/render.mjs` | Membuat video MP4, gambar sampul, dan deskripsi YouTube |
| `scripts/cari-latar.mjs` | Mencari video latar di Pexels (butuh kunci API) |
| `src/Root.tsx` | Mengukur panjang audio tiap ayat → menentukan durasi video |
| `src/Tilawah.tsx` | Tampilan video: warna, huruf, posisi teks |
| `src/latar/` | Pilihan latar: polos, gua, dan video sendiri |
| `scripts/potong-ayat.mjs` | Memotong rekaman satu surah menjadi per ayat |
| `public/surah/` | Bahan yang sudah diunduh (teks dan audio) |

Ingin mengubah warna? Buka `src/Tilawah.tsx`, cari bagian **Pengaturan tampilan** di atas.
