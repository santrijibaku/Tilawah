// LANGKAH 2: Membuat file video MP4.
// Cara pakai:  npm run render -- 1      (angka = nomor surah)
// Hasilnya ada di folder out/

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const nomor = Number(process.argv[2] ?? 1);
const pad3 = String(nomor).padStart(3, '0');
const dataPath = `public/surah/${pad3}/data.json`;
if (!fs.existsSync(dataPath)) {
  console.error(`Bahan surah ${nomor} belum ada. Jalankan dulu: npm run siapkan -- ${nomor}`);
  process.exit(1);
}
const { namaLatin } = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const namaFile = `out/surah-${pad3}-${namaLatin.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.mp4`;

const hasil = spawnSync(
  'npx',
  ['remotion', 'render', 'Tilawah', namaFile, `--props={"nomorSurah":${nomor}}`, '--codec=h264', '--crf=23', '--audio-bitrate=128k', ...process.argv.slice(3)],
  { stdio: 'inherit' },
);
if (hasil.status === 0) console.log(`\nVideo siap: ${namaFile}`);
process.exit(hasil.status ?? 1);
