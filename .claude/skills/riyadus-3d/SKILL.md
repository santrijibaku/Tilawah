---
name: riyadus-3d
description: Membuat atau memperbaiki video Riyadus Shalihin bergaya 3D (three.js di Remotion) untuk @santri_langit.id. Pakai saat diminta adegan 3D, tokoh 3D tanpa wajah, membuat 3D lebih realistis/detail, atau mempercepat render 3D.
---

# Video Riyadus 3D (Remotion + three.js)

## Aturan tetap (dari pemilik dan ustadz)
- Balas pemilik dalam bahasa Indonesia sederhana, singkat.
- TEKS LAMA TIDAK DIUBAH: Arab, terjemah, caption, sumber, narasi. Yang diganti hanya visual.
- Rasulullah ﷺ: sosok cahaya (bentuk jubah + sorban dari cahaya lembut, TANPA wajah, tanpa rincian) dengan kaligrafi محمد di atas dan ﷺ di bawah, kecil di tengah tubuh cahaya (`SosokNur3D`, `NamaNur3D`; baku, lihat bagian "Sosok Rasulullah ﷺ — BAKU"). Malaikat tidak digambar. Tokoh lain TANPA WAJAH. Surga tidak digambar. Tidak ada adegan membunuh atau hukuman had. Tema akhir zaman tanpa sosok.
- Tidak mengarang kisah atau dalil. Yang belum diperiksa ustadz ditandai.
- Gerak: tidak berkedip, tanpa zoom ekstrem, satu gerak kamera pelan per adegan, tanpa roll/whip pan. Transisi: sapuan garis cahaya emas tipis (`Sapu`), bukan balik halaman.
- Gerak logis: barang dipegang tangan yang membawanya, kepala menoleh mendahului badan, langkah mengikuti jarak (tidak meluncur).
- Setiap uji diarsipkan di `arsip-uji/` dan dicatat di `arsip-uji/RIWAYAT-UJI.md`.
- Uji pendek dulu, kirim ke pemilik, tunggu izin sebelum render penuh.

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

## Konsep video 3D (disetujui pemilik, video 40)
- Urutan: hook (adegan pembuka video kisah) → tokoh 3D pengantar sebentar (`pembuka-3d.mp4`) → cerita. Sambung dengan `scripts/gabung_hook.sh` (IN/OUT/P bisa diganti).
- Latar 3D di bawah, teks/kartu/suara lama dari `HadistShorts` mode `tanpaLatar` (contoh `src/Video3D40.tsx` di cabang `riyadus-3d`, komposisi `Hadist3D40`). Satu kalimat ≈ satu bidikan, pergantian dengan sapuan cahaya.
- Hasil acuan: `out/hadist-40-3d.mp4` di cabang `riyadus-3d`. Kit lengkap untuk seri lain: cabang `kit-3d` (lihat skill `kit-3d`).

## Teknik dari 5 video referensi (hanya TEKNIK, gambarnya tidak ditiru)
Semua video berpola sama: adegan polos ("permintaan biasa") -> satu kata kunci ditambahkan per langkah pada adegan YANG SAMA -> "semua menyala" -> ajakan komentar. Penonton melihat detail bertambah bertahap. Transisi antarlangkah: garis cahaya vertikal yang menyapu layar (sama dengan `Sapu` kita).

Kata kunci yang tampak di video (urut kemunculan, digabung):
1. **Noise displacement** - tanah rata jadi bukit; tebing datar jadi batu retak.
2. **Procedural modeling** - bangunan dirakit sepotong demi sepotong.
3. **Instanced foliage** - satu daun/pohon disalin ribuan kali (InstancedMesh). Pohon fraktal: cabang membelah jadi cabang kecil. Alpha masking: daun dari bidang datar bertekstur tembus.
4. **PBR materials / procedural textures** - kayu, ijuk, ukiran, serat kayu, lumut tiap papan; base colour dulu, lalu tekstur.
5. **Normal mapping** - relief palsu (batu retak). **Roughness map** - kilap beda per bahan.
6. **Shadow mapping (soft shadows/PCSS)** - "sekarang ada bobotnya"; pagar membayangi lantai.
7. **Ambient occlusion (GTAO)** - lebih gelap di pertemuan benda (halus).
8. **Water shader** - planar reflection (adegan digambar terbalik di air), flow map (riak dan buih mengikuti arus).
9. **Sky lighting** - langit dan matahari menerangi adegan; **lighting** lampu jalan/jendela.
10. **Volumetric light / fog** - berkas cahaya di kabut, kabut di pelabuhan.
11. **Particle systems** - debu, kelopak, kabut air terjun, hujan + riak.
12. **Emissive + bloom** - lentera benar-benar bercahaya (cocok untuk NUR Rasulullah ﷺ).
13. **Post-processing / color grading** - bloom, kontras, butiran; "jadinya kayak film".
14. **Suara suasana** - angin, burung (video rumah gadang juga menambah musik; untuk kita musik TIDAK dipakai kecuali disetujui ustadz).

Gaya penyajian:
- Label kata kunci besar + nomor "(04/10)" atau "STEP 06/11" dengan garis progres putus-putus; satu baris kecil penjelasan di bawahnya.
- Lingkaran coret tangan, panah dengan catatan pendek tulisan tangan.
- Pembuka "BEFORE / AFTER" atau "Satu prompt AI -> hasilnya kayak gini".
- Penutup: semua kata kunci menyala + ajakan komentar satu kata (pemicu balasan otomatis).

