# Prompt untuk sesi lain (mis. Asbabun Nuzul)

Salin teks di bawah ini ke sesi Code yang lain.

---

Ambil kit 3D santri langit dari cabang `kit-3d` di repo ini, lalu pakai untuk video seri kita.

1. Ambil foldernya tanpa pindah cabang:
   ```
   git fetch origin kit-3d
   git checkout origin/kit-3d -- kit-3d .claude/skills
   ```
2. Baca `.claude/skills/kit-3d/SKILL.md` (aturan adab, gerak, kamera, transisi, render) dan `kit-3d/README.md` (daftar file).
3. Pasang paket: `npm i three@^0.169.0 @react-three/fiber@^8.17.10 @remotion/three@^4.0.549` dan `npm i -D @types/three`.
4. Salin `kit-3d/src/*` ke `src/`, `kit-3d/public/*` ke `public/`, dan `kit-3d/scripts/*` ke `scripts/`. Jangan menimpa file yang sudah ada tanpa melihat isinya dulu.
5. Yang paling penting untuk dipakai ulang adalah **gerak dan animasinya**:
   - Jalan dengan langkah yang mengikuti jarak (`buatJalur`, `gerak`).
   - Kepala menoleh lebih dulu, lalu badan menyusul (`toleh`, `hd`, `angLerp`).
   - Tangan pakai IK dan barang ikut tangan pemegangnya (`lw`, `tangan`).
   - Satu gerak kamera pelan per bidikan.
   - Transisi sapuan cahaya emas (`Sapu`, `Lapis`, daftar `SHOT` di `kit-3d/contoh/Video3D40.tsx`).
   - Tekstur foto dan HDRI dari Poly Haven, lalu color grading.
   Bentuk objek (koin, kambing, palem, masjid, dll.) dibuat untuk Riyadus. Boleh dipakai bila cocok, atau diganti sesuai kisah seri ini.
6. Aturan tetap:
   - Teks lama tidak diubah.
   - Rasulullah ﷺ hanya sosok cahaya tanpa wajah, dengan kaligrafi محمد di atas dan ﷺ di bawah, kecil di tengah tubuh cahaya.
   - Tokoh lain: ikuti `ATURAN-TOKOH.md` (boleh berwajah generik yang konsisten, kecuali Nabi & malaikat). Malaikat dan surga tidak digambar.
   - Tidak mengarang kisah, dalil, atau hukum.
   - Musik hanya bila disetujui ustadz.
   - Uji pendek dulu dan tunggu izin pemilik sebelum render penuh.
7. Konsep video: hook di depan, lalu tokoh 3D pengantar sebentar (`scripts/gabung_hook.sh` dengan `kit-3d/pengantar/pembuka-3d.mp4`), lalu cerita.
8. Render cepat dan cek kedip:
   ```
   bash scripts/render_bagi.sh src/index.ts <Komposisi> out/x.mp4 '{}' 4
   python3 scripts/cek_kedip.py out/x.mp4 | awk '$3>500'
   ```
   Lonjakan hanya boleh muncul di frame sapuan cahaya.
9. Balas pemilik dalam bahasa Indonesia yang sederhana dan singkat.
