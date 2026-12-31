# CLAUDE.md — Tilawah (video Shorts @santri_langit.id)

Repo ini membuat video vertikal (YouTube Shorts / Reels / TikTok, 1080x1920, 30 fps) dengan
Remotion 4, untuk akun **@santri_langit.id**. Seri utama di branch `safinah`: matan kitab
**Safinatun Najah**. Seri hadis (Riyadus Shalihin) memakai `HadistShorts`.

Balas pemilik repo dalam **bahasa Indonesia**, singkat dan jelas.

## Aturan konten (wajib)

- **Hanya teks matan.** Jangan menambah penjelasan, syarah, contoh, kisah, atau hukum di luar matan.
- **Teks Arab jangan diambil dari PDF** (hurufnya rusak). Tulis ulang berharakat, lalu cocokkan kata per kata.
- Terjemah: **Abu Razin Al Batawi (Maktabah Ar Razin)**. Keterangan dalam kurung yang menerjemahkan
  istilah matan boleh dipertahankan; catatan/tambahan penerjemah ("-pent.") dibuang.
- Bagian yang janggal: tandai `perlu_diperiksa: true` dan tulis alasannya di `catatan_naskah`.
  **Jangan memperbaiki diam-diam.** Semua terjemah tetap harus diperiksa ustadz.
- Kredit di caption: "Sumber: Safinatun Najah, Syekh Salim bin Sumair al-Hadhrami. Terjemah: Abu Razin Al Batawi (Maktabah Ar Razin)".

## Kredit ElevenLabs (wajib)

Suara memakai kredit akun pemilik. **Buat suara untuk SATU video uji dulu**, tunggu persetujuan,
baru buat banyak. Tanyakan dulu sebelum generate bila kredit mungkin dipakai untuk seri lain.
Jangan pernah mengulang panggilan generate untuk "mencoba lagi" (kena biaya lagi).

- Narasi Indonesia: **Maulana** `yrmrmhgh9V5mddyvgc1B`
- Bacaan Arab: **Abu Hassan** `SHXfKgpWwouxyIJc3chp`
- Model: `eleven_v4`

## Batas durasi

- Video biasa: **≤ 70 detik** (`MAKS` di `scripts/tambah_safinah.py`). Pembahasan panjang dipecah
  menjadi bagian: id `NN-B` (mis. `28-3`), `jumlah_bagian` di naskah.
- Pengantar (`pengantar-1`, `pengantar-2`): pemilik memilih ±1 menit 15 detik (batas teknis 180 dtk).

## Alur membuat video Safinah

1. Naskah: `naskah/safinah-<id>.json` (arab: fasal/pembuka/poin, terjemah: pembuka/poin, catatan_naskah).
   Sumber terjemah: `scripts/ekstrak_safinah.py` (PDF archive.org) → `src/safinah.json` → `pembahasan`.
2. Prompt suara: `python3 scripts/prompt_safinah.py naskah/safinah-<id>.json`
   → `prompt_narasi` (kalimat dipisah `[long pause]`: judul, pembuka, poin…, simpan, bagikan) & `prompt_arab`.
3. Generate suara (ElevenLabs, lihat aturan kredit) → `public/narasi/safinah-<id>/narasi.mp3` & `arab.mp3`.
4. Timestamp: `python3 scripts/waktu_elevenlabs.py <id> kata-narasi.json kata-arab.json` → `waktu.json`.
5. Susun: `python3 scripts/tambah_safinah.py naskah/safinah-<id>.json`
   → `narasi-lengkap.mp3` + entri `video` di `src/safinah.json`. Potongan antar kalimat memakai
   deteksi sunyi (`potong_jeda`, `AMBANG_DB`) agar awal kata (mis. "Simpan") tidak terpotong.
6. Render: `node scripts/render-safinah.mjs <id> [<id> ...]`
   → `out/safinah-<id>.mp4` + `caption/safinah/safinah-<id>-sampul.jpg` (frame 75).
   Urutan render mengikuti urutan id yang diberikan (dahulukan yang tayang paling dekat).
7. Caption: `python3 scripts/buat_caption_safinah.py` → `caption/safinah/safinah-<id>.txt` + `SEMUA-CAPTION.md`.
8. Commit & push ke branch `safinah` (mp4 + sampul + caption + json).

## Render

- Di container cloud, Chrome Remotion tidak bisa diunduh: pakai
  `BROWSER=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell`
  (skrip render) atau `--browser-executable=$BROWSER` (CLI).
