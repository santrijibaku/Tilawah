// Mencari dan mengunduh video latar GRATIS dari Pexels (pexels.com) untuk satu surah.
//
// Cara pakai:
//   npm run cari-latar -- 18             → cari sesuai tema di tema-latar.json
//   npm run cari-latar -- 18 2           → ambil pilihan ke-2 (kalau pilihan pertama kurang cocok)
//   npm run cari-latar -- 18 "waterfall" → cari dengan kata kunci sendiri
//
// Butuh kunci API Pexels (gratis, daftar di pexels.com/api).
// Di komputer sendiri: simpan kuncinya di variabel PEXELS_API_KEY.
//
// Lisensi Pexels: video boleh dipakai & diubah gratis, tanpa wajib menyebut pembuat.
// Sumber tiap video tetap dicatat di latar-sumber.json untuk berjaga-jaga.

import fs from 'node:fs/promises';
import path from 'node:path';

const nomor = Number(process.argv[2]);
if (!Number.isInteger(nomor) || nomor < 1 || nomor > 114) {
  console.error('Contoh: npm run cari-latar -- 18');
  process.exit(1);
}
const arg3 = process.argv[3];
const pilihanKe = arg3 && /^\d+$/.test(arg3) ? Number(arg3) : 1;
const kataKunciSendiri = arg3 && !/^\d+$/.test(arg3) ? arg3 : null;

const tema = JSON.parse(await fs.readFile('tema-latar.json', 'utf8'));
const kataKunci = kataKunciSendiri ?? tema[String(nomor)];
if (!kataKunci) {
  console.error(
    `Surah ${nomor} belum punya tema di tema-latar.json.\n` +
      `Tambahkan di sana, atau tulis kata kunci sendiri: npm run cari-latar -- ${nomor} "forest"`,
  );
  process.exit(1);
}

// Kata-kata di judul video yang menandakan ada orang → dilewati.
const ADA_ORANG =
  /\b(man|men|woman|women|people|person|girl|boy|child|kid|couple|family|hand|hands|face|portrait|selfie|tourist|hiker|lady|guy|dancer|model|crowd)\b/i;

const kunci = process.env.PEXELS_API_KEY ?? 'kunci-dipasang-otomatis';
const url = new URL('https://api.pexels.com/videos/search');
url.search = new URLSearchParams({
  query: kataKunci,
  orientation: 'landscape',
  size: 'medium', // minimal Full HD
  per_page: '40',
}).toString();

console.log(`Mencari video "${kataKunci}" di Pexels...`);
const res = await fetch(url, { headers: { Authorization: kunci } });
if (res.status === 401 || res.status === 403) {
  console.error('Kunci API Pexels belum terpasang atau salah.');
  process.exit(1);
}
if (!res.ok) throw new Error(`Pencarian gagal: HTTP ${res.status}`);
const { videos } = await res.json();

const judulDariUrl = (u) =>
  (u.match(/\/video\/([^/]+?)-?\d*\/?$/)?.[1] ?? '').replace(/-/g, ' ');

const cocok = videos
  .filter((v) => v.width >= v.height * 1.5) // mendatar
  .filter((v) => v.duration >= 8) // tidak terlalu pendek
  .filter((v) => !ADA_ORANG.test(judulDariUrl(v.url)))
  .map((v) => {
    // Pilih file mp4 yang lebarnya paling dekat dengan 1920 (Full HD)
    const file = v.video_files
      .filter((f) => f.file_type === 'video/mp4' && f.width >= 1280)
      .sort((a, b) => Math.abs(a.width - 1920) - Math.abs(b.width - 1920))[0];
    return file ? { v, file } : null;
  })
  .filter(Boolean);

if (cocok.length === 0) {
  console.error('Tidak ada video yang cocok. Coba kata kunci lain.');
  process.exit(1);
}
if (pilihanKe > cocok.length) {
  console.error(`Hanya ada ${cocok.length} pilihan untuk "${kataKunci}".`);
  process.exit(1);
}

const { v, file } = cocok[pilihanKe - 1];
console.log(`Pilihan ${pilihanKe} dari ${cocok.length}: "${judulDariUrl(v.url)}" oleh ${v.user.name}`);
console.log(`Ukuran ${file.width}x${file.height}, ${v.duration} detik. Mengunduh...`);

const folder = path.join('public', 'surah', String(nomor).padStart(3, '0'));
await fs.mkdir(folder, { recursive: true });
const unduh = await fetch(file.link);
if (!unduh.ok) throw new Error(`Gagal mengunduh video: HTTP ${unduh.status}`);
await fs.writeFile(path.join(folder, 'latar.mp4'), Buffer.from(await unduh.arrayBuffer()));

await fs.writeFile(
  path.join(folder, 'latar-sumber.json'),
  JSON.stringify(
    {
      sumber: 'Pexels',
      lisensi: 'https://www.pexels.com/license/',
      halamanVideo: v.url,
      pembuat: v.user.name,
      profilPembuat: v.user.url,
      kataKunci,
      diunduh: new Date().toISOString().slice(0, 10),
    },
    null,
    2,
  ),
);
console.log(`Selesai! Tersimpan di ${folder}/latar.mp4`);
console.log(`Lihat videonya di: ${v.url}`);
console.log(`Buat videonya: npm run render -- ${nomor}`);
