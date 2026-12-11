# Tilawah
Tilawah quran

## Video "AsbabNuzul" (Remotion)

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
