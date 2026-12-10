// LANGKAH 2: Membuat video MP4 + gambar sampul + deskripsi YouTube.
// Cara pakai:  npm run render -- 18      (angka = nomor surah)
// Hasilnya ada di folder out/:
//   surah-018-al-kahfi.mp4            → videonya
//   surah-018-al-kahfi-sampul.jpg     → gambar sampul (thumbnail) YouTube
//   surah-018-al-kahfi-youtube.txt    → judul + deskripsi + bab + tag + pengaturan upload, tinggal salin

import { bundle } from '@remotion/bundler';
import { renderMedia, renderStill, selectComposition } from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';

const nomor = Number(process.argv[2] ?? 1);
const pad3 = String(nomor).padStart(3, '0');
const sumber = process.argv.find((a) => a.startsWith('--sumber='))?.split('=')[1] ?? 'alafasy';
const akhiran = sumber === 'alafasy' ? '' : `-${sumber}`;
if (!fs.existsSync(`public/surah/${pad3}${akhiran}/data.json`)) {
  console.error(
    `Bahan surah ${nomor} belum ada. Jalankan dulu: npm run siapkan -- ${nomor}${akhiran ? ` --sumber=${sumber}` : ''}`,
  );
  process.exit(1);
}

// Pilihan tambahan (opsional): --browser-executable=..., --concurrency=4, --tanpa-video, --hanya-teks
const opsi = Object.fromEntries(
  process.argv.slice(3).map((a) => {
    const [k, v] = a.replace(/^--/, '').split('=');
    return [k, v ?? true];
  }),
);
const browserExecutable = opsi['browser-executable'] ?? null;
const concurrency = opsi.concurrency ? Number(opsi.concurrency) : null;

const info = JSON.parse(fs.readFileSync('src/info-surah.json', 'utf8'))[String(nomor)];
const pengaturan = JSON.parse(fs.readFileSync('pengaturan.json', 'utf8'));
const slug = info.nama.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dasar = `out/surah-${pad3}-${slug}${akhiran}`;
fs.mkdirSync('out', { recursive: true });

console.log('Menyiapkan...');
const serveUrl = await bundle({ entryPoint: path.resolve('src/index.ts') });
const inputProps = { nomorSurah: nomor, sumber };
const komposisi = await selectComposition({ serveUrl, id: 'Tilawah', inputProps, browserExecutable });
const { data } = komposisi.props;
const fps = komposisi.fps;

