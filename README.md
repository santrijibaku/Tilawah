# Tilawah: video Shorts Riyadus Shalihin (@santri_langit.id)

Video vertikal 1080x1920, 30 fps, dibuat dengan Remotion.

## Isi folder
- `src/` : kode video. `src/hadist.json` = data semua hadist (naskah, terjemah, adegan, teks layar).
- `naskah/` : naskah per video. `caption/` : caption, `SIAP-TAYANG.md`, `URUTAN-UPLOAD.json` (urutan unggah).
- `public/` : suara narasi, gambar, data tokoh.
- `out/` : hasil video. `out/hadist-N-lengkap.mp4` = siap tayang (Video 36-62 = kitab no. 1-27).
  `out/sampul/sampul-N.jpg` = sampul/thumbnail (juga tampil 0,5 detik di awal video 49 ke atas).
  `out/pembuka-*.mp4` = bagian pembuka. Versi lama/uji sudah dihapus (masih ada di riwayat git).
- `scripts/` : alat bantu (narasi, caption, gabung pembuka, render cepat `render_bagi.sh`).
- `.claude/skills/` : panduan untuk Claude (`riyadus-3d` + skill three.js, lisensi MIT).

## Render
- Satu video: `npx remotion render src/index.ts HadistShorts out/hadist-N-kisah.mp4 --props='{"index":N-1}'` lalu `bash scripts/gabung_pembuka.sh N`.
- Lebih cepat (bagi ke beberapa proses): `bash scripts/render_bagi.sh src/index.ts <Komposisi> <keluaran.mp4> '<props>' 4`.
