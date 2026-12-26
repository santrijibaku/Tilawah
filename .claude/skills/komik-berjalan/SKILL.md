---
name: komik-berjalan
description: Membuat video gaya KOMIK BERJALAN (motion comic) untuk santri_langit.id dari aset lukis yang SUDAH ADA (latar-ai, lembar tokoh, peta kedalaman) supaya hemat kredit. Pakai saat diminta gaya komik, panel komik, balon kata, motion comic, atau saat ingin video baru tanpa banyak kredit gambar/video.
---

> **WAJIB:** baca dan ikuti `LOGIKA-ADEGAN.md` (kisah nyata: tokoh konsisten, pose sesuai cerita, tidak melayang, percakapan berhadapan, proporsi, bersandar pada benda nyata). Periksa gambar diam per adegan sebelum render penuh.

# Komik berjalan (motion comic) — hemat kredit

Tujuan: kredit yang sudah dipakai untuk gaya lukis tidak sia-sia. Semua lukisan latar (`public/latar-ai/*.png`),
lembar tokoh (`public/latar-ai/<folder>/`), peta kedalaman (`public/kedalaman/`) dan adegan lukis
(`latarLukis()` di `src/ilustrasi-lukis.tsx`) dipakai ulang di dalam panel komik. Kode: `src/KomikBerjalan.tsx`
(`HalamanKomik`, `Panel`, contoh `KomikUji`).

## Kenapa hemat
Di komik, gerak tidak harus dianimasikan penuh. Penonton menerima "pose kunci" per panel:
panel 1 tokoh di pintu, panel 2 tokoh sudah di masjid. Jadi tidak perlu klip video jalan (Kling ±2.400 kredit/shot).
- Pose baru cukup 1 gambar lembar pose (±190 kredit untuk 8 pose), bukan video.
- Siklus jalan yang sudah ada dipakai ulang: `jalan-v2` (42 gambar), `jalan`, `jalan-tua`, `ihram-tawaf`, `ihram-sai`.
- Gerak "hidup" gratis dari kode: kamera pelan di dalam panel, parallax kedalaman, napas/goyang (`TokohUrutan`),
  debu/cahaya, balon kata muncul dengan pegas, panel masuk satu per satu.

## Anggaran gerak (urutan prioritas, pakai yang paling murah dulu)
1. Gratis: kamera dalam panel (zoom 1,0 -> 1,1), parallax kedalaman, partikel, panel muncul, balon/kotak narasi.
2. Gratis: tokoh yang sudah ada (lembar pose & siklus jalan) diletakkan di adegan.
3. Murah (±190 kredit): satu lembar pose baru (8 pose, latar transparan, `gpt-image-2.5-sunburst`), lalu
   `python3 scripts/potong_lembar.py <lembar-satu-baris.png> 8 public/latar-ai/<folder>` (lembar 2x4 digabung dulu jadi 1 baris).
4. Mahal (hindari): klip video AI. Hanya bila pemilik setuju, dengan `estimate_only` dulu.

## Tata letak halaman 1080x1920
- 3-4 panel per halaman, jarak antarpanel (gutter) 30-40 px, bingkai tinta 6 px, bayangan offset.
- Pola: lebar atas (1000x560) -> dua panel tegak (480x640) -> lebar bawah (1000x380). Panel boleh miring ±1°.
- Satu kalimat narasi = satu panel (atau satu balon). Panel berikutnya muncul tepat saat kalimatnya dibaca (`muncul` = frame mulai kalimat dari `waktu.json`).
- Setelah halaman penuh: ganti halaman (panel baru masuk satu per satu). Jangan pakai sapuan cahaya emas (dihapus atas permintaan pemilik).
- Kotak narasi (krem, bingkai tinta) untuk narator; balon putih untuk ucapan tokoh. Teks tetap sama dengan naskah (tidak diubah).
- Kartu ayat, pelajaran, dan penutup tetap memakai kartu lama (konsisten dengan seri).

## Aturan isi (wajib, lihat `ATURAN-TOKOH.md`)
- Nabi ﷺ dan malaikat: hanya cahaya/simbol/kaligrafi, tanpa figur. Ucapan Nabi ﷺ ditulis di KOTAK NARASI ("Rasulullah ﷺ bersabda: ..."), bukan balon yang keluar dari cahaya.
- Tokoh lain: boleh berwajah generik yang konsisten (pembaruan 26 Des 2026, menunggu konfirmasi ustadz); sementara tetap tanpa wajah. Perempuan tetap tanpa wajah, pakaian sopan.
- Thawaf & sa'i: jamaah berihram (lembar `ihram-tawaf`, `ihram-sai`).
- Nama yang tidak ada di riwayat diganti keterangan. Yahudi/Nasrani terhormat, tanpa simbol agama. Tanpa berhala.
- Isi balon dan kotak harus sama dengan sumber (kitab/hadits) yang dipakai naskah.

