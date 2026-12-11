// Render semua part video Asbabun Nuzul: node scripts/render-asbab.mjs [--browser-executable=...]
import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/data/asbab-kisah.json', import.meta.url), 'utf8'));
const tambahan = process.argv.slice(2).join(' ');
for (const p of data.part) {
  const keluar = `out/asbab-${data.surah}-${data.ayat}-part-${p.nomor}.mp4`;
  execSync(`npx remotion render AsbabNuzulKisah ${keluar} --props='${JSON.stringify({part: p.nomor})}' ${tambahan}`, {stdio: 'inherit'});
}
