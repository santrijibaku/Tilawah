// Render video Kata Sufi dari src/sufi.json.
//   node scripts/render-sufi.mjs 4        -> out/sufi-04.mp4 (satu video)
//   node scripts/render-sufi.mjs          -> semua yang sudah punya rekaman suara
import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/sufi.json', import.meta.url), 'utf8'));
const pilih = process.argv[2] ? [Number(process.argv[2])] : data.kalimat.filter((e) => e.rekaman).map((e) => e.nomor);
for (const n of pilih) {
  const i = data.kalimat.findIndex((e) => e.nomor === n);
  const nn = String(n).padStart(2, '0');
  execSync(`npx remotion render KataSufi out/sufi-${nn}.mp4 --props='${JSON.stringify({index: i})}'`, {stdio: 'inherit'});
}
