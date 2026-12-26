// Ambil gambar diam tiap adegan (30% & 75%) untuk audit logika adegan. Bundle sekali.
import {bundle} from '@remotion/bundler';
import {renderStill, selectComposition, openBrowser} from '@remotion/renderer';
import fs from 'node:fs';
import path from 'node:path';
const ROOT = '/home/user/Tilawah', OUT = process.argv[2], daftar = process.argv.slice(3);
const B = '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const serveUrl = await bundle({entryPoint: path.join(ROOT, 'src/index.ts'), publicDir: path.join(ROOT, 'public')});
const browser = await openBrowser('chrome', {browserExecutable: B});
for (const kp of daftar) {
  const [k, p] = kp.split(':');
  const data = JSON.parse(fs.readFileSync(`${ROOT}/src/data/kisah/${k}.json`, 'utf8'));
  const part = data.part.find((x) => x.nomor === Number(p));
  const inputProps = {kisah: k, part: Number(p), halus: true};
  const comp = await selectComposition({serveUrl, id: 'AsbabNuzulKisah', inputProps, puppeteerInstance: browser, browserExecutable: B});
  let i = 0;
  for (const a of part.adegan) {
    for (const t of [0.3, 0.78]) {
      const frame = Math.min(comp.durationInFrames - 1, Math.round((a.mulai + (a.selesai - a.mulai) * t) * 30));
      const out = `${OUT}/${k}_p${p}_${String(i).padStart(2, '0')}_${t}_${a.latar}.png`.replace(/[:,]/g, '-');
      await renderStill({composition: comp, serveUrl, output: out, frame, inputProps, scale: 0.3, puppeteerInstance: browser, browserExecutable: B});
    }
    i++;
  }
  console.log('OK', kp);
}
await browser.close({silent: true});
