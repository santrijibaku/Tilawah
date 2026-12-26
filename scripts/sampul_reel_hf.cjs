// Sampul reel (1080x1920) dari proyek HyperFrames: node scripts/sampul_reel_hf.cjs <id> <keluaran.jpg>
const {chromium} = require('playwright'); const path = require('path');
(async () => {
  const [id, out] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1080, height: 1920}});
  await p.goto('file://' + path.resolve('hyperframes', id, 'index.html')); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => {
    const tl = Object.values(window.__timelines)[0]; tl.seek(D.akhir + 2.2);
    document.querySelectorAll('.adegan,.judul,#medali,#kepala').forEach((e) => (e.style.display = 'none'));
    gsap.set('#wadah', {x: 0, y: 330, scale: 0.95}); gsap.set('#kapal', {x: 520});
    const eps = document.querySelector('.pil').textContent.split('·')[1].trim(), j = document.title.split(' ');
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:50px;right:50px;top:400px;text-align:center;z-index:9';
    d.innerHTML = `<span style="display:inline-block;background:#5B2C3E;border-radius:99px;padding:10px 38px;font-size:40px;letter-spacing:4px">${eps}</span><div style="font-size:142px;line-height:1.06;margin-top:26px;text-shadow:0 6px 30px #000a">${j.slice(0, 2).join(' ')}<br><span class="emas">${j.slice(2).join(' ')}</span></div>`;
    const k = document.createElement('div'); k.style.cssText = 'position:absolute;left:50px;right:50px;top:1300px;text-align:center;z-index:9;font-size:44px;line-height:1.4';
    k.innerHTML = 'Penjelasan Syekh Nawawi al-Bantani<div style="font-weight:400;font-size:38px">Safinatun Najah</div>';
    document.querySelector('#root').append(d, k);
  });
  await p.screenshot({path: out, type: 'jpeg', quality: 93}); await b.close();
})();
