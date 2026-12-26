---
name: kit-3d
description: Membuat video 3D gaya santri langit (Remotion + three.js) untuk seri mana pun (Riyadus, Asbabun Nuzul, dll.). Pakai saat diminta adegan 3D, tokoh 3D tanpa wajah, gerak/animasi tokoh dan kamera, transisi sapuan cahaya, tekstur foto Poly Haven, sosok cahaya Nabi ﷺ, atau mempercepat render 3D. Kode ada di folder kit-3d/.
---

> **WAJIB:** baca dan ikuti `LOGIKA-ADEGAN.md` (kisah nyata: tokoh konsisten, pose sesuai cerita, tidak melayang, percakapan berhadapan, proporsi, bersandar pada benda nyata). Periksa gambar diam per adegan sebelum render penuh.

# Kit 3D santri langit

Semua bahan ada di `kit-3d/` (lihat `kit-3d/README.md` untuk daftar file). Skill ini berisi aturan dan cara kerja yang sudah diuji di video Riyadus no. 40.

## Aturan tetap (dari pemilik dan ustadz)
- Balas pemilik dalam bahasa Indonesia sederhana dan singkat.
- TEKS LAMA TIDAK DIUBAH (Arab, terjemah, caption, sumber, narasi). Yang diganti hanya visual.
- Rasulullah ﷺ: hanya **sosok cahaya** (bentuk jubah + sorban dari cahaya lembut tembus pandang, TANPA wajah, tanpa warna kulit, tanpa rincian) dengan kaligrafi **محمد** di atas dan **ﷺ** di bawahnya, kecil, di tengah tubuh cahaya (`SosokNur3D` + `NamaNur3D`). Bisa juga hanya kaligrafi. Wajib diperiksa ustadz sebelum tayang.
- Malaikat tidak digambar. Tokoh lain: ikuti `ATURAN-TOKOH.md` (sejak 26 Des 2026 boleh berwajah generik yang konsisten, kecuali Nabi & malaikat; perempuan tetap tanpa wajah sampai ada arahan). Surga tidak digambar. Tidak ada adegan membunuh atau hukuman had. Tema akhir zaman tanpa sosok.
- Tidak mengarang kisah, dalil, atau hukum. Naskah atau terjemah buatan AI ditandai "perlu diperiksa ustadz".
- Musik tidak dipakai kecuali disetujui ustadz.
- Tindakan publik, pengeluaran, atau penghapusan butuh izin pemilik. Jangan minta kata sandi, kode verifikasi, kunci API, data KTP, atau data pembayaran.
- Uji pendek dulu (±13 detik), kirim ke pemilik, tunggu izin sebelum render penuh. Arsipkan tiap uji di `arsip-uji/` dan catat di `arsip-uji/RIWAYAT-UJI.md` (contoh: `kit-3d/catatan/RIWAYAT-UJI.md`).

## Konsep video (disetujui pemilik)
1. **Hook** di depan (kalimat pembuka video kisah).
2. **Tokoh 3D pengantar sebentar** ("Satu kisah dari kitab ... Tonton sampai habis, ya!"), memakai klip yang sudah ada.
3. **Cerita** berlanjut.
Penyambungan: `kit-3d/scripts/gabung_hook.sh (P=kit-3d/pengantar/pembuka-3d.mp4)` (tanpa suara baru, semua audio dari file yang ada).

## Gerak dan animasi (bagian paling penting)
- Satu waktu global per adegan (`tg` = frame). Semua gerak dihitung dari `tg`, tidak ada keadaan acak per frame, jadi aman dirender terpisah-pisah dan tidak berkedip.
- **Berjalan**: `buatJalur(titik)` membuat jalur halus (CatmullRom), `gerak(tg, mulai, panjang, kecepatan)` memberi jarak dengan percepatan dan perlambatan. Fase langkah = `π * jarak / STEP` (STEP 0,52 m), jadi **kaki mengikuti jarak dan tidak meluncur**. Arah badan = arah jalur.
- **Memutar badan**: `angLerp(a, b, t)` (lewat sudut terdekat). **Kepala menoleh lebih dulu** (`toleh`, dibatasi ±1,1 rad dengan `hd()`), badan menyusul beberapa frame kemudian.
- **Tangan**: IK dua ruas (`ik()` di `Dunia3D.tsx`). Target tangan diberi dalam koordinat dunia; `lw(x, z, rot, [kiri, tinggi, depan])` mengubah posisi relatif badan ke dunia.
- **Barang dipegang tangan yang membawanya**: posisi barang = posisi tangan pemegang saat itu. Serah terima: tangan pemberi dan penerima bertemu di titik yang sama, barang berpindah tepat di frame itu.
- Menunduk (`tunduk`) untuk adab saat berhadapan, napas halus (`sin(f/26)`), jubah bergelombang mengikuti langkah.
- Pola menghadap: karakter menghadap +z; rotY = atan2(dx, dz).

