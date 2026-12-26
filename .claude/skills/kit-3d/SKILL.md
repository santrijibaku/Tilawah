---
name: kit-3d
description: Membuat video 3D gaya santri langit (Remotion + three.js) untuk seri mana pun (Riyadus, Asbabun Nuzul, dll.). Pakai saat diminta adegan 3D, tokoh 3D tanpa wajah, gerak/animasi tokoh dan kamera, transisi sapuan cahaya, tekstur foto Poly Haven, sosok cahaya Nabi ﷺ, atau mempercepat render 3D. Kode ada di folder kit-3d/.
---

# Kit 3D santri langit

Semua bahan ada di `kit-3d/` (lihat `kit-3d/README.md` untuk daftar file). Skill ini berisi aturan dan cara kerja yang sudah diuji di video Riyadus no. 40.

## Aturan tetap (dari pemilik dan ustadz)
- Balas pemilik dalam bahasa Indonesia sederhana dan singkat.
- TEKS LAMA TIDAK DIUBAH (Arab, terjemah, caption, sumber, narasi). Yang diganti hanya visual.
- Rasulullah ﷺ: hanya **sosok cahaya** (bentuk jubah + sorban dari cahaya lembut tembus pandang, TANPA wajah, tanpa warna kulit, tanpa rincian) dengan kaligrafi **محمد** di atas dan **ﷺ** di bawahnya, kecil, di tengah tubuh cahaya (`SosokNur3D` + `NamaNur3D`). Bisa juga hanya kaligrafi. Sudah disetujui pemilik; ikuti bagian BAKU di bawah.
- Malaikat tidak digambar. Tokoh lain TANPA WAJAH. Surga tidak digambar. Tidak ada adegan membunuh atau hukuman had. Tema akhir zaman tanpa sosok.
- Tidak mengarang kisah, dalil, atau hukum. Naskah atau terjemah buatan AI ditandai "perlu diperiksa ustadz".
- Musik tidak dipakai kecuali disetujui ustadz.
- Tindakan publik, pengeluaran, atau penghapusan butuh izin pemilik. Jangan minta kata sandi, kode verifikasi, kunci API, data KTP, atau data pembayaran.
- Uji pendek dulu (±13 detik), kirim ke pemilik, tunggu izin sebelum render penuh. Arsipkan tiap uji di `arsip-uji/` dan catat di `arsip-uji/RIWAYAT-UJI.md` (contoh: `kit-3d/catatan/RIWAYAT-UJI.md`).

## Sosok Rasulullah ﷺ — BAKU, harus sama di semua video (disetujui pemilik 26 Des 2026: "oke asal konsisten")
Pakai persis seperti ini, jangan diubah bentuk, warna, atau ukurannya:
```tsx
// x, z = posisi berdiri; rotY = arah hadap (0 = menghadap +z)
<SosokNur3D p={[x, 0, z]} rotY={rotY} f={frame} kuat={1} />
<NamaNur3D p={[x, 1.2, z]} lebar={0.3} />   // محمد di atas, ﷺ di bawah, tepat di tengah tubuh cahaya
<Pendar p={[x, 2.0, z - 0.65]} s={9} opa={0.22} warna="#FFE7B0" />   // pendar lembut di belakang
```
- Tinggi sama dengan tokoh lain (±1,75 m), berdiri tegak, diam (hanya pendar bernapas pelan). Tanpa wajah, tanpa warna kulit, tanpa tangan atau rincian.
- Kaligrafi: font Amiri tebal, emas bergradasi, dua baris (محمد besar di atas, ﷺ lebih kecil di bawah). Selalu di titik tengah tubuh (x dan z sama dengan sosok), tidak di depan atau samping.
- `kuat` boleh naik pelan 0,85 → 1 saat adegan dimulai. Tidak berkedip, tidak bergerak berpindah tempat.
- Tokoh lain di depannya menunduk (`tunduk` ±0,08) dan berdiri sekitar 1 m darinya.
- Contoh dipakai: `contoh/Video3D40.tsx` → `Mengadu` (adegan sabda).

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

## Skill pendukung
`threejs-*` (MIT, cloudai-x/threejs-skills), `gsap-animation`, `remotion-best-practices`.
