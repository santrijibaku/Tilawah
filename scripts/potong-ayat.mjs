// Memotong rekaman SATU SURAH menjadi potongan PER AYAT secara otomatis.
//
// Cara kerjanya (sederhana):
//  1. Cari semua jeda diam di rekaman (qari berhenti sejenak di akhir ayat).
//  2. Perkirakan panjang tiap ayat dari panjang teks Arabnya.
//  3. Pilih kombinasi jeda yang paling cocok dengan perkiraan itu,
//     dengan mengutamakan jeda yang lebih panjang.
//  4. Potong rekamannya di tengah-tengah jeda yang terpilih.

import { spawnSync } from 'node:child_process';

const ffmpeg = (args) =>
  spawnSync('npx', ['remotion', 'ffmpeg', '-hide_banner', ...args], { encoding: 'utf8' });

const deteksi = (file, noise, minDetik) => {
  const log = ffmpeg(['-i', file, '-af', `silencedetect=noise=${noise}dB:d=${minDetik}`, '-f', 'null', '-']).stderr;
  const total = Number(
    log.match(/Duration: (\d+):(\d+):([\d.]+)/)?.slice(1).reduce((a, v) => a * 60 + Number(v), 0),
  );
  const jeda = [];
  for (const m of log.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) {
    jeda.push({ mulai: Number(m[1]), selesai: Number(m[2]) });
  }
  return { total, jeda };
};

// Jeda "pelan" (-30 dB) menjadi calon pemisah ayat; jeda yang juga "hening" (-40 dB)
// lebih mungkin merupakan akhir ayat, jadi diberi nilai lebih.
export const cariJeda = (file) => {
  const pelan = deteksi(file, -30, 0.2);
  const hening = deteksi(file, -40, 0.2).jeda;
  for (const j of pelan.jeda) {
    j.hening = hening.some((h) => h.mulai < j.selesai && h.selesai > j.mulai);
  }
  return pelan;
};

// Pemeriksaan: kecepatan baca (detik per huruf) tiap potongan dibandingkan dengan
// nilai tengahnya. Potongan yang jauh lebih cepat/lambat kemungkinan salah potong.
export const periksaKecepatan = (daftarTeks, batas) => {
  const laju = daftarTeks.map((t, i) => (batas[i + 1] - batas[i]) / bobot(t));
  const urut = [...laju].sort((a, b) => a - b);
  const tengah = urut[Math.floor(urut.length / 2)];
  return laju.map((l) => l / tengah > 2.2 || l / tengah < 0.45);
};

// Bobot = jumlah huruf Arab (tanpa harakat) → perkiraan lama bacaan
const bobot = (teks) => (teks.match(/[ء-يٱ]/g) ?? []).length + 3;

// Mencari letak potongan terbaik untuk daftar teks (bagian) tertentu.
export const cariPotongan = ({ total, jeda }, daftarTeks) => {
  const N = daftarTeks.length;
  // Jeda di awal & akhir rekaman bukan pemisah ayat
  const awal = jeda[0] && jeda[0].mulai < 0.3 ? jeda[0].selesai : 0;
  const akhirJeda = jeda.at(-1);
  const akhir = akhirJeda && akhirJeda.selesai > total - 0.3 ? akhirJeda.mulai : total;
  const calon = jeda.filter((j) => j.mulai > awal + 0.5 && j.selesai < akhir - 0.5);
  if (N === 1) return { biaya: 0, potong: [], awal, akhir };
  if (calon.length < N - 1) return null;

  const b = daftarTeks.map(bobot);
  const jumlah = b.reduce((a, v) => a + v, 0);
  const harapan = [];
  let kum = 0;
  for (let i = 0; i < N - 1; i++) harapan.push((kum += b[i]) / jumlah);
  const posisi = calon.map((j) => ((j.mulai + j.selesai) / 2 - awal) / (akhir - awal));
  const panjang = calon.map((j) => j.selesai - j.mulai);

  // Pemrograman dinamis: potongan ke-i memakai jeda ke-k (urutan harus maju)
  const heningKah = calon.map((j) => j.hening);
  const biayaTitik = (i, k) =>
    ((posisi[k] - harapan[i]) / 0.045) ** 2 - 1.5 * Math.log(panjang[k] + 0.05) - (heningKah[k] ? 2 : 0);
  const S = calon.length;
  let dp = Array.from({ length: S }, (_, k) => ({ biaya: biayaTitik(0, k), jejak: [k] }));
  for (let i = 1; i < N - 1; i++) {
    const baru = Array(S).fill(null);
    let terbaik = null;
    for (let k = 0; k < S; k++) {
      if (k > 0 && dp[k - 1] && (!terbaik || dp[k - 1].biaya < terbaik.biaya)) terbaik = dp[k - 1];
      if (terbaik) baru[k] = { biaya: terbaik.biaya + biayaTitik(i, k), jejak: [...terbaik.jejak, k] };
    }
    dp = baru;
  }
  const hasil = dp.filter(Boolean).sort((a, b2) => a.biaya - b2.biaya)[0];
  if (!hasil) return null;
  return {
    biaya: hasil.biaya / (N - 1),
    potong: hasil.jejak.map((k) => (calon[k].mulai + calon[k].selesai) / 2),
    awal,
    akhir,
  };
};

export const potongFile = (file, mulai, selesai, tujuan) => {
  const r = ffmpeg([
    '-y', '-i', file, '-ss', mulai.toFixed(3), '-to', selesai.toFixed(3),
    '-c:a', 'libmp3lame', '-b:a', '128k', tujuan,
  ]);
  if (r.status !== 0) throw new Error(`Gagal memotong audio: ${r.stderr.slice(-300)}`);
};
