// Sampul YouTube 1280x720 pembuka seri: node scripts/sampul_pembuka_youtube.cjs <keluaran.jpg>
const {chromium} = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1920, height: 1080}, deviceScaleFactor: 2 / 3});
  await p.goto('file://' + path.resolve('hyperframes/pembuka-youtube/index.html')); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => {
    Object.values(window.__timelines)[0].seek(D.akhir + 2.2);
    document.querySelectorAll('.adegan,.judul,#kepala').forEach((e) => (e.style.display = 'none'));
    gsap.set('#wadah', {x: 20, y: 40, scale: 1.08}); gsap.set('#kapal', {x: 1560, scale: 0.55});
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:1010px;right:40px;top:120px;z-index:9;line-height:1.08;text-shadow:0 6px 30px #000a';
    d.innerHTML = '<div style="font-size:84px">Apa itu</div><div class="emas" style="font-size:158px">Kasyifatus<br>Saja?</div><div style="font-size:52px;line-height:1.35;margin-top:34px">Kitab Syekh Nawawi al-Bantani,<br>penjelasan Safinatun Najah</div>';
    document.querySelector('#root').append(d);
  });
  await p.screenshot({path: process.argv[2], type: 'jpeg', quality: 93}); await b.close();
})();
