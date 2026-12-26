# Tilawah
Tilawah quran

## Video "AsbabNuzulKisah" — gaya kisah bergambar, dibagi beberapa part

Gayanya sama dengan video hadist Riyadus Shalihin: ilustrasi bergerak sesuai cerita, narator
(ElevenLabs, suara "Maulana"), teks muncul kata per kata, kartu ayat yang menyala mengikuti bacaan
Alafasy, ceklis pelajaran, dan kartu penutup + follow. Tiap part maksimal 55 detik.

| Kisah | Part 1 | Part 2 | Part 3 |
|---|---|---|---|
| QS 2:144 | Kiblat ke Baitul Maqdis, harapan Nabi ﷺ, Jibril (55 dtk) | Bacaan ayat + arti (54 dtk) | Tiga pelajaran + pancingan ayat 143 (46 dtk) |
| QS 2:143 | Sahabat yang wafat sebelum kiblat pindah (45 dtk) | Ayat bagian 1: kiblat = ujian (52 dtk) | Ayat bagian 2: iman tidak sia-sia + pelajaran (55 dtk) |

Bacaan ayat 2:143 (55 detik) dibagi ke part 2 dan 3 lewat `bacaan_kata` di naskah.

```bash
python3 scripts/susun_asbab.py 2-143        # susun timeline dari naskah + waktu suara
node scripts/render-asbab.mjs 2-143         # hasil: out/asbab-2-143-part-1.mp4, -2, -3
```

Menambah kisah baru:
1. Tulis naskah `src/data/naskah/<surah>-<ayat>.json` (contoh: `2-143.json`). **Perlu diperiksa ustadz.**
2. Taruh audio ayat di `public/audio/`, suara narator + `waktu.json` + `waktu-kata-alafasy.json`
   di `public/narasi/asbab-<surah>-<ayat>/`.
3. Jalankan dua perintah di atas.

Ilustrasi khusus kisah kiblat ada di `src/ilustrasi-kiblat.tsx` (Ka'bah + thawaf, hijrah, Baitul Maqdis,
penghitung 16 bulan, Jibril sebagai cahaya, wahyu turun, kompas kiblat, makam, berdoa).
Rasulullah ﷺ dan Malaikat Jibril tidak digambarkan sebagai sosok, hanya cahaya.

## Video "AsbabNuzul" — versi sederhana (Remotion)

Video pendek vertikal 1080x1920, 30 fps, maksimal 55 detik:
judul → ayat Arab + murattal Alafasy → ringkasan kisah (bertahap) → pelajaran → sumber.

```bash
npm install
npm run ambil-data -- 2 144   # ambil teks Arab, audio, dan bahan Asbab al-Nuzul
# tulis ringkasan bahasa Indonesia di src/data/ringkasan.ts
npm run studio                # pratinjau
npm run render                # hasil: out/asbab-nuzul-2-144.mp4
```

> ⚠️ Ringkasan & pelajaran di `src/data/ringkasan.ts` **perlu diperiksa** oleh ustadz/ahli sebelum dipublikasikan.

Sumber data: Al-Wahidi, *Asbab al-Nuzul* (spa5k/tafsir_api), teks Arab dari api.alquran.cloud, audio dari everyayah.com.

## Aturan wajib
- `ATURAN-TOKOH.md` (adab penggambaran tokoh)
- `LOGIKA-ADEGAN.md` (adegan harus logis & nyata seperti kejadian sebenarnya)
