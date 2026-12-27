// Sampul reel (1080x1920) dari proyek HyperFrames: node scripts/sampul_reel_hf.cjs <id> <keluaran.jpg>
const {chromium} = require('playwright'); const path = require('path');
(async () => {
  const [id, out] = process.argv.slice(2);
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 1080, height: 1920}});
  await p.goto('file://' + path.resolve('hyperframes', id, 'index.html')); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => {
    const tl = Object.values(window.__timelines)[0]; tl.seek(D.akhir + 2.2);
    const r = D.bab.map((b) => b[0]); if (D.buka) { tl.pause(); document.querySelectorAll('.tiang').forEach((e, i) => { if (r.length && !r.includes(i + 1)) { gsap.set('#n' + (i + 1), {opacity: 0}); gsap.set('#s' + (i + 1), {opacity: 0}); } else gsap.set('#s' + (i + 1), {opacity: 1}); }); }
    document.querySelectorAll('.adegan,.judul,#medali,#kepala').forEach((e) => (e.style.display = 'none'));
    gsap.set('#wadah', {x: 0, y: 330, scale: 0.95}); gsap.set('#kapal', {x: 520});
    const aw = (document.querySelector('.bk1')?.textContent.split('·')[1] || '').trim().toLowerCase().replace('i', 'I');
    const [bab, eps] = document.querySelector('.pil').textContent.split('·').map((x) => x.trim()), tauhid = bab.startsWith('LAA'), seri = bab.startsWith('RUKUN') || tauhid;
    const j = tauhid ? ['Laa ilaaha illallah', '', document.title] : seri ? [bab[0] + bab.slice(1).toLowerCase().replace('i', (m, i) => m).replace('islam', 'Islam').replace('iman', 'Iman'), '', document.title] : document.title.split(' ');
    if (tauhid) gsap.set('#wadah', {y: 405});
    const d = document.createElement('div'); d.style.cssText = 'position:absolute;left:50px;right:50px;top:400px;text-align:center;z-index:9';
    d.innerHTML = `<span style="display:inline-block;background:#5B2C3E;border-radius:99px;padding:10px 38px;font-size:40px;letter-spacing:4px">${eps}</span><div style="font-size:${tauhid ? 116 : seri ? 128 : document.title.length > 20 ? 122 : 142}px;line-height:1.06;margin-top:26px;text-shadow:0 6px 30px #000a">${seri ? '<div style="font-size:64px;line-height:1.3">' + (aw || j[0]) + '</div>' : j.slice(0, 2).join(' ') + '<br>'}<span class="emas">${j.slice(2).join(' ')}</span></div>`;
    const k = document.createElement('div'); k.style.cssText = `position:absolute;left:50px;right:50px;top:${tauhid ? 1312 : 1300}px;text-align:center;z-index:9;font-size:44px;line-height:1.4`;
    k.innerHTML = 'Penjelasan Syekh Nawawi al-Bantani<div style="font-weight:400;font-size:38px">Safinatun Najah</div>';
    document.querySelector('#root').append(d, k);
  });
  await p.screenshot({path: out, type: 'jpeg', quality: 93}); await b.close();
})();