## Cara kerja
1. Daftar aset yang ada: `ls public/latar-ai` dan kasus `case 'lukis_...'` di `latarLukis()`.
2. Petakan tiap kalimat naskah ke satu panel: pilih `latar` yang cocok, `fokus` (titik di adegan 1080x1920), `zoom`.
3. Uji gambar diam dulu (`npx remotion still KomikUji ... --frame=<akhir>`), lalu uji pendek ±10-13 detik, kirim ke pemilik, tunggu izin.
4. Render: `scripts/render-semua.sh` (sudah `--concurrency=4`); cek kedip `python3 scripts/cek_kedip.py`.
5. Balas pemilik dalam bahasa Indonesia sederhana; sebut sisa kredit bila ada pemakaian.

## Catatan render berikutnya (dari pemilik, 26 Des 2026)
- Sapuan cahaya emas DIHAPUS di semua gaya. Transisi = lebur halus (`Sapu` di `src/transisi.tsx` sekarang memudar).
- Komik: kertas halaman tidak memudar saat ganti halaman (dulu ada kedip gelap ±0,3 dtk).
- Video contoh tidak perlu dirender kalau pemilik tidak meminta; cukup gambar diam untuk dicek.
- Pemakaian: props `"komik":"asbab"` (seri Asbabun Nuzul) atau `"komik":"sahabat","subjudul":"..."` (seri Kisah Sahabat) pada `AsbabNuzulKisah`.

## Uji gaya cel anime + cat air (26 Des 2026)
- Latar contoh: `public/latar-ai/uji-celair-kampung-gang.png` (edit dari lukisan lama, 433 kredit, keluar 16:9 -> lain kali minta 9:16).
- Lembar jalan 8 pose: `public/latar-ai/celair-jalan/` (190 kredit; lembar asli `lembar-celair-jalan-asli.png`), dipakai lewat `CELAIR_JALAN` + `Pejalan` (`majuPerGambar` 16, `perGambar` 4).
- Komposisi uji: `UjiGerakCelair` (8 dtk). Gerak lebih halus: satu klip video AI siklus jalan dibuat SEKALI lalu dipotong jadi lembar (cara `jalan-v2`, mirip skill sprite-gen).

## Pelajaran dari video "Blender x Claude: 5 hal yang saya ubah" (26 Des 2026)
- Gerak dari rekaman asli: tokoh jalan utama & keramaian memakai `jalan-v2` (42 gambar dari klip video asli), bukan rumus.
  Mixamo tidak dipakai (perlu akun Adobe dan untuk tokoh 3D).
- Kamera seperti lensa: sudah ada (parallax + fokus kabur dari peta kedalaman, `src/kamera.tsx`).
- Bahan & cahaya asli: sudah ada (Poly Haven di kit-3d; lukisan AI di seri lukis).
- Tidak saling tembus: `Keramaian` di mode halus diurutkan menurut kedalaman (y kaki) dan jarak minimal antarorang dinaikkan.
- Suara: tidak dipakai (permintaan pemilik).

## Wayang jalan buatan sendiri (0 kredit)
- Tokoh punya lembar pose tapi tidak punya siklus jalan -> potong satu pose berdiri:
  `python3 scripts/potong_wayang.py <pose.png> public/latar-ai/<folder> <y_kelim_jubah> <x_tengah_kaki> [terang_jubah=100]`
  (kaki = piksel gelap di bawah kelim; jubah tetap ikut badan).
- Pakai `WayangJalan` (src/ilustrasi-lukis.tsx): kaki menapak diam di tanah, kaki lain terangkat melengkung, badan naik-turun.
- Contoh: 2:187 adegan pulang (`wayang-pulang` dari `kerja/4.png`). Jangan pakai lembar jalan umum untuk tokoh bernama
  yang sudah punya lembar sendiri (pakaian jadi berganti).
- CATATAN PEMILIK: wayang jalan (kaki dipotong) dinilai KASAR -> jangan dipakai lagi. Pose menyeka keringat untuk berjalan
  pulang juga janggal. Lebih baik tokoh "sudah tiba" (pose asli) daripada jalan potongan.

## Gerak bagian tubuh bertopeng lembut (0 kredit) - `bagian` di Babak/Sprite
- Kepala/tangan dalam satu gambar diputar di titik sendi dengan topeng elips berpinggir lembut (tidak ada potongan keras).
  Inti topeng 62%: buat elips cukup BESAR agar seluruh kepala ada di inti (kalau tidak, tepi sorban tampak ganda).
- Percakapan: pastikan arah wajah BERTEMU (suami menengadah ke istri di tangga, istri menunduk ke suami) dan tokoh
  yang lebih dekat kamera tampak lebih tinggi (2:187 suami x1,3 di mode halus). Tangan yang bicara ikut bergerak per kalimat.
- Tidur: kepala terkantuk (terkulai pelan, tersentak), `tidur: true` = napas dalam & lambat.
- Timelapse (opsi): `TimelapseMalam` - lampu berkedip cepat & meredup, cahaya bulan bergeser. Untuk adegan menunggu lama.
- Tokoh yang pergi (mis. istri 2:187) lebih baik MEMUDAR ke dalam rumah daripada digambar berjalan dengan pose seadanya (masukan pemilik).
- Mode halus: pose diam yang digeser (langkah + ke) TIDAK lagi meluncur (tampak melayang, kaki tak menapak) -> muncul memudar di tujuan. Tidur: cukup 2 pose (duduk terkantuk -> bersandar), bersandar pada BENDA nyata (tempayan).
