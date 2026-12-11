// Render semua part satu kisah: node scripts/render-asbab.mjs 2-143 [--browser-executable=...]
// Tanpa nama kisah: render semua kisah di src/data/kisah/
import {execSync} from 'node:child_process';
import {readdirSync, readFileSync} from 'node:fs';

const args = process.argv.slice(2);
const pilihan = args.filter((a) => !a.startsWith('--'));
const tambahan = args.filter((a) => a.startsWith('--')).join(' ');
const folder = new URL('../src/data/kisah/', import.meta.url);
const daftar = pilihan.length ? pilihan : readdirSync(folder).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));

for (const kisah of daftar) {
  const data = JSON.parse(readFileSync(new URL(`${kisah}.json`, folder), 'utf8'));
  for (const p of data.part) {
    const keluar = `out/asbab-${kisah}-part-${p.nomor}.mp4`;
    execSync(`npx remotion render AsbabNuzulKisah ${keluar} --props='${JSON.stringify({kisah, part: p.nomor})}' ${tambahan}`, {stdio: 'inherit'});
  }
}
