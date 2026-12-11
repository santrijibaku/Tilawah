# Tilawah
Tilawah quran

## Video "AsbabNuzulKisah" — gaya kisah bergambar, 3 part

Gayanya sama dengan video hadist Riyadus Shalihin: ilustrasi, narator (ElevenLabs, suara "Maulana"),
teks muncul kata per kata, kartu ayat yang menyala mengikuti bacaan Alafasy, ceklis pelajaran,
dan kartu penutup + follow. Karena bacaan ayat 2:144 saja sudah 40 detik, kisahnya dibagi 3 part
(masing-masing maksimal 55 detik):

| Part | Isi | Durasi |
|---|---|---|
| 1 | Kisah: kiblat ke Baitul Maqdis, harapan Nabi ﷺ, percakapan dengan Jibril | 55 dtk |
| 2 | Ayat dibacakan Alafasy + arti per potongan | 54 dtk |
| 3 | Tiga pelajaran + sumber + ajakan follow | 45 dtk |

```bash
python3 scripts/susun_asbab.py   # susun timeline dari naskah + waktu suara
node scripts/render-asbab.mjs    # hasil: out/asbab-2-144-part-1.mp4, -2, -3
```

File penting:
- `src/data/asbab-naskah.json` — naskah (kalimat, adegan, arti ayat, pelajaran). **Perlu diperiksa.**
- `public/narasi/asbab-2-144/` — suara narator, waktu tiap kalimat, waktu tiap kata bacaan Alafasy.
- `src/AsbabKisah.tsx` — tampilan video (ilustrasi dari `src/ilustrasi.tsx`).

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