## Kamera dan transisi
- Satu gerak kamera pelan per bidikan (dolly, geser, mundur, atau naik sedikit) dengan easing `ease(sm(f, 0, lama))`. Tanpa zoom ekstrem, roll, atau whip pan.
- FOV 32–36 (agak tele). Jarak tokoh: ±7 m untuk dua orang seluruh badan, ±9–11 m untuk adegan luas. Kalau ada kartu teks di atas, tokoh harus ada di bawah kartu.
- Transisi antarbidikan: **sapuan garis cahaya emas tipis** (`Sapu`, 14 frame). Bidikan berikutnya sudah dimulai 8 frame sebelumnya di bawah. Pola susun ada di `kit-3d/contoh/Video3D40.tsx` (`SHOT`, `Lapis`).
- Bidikan mengikuti kalimat narasi (satu kalimat ≈ satu bidikan).
- Lapisan akhir: color grading ringan (`saturate(1.06) contrast(1.05)` + gradasi hangat soft-light + vignette), latar diredupkan 35% saat ada kartu sabda/pelajaran.

## Realisme (ringan di CPU)
- Tekstur foto CC0 Poly Haven (`kit-3d/public/polyhaven`): batu pasir, kayu, linen, kulit; HDRI gurun `goegap` untuk cahaya pantul. Muat semuanya dulu dengan `usePramuatPH()` sebelum menggambar (kalau tidak, frame awal kosong).
- Bayangan lembut (`shadows="soft"`), pendar lampu (`Pendar`, pengganti bloom), debu melayang (`Debu`, jangan terlalu dekat kamera), berkas cahaya (`BerkasCahaya`).
- Koin, kantong, guci, keranjang, palem, kambing, lentera, air mancur, tenda: `kit-3d/src/Objek3D.tsx`. Bentuk-bentuk ini dibuat untuk Riyadus; untuk seri lain boleh dipakai atau diganti.

## Render cepat (mesin 4 CPU tanpa GPU)
- `bash kit-3d/scripts/render_bagi.sh src/index.ts <Komposisi> out/x.mp4 '{}' 4`: 4 proses terpisah, masing-masing `--concurrency=1`. Sekitar 2,5x lebih cepat. Hasil frame sama dengan render satu proses.
- Selalu `--gl=angle --browser-executable=/usr/bin/google-chrome`.
- Cek kedip: `python3 kit-3d/scripts/cek_kedip.py out/x.mp4 | awk '$3>500'`. Lonjakan hanya boleh di frame sapuan cahaya.
- Cek visual sebelum render penuh: `foto_frame.sh` (beberapa frame), `foto_tokoh.sh` (tokoh 4 sudut), `foto_objek.sh` (9 objek).

### Catatan untuk video lukis 2D (Asbabun Nuzul, 26 Des 2026)
- `render_bagi.sh` hanya mempercepat adegan three.js (WebGL tanpa GPU berjalan satu utas). Untuk video lukis 2D, uji 13 detik: satu proses `--concurrency=4` = 3 menit 39 detik, `render_bagi.sh` 4 proses = 5 menit 56 detik (lebih lambat karena bundel, daftar komposisi, dan render suara terpisah). Jadi untuk lukis 2D pakai `scripts/render-semua.sh` (sudah `--concurrency=4`).
- `render_bagi.sh` sekarang bisa uji sebagian: `MULAI=360 AKHIR=749 bash scripts/render_bagi.sh ...`. Chrome bawaan = headless shell Playwright; `GL` kosong = bawaan Remotion (isi `GL=angle` untuk three.js).
- Mode `halus` di AsbabKisah (`src/transisi.tsx`): lebur halus antaradegan dan antarbidikan (sapuan cahaya emas DIHAPUS atas permintaan pemilik 26 Des 2026, jangan dipakai lagi di seri asbab), kamera tanpa roll/tilt/hentakan, goyang tangan dikecilkan, color grading hangat. Aktif dengan props `"halus": true` (atau `HALUS=1 scripts/render-semua.sh k:p`).

## Skill pendukung
`threejs-*` (MIT, cloudai-x/threejs-skills), `gsap-animation`, `remotion-best-practices`.
