---
name: riyadus-3d
description: Membuat atau memperbaiki video Riyadus Shalihin bergaya 3D (three.js di Remotion) untuk @santri_langit.id. Pakai saat diminta adegan 3D, tokoh 3D tanpa wajah, membuat 3D lebih realistis/detail, atau mempercepat render 3D.
---

# Video Riyadus 3D (Remotion + three.js)

## Aturan tetap (dari pemilik dan ustadz)
- Balas pemilik dalam bahasa Indonesia sederhana, singkat.
- TEKS LAMA TIDAK DIUBAH: Arab, terjemah, caption, sumber, narasi. Yang diganti hanya visual.
- Nabi ﷺ hanya sebagai cahaya (nur) atau kaligrafi; malaikat tidak digambar. Tokoh lain TANPA WAJAH. Surga tidak digambar. Tidak ada adegan membunuh atau hukuman had. Tema akhir zaman tanpa sosok.
- Tidak mengarang kisah atau dalil. Yang belum diperiksa ustadz ditandai.
- Gerak: tidak berkedip, tanpa zoom ekstrem, satu gerak kamera pelan per adegan, tanpa roll/whip pan. Transisi: sapuan garis cahaya emas tipis (`Sapu`), bukan balik halaman.
- Gerak logis: barang dipegang tangan yang membawanya, kepala menoleh mendahului badan, langkah mengikuti jarak (tidak meluncur).
- Setiap uji diarsipkan di `arsip-uji/` dan dicatat di `arsip-uji/RIWAYAT-UJI.md`.
- Uji pendek dulu, kirim ke pemilik, tunggu izin sebelum render penuh.

## Teknik dari 2 video referensi (hanya TEKNIK, gambarnya tidak ditiru)
Kedua video berpola "satu permintaan polos -> hasil realistis, bedanya hanya beberapa kata kunci", lalu kata kunci dibuka satu per satu pada adegan yang SAMA, sehingga penonton melihat detail bertambah bertahap.

Kata kunci yang tampak di video:
1. **Noise displacement** - tanah datar diberi noise sehingga jadi bukit/gundukan nyata.
2. **Procedural modeling** - bangunan disusun potongan demi potongan (dinding batu, atap bertingkat, ornamen), bukan satu kotak.
3. **Procedural noise** - warna permukaan diberi noise: tanah polos jadi tanah berbatu/abu gunung.
4. **Normal mapping** - relief palsu: batu tampak retak-retak walau modelnya sederhana.
5. **Roughness map** - kilap berbeda per bagian (logam mengilap, kain/batu kusam).

Tambahan dari pengetahuan umum 3D (BUKAN dari video, tandai sebagai saran):
6. Ambient occlusion (sudut dan celah lebih gelap).
7. Pencahayaan langit/HDRI hangat + bayangan lembut.
8. Kabut atmosfer/debu untuk kedalaman.
9. Scatter/instancing: kerikil, rumput, barang kecil disebar acak.
10. Color grading akhir (hangat, kontras lembut) + sedikit depth of field.

Gaya penyajian yang bisa ditiru: judul kata kunci besar di atas, nomor kecil "(01/10)", lingkaran coret tangan, panah dengan catatan pendek; sapuan cahaya vertikal sebagai transisi.

## Cara di repo ini
- Pustaka: `src/Dunia3D.tsx` (tokoh `Manusia`, masjid, rumah, palem) dan `src/Detail3D.tsx` (tekstur batu berelief, tenun, tangga, guci, debu, `Sapu`). Contoh koreografi: `src/Uji3D.tsx` (waktu global `tg`, fungsi `gerak`). Semua ada di cabang `skill-remotion`.
- Tekstur dibuat dengan canvas (bukan filter SVG feTurbulence layar penuh, itu bikin kedip).
- `ThreeCanvas` frameloop "demand": objek async baru tampil di frame berikutnya; still tunggal bisa kosong, video benar.
- Skill pendukung (MIT, cloudai-x/threejs-skills): `threejs-materials`, `threejs-textures`, `threejs-lighting`, `threejs-geometry`, `threejs-shaders`, `threejs-postprocessing`, `threejs-performance`, `threejs-react-three-fiber`.

## Render cepat (sudah diuji 26 Des 2026, mesin 4 CPU tanpa GPU)
- Satu proses `--concurrency=1`: 96 frame = 59 detik.
- `--concurrency=2`: 63 detik (tidak lebih cepat, dan berisiko kotak-kotak).
- **4 proses terpisah, masing-masing `--concurrency=1` dan rentang `--frames` sendiri: 96 frame = 23 detik (±2,5x lebih cepat).** Hasil frame sama dengan render satu proses.
- Pakai `scripts/render_bagi.sh` (bagi frame ke N proses, gabung tanpa geser waktu, lalu pasang audio).
- Lebih cepat lagi (gratis): render di komputer pemilik yang punya kartu grafis (`npx remotion render ... --gl=angle`).
