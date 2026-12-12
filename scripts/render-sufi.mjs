// Render video Kata Sufi dari src/sufi.json.
//   node scripts/render-sufi.mjs 4        -> out/sufi-04.mp4 (satu video)
//   node scripts/render-sufi.mjs          -> semua (60 video)
import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

// Opsional: REMOTION_BROWSER=/path/ke/chromium untuk memakai browser yang sudah terpasang.
const browser = process.env.REMOTION_BROWSER ? ` --browser-executable=${process.env.REMOTION_BROWSER}` : '';
const data = JSON.parse(readFileSync(new URL('../src/sufi.json', import.meta.url), 'utf8'));
const pilih = process.argv[2] ? [Number(process.argv[2])] : data.kalimat.map((e) => e.nomor);
for (const n of pilih) {
  const i = data.kalimat.findIndex((e) => e.nomor === n);
  const nn = String(n).padStart(2, '0');
  execSync(`npx remotion render KataSufi out/sufi-${nn}.mp4 --crf=28${browser} --props='${JSON.stringify({index: i})}'`, {stdio: 'inherit'});
}
