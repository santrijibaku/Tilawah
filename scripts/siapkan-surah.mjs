// LANGKAH 1: Menyiapkan bahan video untuk satu surah.
// Cara pakai:  npm run siapkan -- 1      (angka = nomor surah, 1 sampai 114)
//
// Skrip ini:
//  1. Mengambil teks Arab + terjemah Indonesia dari api.alquran.cloud
//  2. Mengunduh audio tiap ayat (qari Mishary Alafasy) dari everyayah.com
//  3. Menyimpan semuanya di folder public/surah/<nomor>/

import fs from 'node:fs/promises';
import path from 'node:path';

const nomor = Number(process.argv[2] ?? 1);
if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
  console.error('Nomor surah harus 1 sampai 114. Contoh: npm run siapkan -- 1');
  process.exit(1);
}

const QARI = 'Alafasy_128kbps';
const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const pad3 = (n) => String(n).padStart(3, '0');
const urlAudio = (surah, ayat) =>
  `https://everyayah.com/data/${QARI}/${pad3(surah)}${pad3(ayat)}.mp3`;

const folder = path.join('public', 'surah', pad3(nomor));
await fs.mkdir(folder, { recursive: true });

console.log(`Mengambil teks surah ${nomor}...`);
const res = await fetch(
  `https://api.alquran.cloud/v1/surah/${nomor}/editions/quran-uthmani,id.indonesian`,
);
if (!res.ok) throw new Error(`Gagal mengambil teks: HTTP ${res.status}`);
const [arab, indo] = (await res.json()).data;

const bersihkan = (t) => t.replace(/﻿/g, '').trim();

const daftar = arab.ayahs.map((a, i) => ({
  nomorAyat: a.numberInSurah,
  arab: bersihkan(a.text),
  terjemah: bersihkan(indo.ayahs[i].text),
  audio: `${pad3(nomor)}${pad3(a.numberInSurah)}.mp3`,
  urlAudio: urlAudio(nomor, a.numberInSurah),
}));

// Di semua surah selain Al-Fatihah (1) dan At-Taubah (9), teks ayat 1 diawali
// basmalah, tapi audionya tidak. Jadi basmalah dijadikan bagian tersendiri
// di awal video dengan audio basmalah milik Al-Fatihah ayat 1.
// (Dibandingkan setelah dinormalkan, karena urutan tanda harakat seperti
// syaddah + fathah bisa berbeda walau tampilannya sama.)
const awalBasmalah = (t) => t.normalize('NFC').startsWith(BASMALAH.normalize('NFC'));
if (nomor !== 1 && nomor !== 9 && awalBasmalah(daftar[0].arab)) {
  daftar[0].arab = daftar[0].arab.slice(BASMALAH.length).trim();
  daftar.unshift({
    nomorAyat: 0,
    arab: BASMALAH,
    terjemah: 'Dengan menyebut nama Allah Yang Maha Pemurah lagi Maha Penyayang.',
    audio: 'basmalah.mp3',
    urlAudio: urlAudio(1, 1),
  });
}

for (const [i, item] of daftar.entries()) {
  const tujuan = path.join(folder, item.audio);
  const sudahAda = await fs.stat(tujuan).then((s) => s.size > 0, () => false);
  if (!sudahAda) {
    process.stdout.write(`Mengunduh audio ${i + 1}/${daftar.length}\r`);
    let r;
    for (let coba = 1; coba <= 4; coba++) {
      r = await fetch(item.urlAudio).catch(() => null);
      if (r?.ok) break;
      await new Promise((ok) => setTimeout(ok, 1000 * coba));
    }
    if (!r?.ok) throw new Error(`Gagal mengunduh ${item.urlAudio}`);
    await fs.writeFile(tujuan, Buffer.from(await r.arrayBuffer()));
  }
  delete item.urlAudio;
}

const data = {
  nomor,
  namaArab: bersihkan(arab.name),
  namaLatin: arab.englishName,
  jenis: arab.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyah',
  jumlahAyat: arab.numberOfAyahs,
  ayat: daftar,
};
await fs.writeFile(path.join(folder, 'data.json'), JSON.stringify(data, null, 2));
console.log(`\nSelesai! ${daftar.length} bagian tersimpan di ${folder}`);