// ---------- (D) Deskripsi YouTube + daftar bab ----------
const DETIK_PEMBUKA = 8;
const DETIK_PENUTUP = 10;
const jam = (detik) => {
  const s = Math.floor(detik);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const d = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${d}` : `${m}:${d}`;
};

// Waktu mulai tiap ayat
let t = DETIK_PEMBUKA;
const waktu = data.ayat.map((a) => {
  const mulai = t;
  t += a.durasiFrame / fps;
  return { nomor: a.nomorAyat, mulai };
});
const total = t + DETIK_PENUTUP;

// Bab YouTube: minimal 10 detik per bab. Untuk surah panjang, beberapa ayat digabung.
// Jika ada "bagian" (kisah) di info-surah.json, batas bab mengikuti bagian itu.
const MIN_BAB = Math.max(10, (total - DETIK_PEMBUKA - DETIK_PENUTUP) / 15);
const bagian = info.bagian ?? [];
const bagianDari = (n) => bagian.find((b) => n >= b.dari && n <= b.sampai);
const ayatSaja = waktu.filter((w) => w.nomor > 0);
const bab = [];
let grup = [];
const tutupGrup = () => {
  if (!grup.length) return;
  const b = bagianDari(grup[0].nomor);
  const rentang =
    grup.length === 1 ? `Ayat ${grup[0].nomor}` : `Ayat ${grup[0].nomor}–${grup.at(-1).nomor}`;
  bab.push({
    mulai: grup[0].mulai,
    dari: grup[0].nomor,
    sampai: grup.at(-1).nomor,
    kisah: b?.judul,
    judul: b ? `${rentang}: ${b.judul}` : rentang,
  });
  grup = [];
};
for (const [i, w] of ayatSaja.entries()) {
  const berikut = ayatSaja[i + 1];
  if (grup.length && bagianDari(w.nomor) !== bagianDari(grup[0].nomor)) tutupGrup();
  grup.push(w);
  const selesai = berikut ? berikut.mulai : total - DETIK_PENUTUP;
  const panjang = selesai - grup[0].mulai;
  const batasBagian = berikut && bagianDari(berikut.nomor) !== bagianDari(w.nomor);
  if ((panjang >= MIN_BAB && !bagianDari(w.nomor)) || batasBagian) tutupGrup();
}
tutupGrup();
// Bab pertama dimulai dari 0:00 (pembuka + basmalah ikut di dalamnya)
bab[0].mulai = 0;
bab[0].judul = `Pembuka · ${bab[0].judul}`;
// Gabungkan bab yang terlalu pendek (<10 detik) ke bab sebelumnya
for (let i = bab.length - 1; i > 0; i--) {
  const akhir = i + 1 < bab.length ? bab[i + 1].mulai : total - DETIK_PENUTUP;
  if (akhir - bab[i].mulai < 10) {
    const p = bab[i - 1];
    p.sampai = bab[i].sampai;
    p.judul =
      (i - 1 === 0 ? 'Pembuka · ' : '') +
      `Ayat ${p.dari}–${p.sampai}` +
      (p.kisah ? `: ${p.kisah}` : '');
    bab.splice(i, 1);
  }
}
bab.push({ mulai: total - DETIK_PENUTUP, judul: 'Penutup' });
if (DETIK_PENUTUP < 10) bab.pop();

const qari = data.qari ?? pengaturan.qari;
const judulVideo = `Surah ${info.nama}${info.arti !== info.nama ? ` (${info.arti})` : ""} – ${qari} | Teks Arab & Terjemah Indonesia`;
const deskripsi = [
  `Tilawah Surah ${info.nama} (${data.namaArab}) – surah ke-${data.nomor}, ${data.jumlahAyat} ayat, ${data.jenis}.`,
  info.ringkasan ? `\n${info.ringkasan}` : '',
  `\nDilengkapi teks Arab dan terjemah bahasa Indonesia di setiap ayat.`,
  `\n📖 Daftar isi:`,
  ...bab.map((b) => `${jam(b.mulai)} ${b.judul}`),
  `\n🎙️ Tilawah: ${qari} (audio: ${data.sumberAudio ?? 'everyayah.com'})`,
  `📜 Teks Arab: alquran.cloud`,
  `🇮🇩 Terjemah: Kementerian Agama RI (melalui alquran.cloud)`,
  pengaturan.namaChannel ? `\nBerlangganan ${pengaturan.namaChannel} untuk tilawah surah lainnya.` : '',
  `\n#Surah${info.nama.replace(/[^A-Za-z]/g, '')} #Tilawah #AlQuran #MurottalQuran #TerjemahIndonesia${nomor >= 78 ? " #JuzAmma" : ""}`,
]
  .filter(Boolean)
  .join('\n');
