// Render semua video Safinatun Najah di src/safinah.json: node scripts/render-safinah.mjs [id ...]
// Hasil: out/safinah-<id>.mp4 + caption/safinah/safinah-<id>-sampul.jpg (id = "01", atau "39-1" untuk bagian 1 dari pembahasan 39)
// Bila Chrome Remotion tidak bisa diunduh, set BROWSER=/path/ke/chrome-headless-shell
import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/safinah.json', import.meta.url), 'utf8'));
const pilih = process.argv.slice(2);
const browser = process.env.BROWSER ? ` --browser-executable=${process.env.BROWSER}` : '';
// urutan render mengikuti urutan id yang diberikan (mis. yang tayang paling dekat lebih dulu)
const daftar = pilih.length ? pilih.map((id) => data.video.find((v) => v.id === id) ?? (() => { throw new Error(`id tidak dikenal: ${id}`); })()) : data.video;
for (const v of daftar) {
  const props = JSON.stringify({id: v.id});
  execSync(`npx remotion render SafinahShorts out/safinah-${v.id}.mp4 --props='${props}'${browser}`, {stdio: 'inherit'});
  // sampul untuk medsos: adegan judul (detik ke-2,5) -> caption/safinah/safinah-<id>-sampul.jpg
  execSync(`npx remotion still SafinahShorts caption/safinah/safinah-${v.id}-sampul.jpg --frame=75 --image-format=jpeg --jpeg-quality=92 --props='${props}'${browser}`, {stdio: 'inherit'});
}