Penerapan untuk Riyadus (saran, belum diuji):
- Bisa sangat ringan di CPU: noise displacement, procedural modeling, instancing, PBR + normal/roughness dari canvas, kabut (`scene.fog`), partikel, emissive.
- Sedang: soft shadow, sky shader, berkas cahaya palsu (kerucut aditif, sudah ada `BerkasCahaya`).
- Berat di CPU (uji dulu waktunya): bloom/AO/color grading lewat `@react-three/postprocessing`, refleksi air.
- Video ber-Blender (Claude + Blender) memakai alat lain; Blender gratis tapi render realistis butuh GPU atau sangat lama di CPU.

## 5 alat dari video referensi "bikin dunia 3D bareng Claude" (dinilai untuk proyek ini)
1. **MapAnything** (facebookresearch) - beberapa foto/video -> model 3D ukuran asli. Butuh GPU; kita tidak punya foto lokasi asli. TIDAK dipakai.
2. **mcp-for-blender** (ahujasid/blender-mcp) - Claude mengendalikan Blender dengan bahasa biasa. Untuk sesi di komputer pemilik yang ada Blender. Di sandbox cukup `blender --background --python skrip.py` tanpa MCP.
3. **Hunyuan3D-2** (Tencent) - satu foto -> model 3D detail. Butuh GPU besar. Alternatif gratis: web resmi Hunyuan3D; pemilik membuat model (tokoh TANPA WAJAH, benda) lalu mengirim file .glb, Claude memasangnya di three.js.
4. **UniRig** (VAST-AI-Research) - memasang rangka (rig) otomatis ke model. Butuh GPU. Alternatif: rangka sendiri (sudah ada di `Manusia`) atau auto-rig gratis Mixamo oleh pemilik.
5. **Poly Haven** - perpustakaan gratis CC0: tekstur foto (batu pasir, plester, kayu, kain), HDRI langit (pencahayaan realistis), model benda. Paling berguna dan ringan di CPU. Butuh akses host `api.polyhaven.com` dan `dl.polyhaven.org`.
Urutan yang disarankan: (a) Poly Haven untuk tekstur + HDRI, (b) model .glb dari Hunyuan3D web bila perlu benda khusus, (c) gerak tetap dari kerangka kita sendiri.

## Cara di repo ini
- Pustaka: `src/Dunia3D.tsx` (tokoh `Manusia`, masjid, rumah, palem) dan `src/Detail3D.tsx` (tekstur batu berelief, tenun, tangga, guci, debu, `Sapu`). Contoh koreografi: `src/Uji3D.tsx` (waktu global `tg`, fungsi `gerak`). Versi terbaru (objek realis, Poly Haven, koin, sosok cahaya) ada di cabang `riyadus-3d` dan `kit-3d`.
- Tekstur dibuat dengan canvas (bukan filter SVG feTurbulence layar penuh, itu bikin kedip).
- `ThreeCanvas` frameloop "demand": objek async baru tampil di frame berikutnya; still tunggal bisa kosong, video benar.
- Skill pendukung (MIT, cloudai-x/threejs-skills): `threejs-materials`, `threejs-textures`, `threejs-lighting`, `threejs-geometry`, `threejs-shaders`, `threejs-postprocessing`, `threejs-performance`, `threejs-react-three-fiber`.

## Render cepat (sudah diuji 26 Des 2026, mesin 4 CPU tanpa GPU)
- Satu proses `--concurrency=1`: 96 frame = 59 detik.
- `--concurrency=2`: 63 detik (tidak lebih cepat, dan berisiko kotak-kotak).
- **4 proses terpisah, masing-masing `--concurrency=1` dan rentang `--frames` sendiri: 96 frame = 23 detik (±2,5x lebih cepat).** Hasil frame sama dengan render satu proses.
- Pakai `scripts/render_bagi.sh` (bagi frame ke N proses, gabung tanpa geser waktu, lalu pasang audio).
- Lebih cepat lagi (gratis): render di komputer pemilik yang punya kartu grafis (`npx remotion render ... --gl=angle`).

## Teknik baru (uji v6–v9, cabang `riyadus-3d`)
- **Lensa:** `Kanvas` memakai DepthOfField. Mode render bawaan 'c' (SMAA + kabur setengah resolusi) 37% lebih cepat dari mode lama 'a' dengan SSIM 0,99. Benda tipis (koin, kain) harus berjarak ≥ 5 mm dari permukaan di bawahnya, kalau tidak, benda itu "tenggelam" karena kedalaman efek lensa kurang teliti.
- **Gerak:** kurva rekaman Mixamo (`src/gerak-mocap.json`, dari contoh resmi three.js) untuk jalan dan diam. Tiap tokoh punya irama sendiri. Berat badan pindah, napas mengangkat bahu, kepala menoleh, menunduk, dan memiring pelan (3–6°), keliman jubah tertinggal. Isyarat `isyaratKepala('angguk' | 'geleng', t)`.
- **Kepala:** dipahat tanpa mata dan mulut. Kulit dari ribuan sapuan airbrush lembut, rambut dan jenggot dibuat helai demi helai. JANGAN memberi bayangan di daerah mata karena akan tampak seperti mata atau alis.
- **Tabrakan:** `npx tsx scripts/cek_tabrakan.ts`. **Cari jalan otomatis:** `npx tsx scripts/cari_jalur.mts x1 z1 x2 z2 [lapang]` (Recast).
- **Fisika:** `npx tsx scripts/fisika_koin.mts` (Rapier) membuat letak dinar alami → `src/koin-fisika.json`.
- **Suara efek:** pemilik tidak mau (langkah, koin, kantong dihapus). Hanya narasi.
- Cek kepala dari dekat: komposisi `UjiKepala`, skrip `scripts/foto_kepala.sh`.
