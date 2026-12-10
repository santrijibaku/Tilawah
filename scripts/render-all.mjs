// Render semua hadist di src/hadist.json: node scripts/render-all.mjs
import {execSync} from 'node:child_process';
import {readFileSync} from 'node:fs';

const data = JSON.parse(readFileSync(new URL('../src/hadist.json', import.meta.url), 'utf8'));
data.hadist.forEach((h, i) => {
  const props = JSON.stringify({index: i});
  execSync(`npx remotion render HadistShorts out/hadist-${h.nomor}.mp4 --props='${props}'`, {stdio: 'inherit'});
});