// ---------- Tag YouTube (maks. 500 karakter) ----------
const juz30 = nomor >= 78;
const namaKecil = info.nama.toLowerCase().replace(/[-']/g, ' ').replace(/\s+/g, ' ').trim();
const namaRapat = namaKecil.replace(/ /g, '');
const arabPolos = (data.namaArab ?? '')
  .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
  .replace(/\u0671/g, '\u0627');
const calonTag = [
  `surah ${namaKecil}`,
  `surat ${namaKecil}`,
  namaKecil,
  namaRapat,
  arabPolos,
  `murottal ${namaKecil}`,
  `surah ${namaKecil} terjemahan`,
  `surah ${namaKecil} ${qari.toLowerCase()}`,
  `bacaan surah ${namaKecil}`,
  `surah ${namaKecil} full`,
  `surah ${info.arti.toLowerCase()}`,
  juz30 ? 'juz amma' : '',
  juz30 ? 'juz 30' : '',
  juz30 ? 'surah pendek' : '',
  `surah ${namaKecil} merdu`,
  'murottal quran',
  'tilawah quran',
  'al quran terjemahan indonesia',
  'quran recitation',
  qari.toLowerCase(),
  'ngaji',
  'mengaji',
  'quran merdu',
];
const tag = [];
for (const t of calonTag) {
  if (!t || tag.includes(t)) continue;
  if ([...tag, t].join(', ').length > 480) break;
  tag.push(t);
}

const pengaturanUpload = [
  'Isi bagian ini saat mengunggah video di YouTube Studio:',
  '• Gambar thumbnail  → unggah file ...-sampul.jpg',
  `• Playlist          → ${juz30 ? '"Juz 30 (Juz Amma)"' : '"Surah Pilihan"'} (buat sekali, lalu pakai terus)`,
  '• Audiens           → "Tidak, video ini tidak dibuat untuk anak-anak"',
  '                      (video "untuk anak-anak" tidak dapat iklan yang dipersonalisasi)',
  '• Batasan usia      → Tidak',
  '• Promosi berbayar  → Tidak dicentang',
  '• Konten yang diubah/sintetis → Tidak',
  '• Tag               → salin dari bagian TAG di atas',
  '• Bahasa video      → Arab;  Bahasa judul & deskripsi → Indonesia',
  '• Lisensi           → Lisensi YouTube Standar',
  '• Kategori          → Pendidikan',
  '• Izinkan penyematan (embed) → Ya;  Komentar → Aktif',
  '• Visibilitas       → Jadwalkan (mis. tiap hari jam 18.00–19.00 WIB, 1 video per hari)',
  data.sumberAudio?.includes('CC0')
    ? '• Suara qari berlisensi CC0: simpan screenshot halaman lisensinya sebagai bukti bila ada klaim.'
    : '• PERHATIAN: suara qari ini bukan berlisensi bebas; bisa kena klaim hak cipta / tidak dimonetisasi.',
].join('\n');

fs.writeFileSync(
  `${dasar}-youtube.txt`,
  `JUDUL:\n${judulVideo}\n\nDESKRIPSI:\n${deskripsi}\n\nTAG:\n${tag.join(', ')}\n\nPENGATURAN UPLOAD:\n${pengaturanUpload}\n`,
);
console.log(`Deskripsi YouTube: ${dasar}-youtube.txt`);
if (opsi['hanya-teks']) process.exit(0);

// ---------- (E) Gambar sampul ----------
const sampul = await selectComposition({ serveUrl, id: 'Sampul', inputProps, browserExecutable });
await renderStill({
  composition: sampul,
  serveUrl,
  output: `${dasar}-sampul.jpg`,
  inputProps,
  browserExecutable,
  imageFormat: 'jpeg',
  jpegQuality: 90,
  scale: 2 / 3, // 1920x1080 → 1280x720
});
console.log(`Gambar sampul: ${dasar}-sampul.jpg`);

// ---------- Video ----------
if (!opsi['tanpa-video']) {
  let terakhir = -1;
  await renderMedia({
    composition: komposisi,
    serveUrl,
    codec: 'h264',
    crf: 23,
    audioBitrate: '128k',
    outputLocation: `${dasar}.mp4`,
    inputProps,
    browserExecutable,
    concurrency,
    onProgress: ({ progress }) => {
      const persen = Math.floor(progress * 100);
      if (persen !== terakhir) {
        terakhir = persen;
        console.log(`Membuat video... ${persen}%`);
      }
    },
  });
  console.log(`\nVideo siap: ${dasar}.mp4`);
}
