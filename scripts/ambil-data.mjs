// Mengambil data satu ayat untuk komposisi "AsbabNuzul".
// Pemakaian: npm run ambil-data -- [surah] [ayat]   (bawaan: 2 144)
//
// - Teks Arab   : api.alquran.cloud (edisi quran-uthmani)
// - Audio       : everyayah.com, qari Mishary Alafasy (128 kbps)
// - Asbab Nuzul : spa5k/tafsir_api (Al-Wahidi). Teks Inggrisnya HANYA
//                 ditampilkan di terminal sebagai bahan ringkasan, tidak
//                 disimpan ke proyek. Ringkasan bahasa Indonesia ditulis
//                 sendiri di src/data/ringkasan.ts.
import { writeFile } from "node:fs/promises";

const surah = Number(process.argv[2] ?? 2);
const ayat = Number(process.argv[3] ?? 144);

const jalurTafsir = `tafsir/en-asbab-al-nuzul-by-al-wahidi/${surah}/${ayat}.json`;
const sumberTafsir = [
  `https://cdn.jsdelivr.net/gh/spa5k/tafsir_api@v1/${jalurTafsir}`,
  // Cadangan: repositori GitHub yang sama (asal data jsDelivr).
  `https://raw.githubusercontent.com/spa5k/tafsir_api/v1/${jalurTafsir}`,
];

async function ambilJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

async function ambilTafsir() {
  for (const url of sumberTafsir) {
    try {
      return await ambilJson(url);
    } catch (e) {
      console.warn(`Gagal: ${e.message}`);
    }
  }
  throw new Error("Data Asbab al-Nuzul tidak bisa diambil.");
}

const tafsir = await ambilTafsir();
const quran = await ambilJson(
  `https://api.alquran.cloud/v1/ayah/${surah}:${ayat}/quran-uthmani`,
);

const kode = `${String(surah).padStart(3, "0")}${String(ayat).padStart(3, "0")}`;
const audioUrl = `https://everyayah.com/data/Alafasy_128kbps/${kode}.mp3`;
const audioRes = await fetch(audioUrl);
if (!audioRes.ok) throw new Error(`Audio gagal: ${audioRes.status}`);
await writeFile(
  `public/audio/${kode}.mp3`,
  Buffer.from(await audioRes.arrayBuffer()),
);

let arab = quran.data.text;
// Edisi uthmani menaruh basmalah di awal ayat 1 (kecuali Al-Fatihah); buang.
if (ayat === 1 && surah !== 1) arab = arab.replace(/^\S+\s+\S+\s+\S+\s+\S+\s+/, "");

const data = {
  surah,
  ayat,
  namaSurah: quran.data.surah.englishName,
  arab,
  audio: `audio/${kode}.mp3`,
  sumber: {
    asbabNuzul: sumberTafsir[0],
    teksArab: "api.alquran.cloud (quran-uthmani)",
    audio: audioUrl,
  },
};
await writeFile("src/data/ayat.json", JSON.stringify(data, null, 2) + "\n");

console.log(`\nTersimpan: src/data/ayat.json dan public/audio/${kode}.mp3`);
console.log("\n--- Bahan ringkasan (JANGAN disalin, ringkas dengan kata sendiri) ---\n");
console.log(tafsir.text);
console.log(
  `\nLangkah berikutnya: tulis ringkasan untuk "${surah}:${ayat}" di src/data/ringkasan.ts`,
);
