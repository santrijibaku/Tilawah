// LANGKAH 1: Menyiapkan bahan video untuk satu surah.
// Cara pakai:
//   npm run siapkan -- 1              → qari Mishary Alafasy (everyayah.com)
//   npm run siapkan -- 112 --sumber=cfs → rekaman Copyright Free Sadaqah (CC0, boleh dimonetisasi)
//
// Skrip ini:
//  1. Mengambil teks Arab + terjemah Indonesia dari api.alquran.cloud
//  2. Mengunduh audio tiap ayat (Alafasy), ATAU mengunduh rekaman satu surah
//     (Copyright Free Sadaqah) lalu memotongnya per ayat secara otomatis
//  3. Menyimpan semuanya di folder public/surah/<nomor>/ (atau <nomor>-cfs/)

import fs from 'node:fs/promises';
import path from 'node:path';
import { cariJeda, cariPotongan, periksaKecepatan, potongFile } from './potong-ayat.mjs';

const nomor = Number(process.argv[2] ?? 1);
if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
  console.error('Nomor surah harus 1 sampai 114. Contoh: npm run siapkan -- 1');
  process.exit(1);
}

const sumber = process.argv.find((a) => a.startsWith('--sumber='))?.split('=')[1] ?? 'alafasy';
if (!['alafasy', 'cfs'].includes(sumber)) {
  console.error('Sumber audio yang tersedia: alafasy, cfs');
  process.exit(1);
}
const QARI = 'Alafasy_128kbps';
const TAAWUDZ = 'أَعُوذُ بِٱللَّهِ مِنَ ٱلشَّيْطَٰنِ ٱلرَّجِيمِ';
const BASMALAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ';
const pad3 = (n) => String(n).padStart(3, '0');
const urlAudio = (surah, ayat) =>
  `https://everyayah.com/data/${QARI}/${pad3(surah)}${pad3(ayat)}.mp3`;

const unduh = async (u) => {
  for (let coba = 1; coba <= 4; coba++) {
    const r = await fetch(u).catch(() => null);
    if (r?.ok) return Buffer.from(await r.arrayBuffer());
    await new Promise((ok) => setTimeout(ok, 1000 * coba));
  }
  throw new Error(`Gagal mengunduh ${u}`);
};

const folder = path.join('public', 'surah', pad3(nomor) + (sumber === 'alafasy' ? '' : `-${sumber}`));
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
// di awal video dengan audio basmalah tersendiri.
// (Dibandingkan setelah dinormalkan, karena urutan tanda harakat seperti
// syaddah + fathah bisa berbeda walau tampilannya sama.)
const awalBasmalah = (t) => t.normalize('NFC').startsWith(BASMALAH.normalize('NFC'));
const bagianBasmalah = {
  nomorAyat: 0,
  arab: BASMALAH,
  terjemah: 'Dengan menyebut nama Allah Yang Maha Pemurah lagi Maha Penyayang.',
  audio: 'basmalah.mp3',
  urlAudio: urlAudio(1, 1),
};
const adaBasmalahTerpisah = nomor !== 1 && nomor !== 9 && awalBasmalah(daftar[0].arab);
if (adaBasmalahTerpisah) daftar[0].arab = daftar[0].arab.slice(BASMALAH.length).trim();