- `remotion.config.ts`: JPEG 95, CRF 17, warna BT.709, `concurrency` 4 (±1,3 mnt per video).
  Concurrency dulu 1 karena teks kadang berkedip; uji 1300 frame identik dengan 4 tab.
  Bila kedipan muncul lagi, kembalikan ke 1.
- Render banyak video: jalankan di latar belakang (`nohup`), commit berkala yang sudah selesai
  (cek mp4 dengan `ffprobe`), jangan biarkan file setengah jadi ikut ter-commit.
- Cek cepat tampilan: `npx remotion still SafinahShorts x.png --frame=N --props='{"id":"12-1"}' --scale=0.4`.
- Skill resmi Remotion ada di `.claude/skills/` (mulai dari `remotion-best-practices`;
  teks Arab: `remotion-markup/arabic-text.md`).

## Tampilan (jangan diubah tanpa diminta)

- Komponen: `src/SafinahShorts.tsx` (adegan: judul → matan Arab → daftar terjemah → penutup).
  Font lokal di `public/fonts` (Amiri untuk Arab, Lora/Inter untuk Latin) lewat `src/fonts.ts`.
- Penutup: "Simpan video ini, dan bagikan ke orang yang kamu sayang" + kartu profil
  (logo `public/brand/logo-santri-langit-2.jpg`, @santri_langit.id, tombol follow).
  **Tanpa** baris "Tersedia di Instagram · Threads · TikTok".
- Pakai ulang komponen yang ada; jangan menulis ulang dari nol.
- **Sampul** (`Sampul` di `SafinahShorts.tsx`): gambar diam 0,5 detik pertama (`SAMPUL` = 15 frame), isi video bergeser 0,5 dtk.
  Isi: سفينة النجاة, label nomor/bagian, kartu (bab, judul, judul Arab, kalimat pembuka caption, "Poin x–y").
  Kalimat pembuka diambil dari `TOPIK` di `buat_caption_safinah.py` → `src/safinah-sampul.json`.
  Render menyimpannya (frame 5) ke `caption/safinah/safinah-<id>-sampul.jpg`, dipakai sebagai sampul semua postingan.

## Caption media sosial

Satu file per video berisi bagian IG, FB, TikTok, Threads, YouTube Shorts:
- Instagram & TikTok: **maksimal 5 tagar** (`MAKS_TAGAR`).
- Threads: **≤ 500 karakter, 1 tagar**.
- YouTube Shorts: judul ≤ 100 karakter + tag.
- Semua poin matan dan kredit terjemah harus ada.

## Penjadwalan

Jadwal tayang (file saja): `python3 scripts/buat_jadwal_safinah.py [id_awal] [tanggal_awal]`
→ `jadwal/JADWAL-SAFINAH.md` + `jadwal/safinah.json` (1 video/hari, urut kitab, caption per platform).
Buat ulang setiap kali video/caption berubah.

Penayangan (Buffer, dll.) diurus di **sesi lain**. Di sini Buffer hanya boleh dibaca
(mis. untuk tahu video mana yang tayang besok); jangan membuat/mengubah/menghapus jadwal kecuali diminta.

## Menggabung bagian yang terlalu pendek

`python3 scripts/gabung_safinah.py <nomor>` (rencana di `RENCANA`) menyusun bagian baru dari potongan
suara bagian lama, tanpa kredit ElevenLabs. Hanya untuk bagian yang kalimat pembukanya (terjemah & Arab) sama.
Lalu jalankan `tambah_safinah.py` untuk SEMUA bagian pembahasan itu, render semuanya (label "BAGIAN x/y"
berubah), dan buat ulang caption. 31 Des 2026: no. 19 (3→2), 21 (3→2), 25 (4→3), 34 (5→4), 47 (3→2).
Jangan menggabung bagian yang sudah dijadwalkan di Buffer tanpa memberi tahu pemilik.

## Status (31 Des 2026)

- 117 video selesai: pengantar 2, Bab I Pendahuluan (3), Bab II Thaharah (37), Bab III Shalat (75)
  = pembahasan 1–49 dari 65. Durasi 26–60 dtk (rata-rata 46 dtk).
- **Belum dibuat:** pembahasan 50–65 — Bab IV Jenazah (50–56), Bab V Zakat (57), Bab VI Puasa (58–65).
- Teks semua video sudah dinyatakan OK oleh pemilik (31 Des 2026): tanda `perlu_diperiksa`
  dihapus dan naskahnya diberi `"sudah_diperiksa": true` (agar `tambah_safinah.py` tidak menandai ulang).
  Naskah baru (pembahasan 50–65) tetap ditandai sampai diperiksa.