let qari, sumberAudio;
let data_cek = true;
if (sumber === 'alafasy') {
  qari = 'Mishary Rashid Alafasy';
  sumberAudio = 'everyayah.com';
  if (adaBasmalahTerpisah) daftar.unshift(bagianBasmalah);
  for (const [i, item] of daftar.entries()) {
    const tujuan = path.join(folder, item.audio);
    const sudahAda = await fs.stat(tujuan).then((s) => s.size > 0, () => false);
    if (!sudahAda) {
      process.stdout.write(`Mengunduh audio ${i + 1}/${daftar.length}\r`);
      await fs.writeFile(tujuan, await unduh(item.urlAudio));
    }
  }
} else {
  // ===== Copyright Free Sadaqah: satu file per surah → dipotong per ayat =====
  qari = 'Copyright Free Sadaqah';
  sumberAudio = 'copyright-free-sadaqah.github.io · lisensi CC0';
  const halaman = await (await fetch('https://copyright-free-sadaqah.github.io/')).text();
  const url = [...halaman.matchAll(/https:\/\/copyright-free-sadaqah\.github\.io\/Surah\/[^"' ]+\.mp3/g)]
    .map((m) => m[0])
    .find((u) => decodeURIComponent(u).includes(`/Surah/${nomor}. `));
  if (!url) {
    console.error(`Surah ${nomor} tidak tersedia di Copyright Free Sadaqah.`);
    process.exit(1);
  }
  const fileSurah = path.join(folder, 'surah-asli.mp3');
  console.log('Mengunduh rekaman surah...');
  await fs.writeFile(fileSurah, await unduh(url));

  // Coba beberapa kemungkinan isi rekaman (dengan/tanpa ta'awudz & basmalah),
  // lalu pilih yang paling cocok dengan letak jeda-jeda di rekaman.
  const bagianTaawudz = {
    nomorAyat: 0,
    arab: TAAWUDZ,
    terjemah: 'Aku berlindung kepada Allah dari godaan setan yang terkutuk.',
    audio: 'taawudz.mp3',
  };
  // [awalan, nilai tambahan]: susunan yang lebih jarang dipakai diberi nilai tambahan
  const kemungkinan = adaBasmalahTerpisah
    ? [[[bagianBasmalah], 0], [[], 1], [[bagianTaawudz, bagianBasmalah], 1], [[bagianTaawudz], 1.5]]
    : [[[], 0], [[bagianTaawudz], 1.5]];
  let terbaik = null;
  const info = cariJeda(fileSurah);
  for (const [awalan, tambahan] of kemungkinan) {
    const susunan = [...awalan, ...daftar];
    const h = cariPotongan(info, susunan.map((x) => x.arab));
    if (h) h.biaya += tambahan;
    if (h && (!terbaik || h.biaya < terbaik.biaya)) terbaik = { ...h, susunan, total: info.total };
  }
  if (!terbaik) {
    console.error('Gagal menemukan jeda antar-ayat yang cukup. Rekaman mungkin tidak berjeda jelas.');
    process.exit(1);
  }
  daftar.splice(0, daftar.length, ...terbaik.susunan.map((x) => ({ ...x })));
  const batas = [0, ...terbaik.potong, terbaik.total];
  const aneh = periksaKecepatan(daftar.map((x) => x.arab), batas);
  console.log('\nHasil pemotongan (periksa apakah masuk akal):');
  for (const [i, item] of daftar.entries()) {
    item.audio = item.nomorAyat === 0 ? item.audio : `${pad3(nomor)}${pad3(item.nomorAyat)}.mp3`;
    potongFile(fileSurah, batas[i], batas[i + 1], path.join(folder, item.audio));
    const label = item.nomorAyat === 0 ? (item.arab === TAAWUDZ ? "Ta'awudz" : 'Basmalah') : `Ayat ${item.nomorAyat}`;
    console.log(
      `  ${label.padEnd(10)} ${batas[i].toFixed(1).padStart(6)}s → ${batas[i + 1].toFixed(1).padStart(6)}s` +
        (aneh[i] ? '   ⚠️ panjangnya tidak wajar, mohon dicek' : ''),
    );
  }
  const yakin = !aneh.some(Boolean);
  console.log(yakin ? 'Pemeriksaan otomatis: semua potongan wajar ✅' : 'Pemeriksaan otomatis: ada potongan yang perlu dicek ⚠️');
  data_cek = yakin;
  await fs.rm(fileSurah);
}
for (const item of daftar) delete item.urlAudio;

const data = {
  nomor,
  qari,
  sumberAudio,
  potonganOtomatisWajar: data_cek,
  namaArab: bersihkan(arab.name),
  namaLatin: arab.englishName,
  jenis: arab.revelationType === 'Meccan' ? 'Makkiyah' : 'Madaniyah',
  jumlahAyat: arab.numberOfAyahs,
  ayat: daftar,
};
await fs.writeFile(path.join(folder, 'data.json'), JSON.stringify(data, null, 2));
console.log(`\nSelesai! ${daftar.length} bagian tersimpan di ${folder}`);
