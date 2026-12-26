// Cek tabrakan jalur tokoh di adegan luar (Uji3D / Video 40). Pakai: npx tsx scripts/cek_tabrakan.ts
import {cekAntarTokoh, cekJalur, Rintangan, TitikJalur} from '../src/Tabrakan';
import {JAMAAH, gerak, jM, jM0, jT1, jT2, jY1, jY2} from '../src/Uji3D';
import {jMa, jY} from '../src/Video3D40';

// benda di DuniaLuar (posisi dari Uji3D.tsx), jari-jari kira-kira
const BENDA: Rintangan[] = [
  {nama: 'palem 1', x: -3.8, z: -4.5, r: 0.3}, {nama: 'palem 2', x: 5.2, z: -3.5, r: 0.3}, {nama: 'palem 3', x: 4.5, z: 4.5, r: 0.3}, {nama: 'palem 4', x: -4.5, z: 5.2, r: 0.3},
  {nama: 'lentera 1', x: -2.6, z: -2.6, r: 0.2}, {nama: 'lentera 2', x: 3.4, z: -5.2, r: 0.2},
  {nama: 'bangku 1', x: -2.3, z: -3.6, r: 0.65}, {nama: 'bangku 2', x: 4.2, z: -2.4, r: 0.65},
  {nama: 'guci 1', x: -1.2, z: -4.2, r: 0.3}, {nama: 'guci 2', x: -0.8, z: -4.4, r: 0.22},
  {nama: 'keranjang 1', x: -3.5, z: -2.2, r: 0.32},
  {nama: 'tiang tenda kiri', x: -4, z: -7.6, r: 0.08}, {nama: 'tiang tenda kanan', x: 0, z: -7.6, r: 0.08},
  {nama: 'tembok rendah kiri', x1: -5.7, z1: -9.6, x2: -0.7, z2: -9.6, tebal: 0.4}, {nama: 'tembok rendah kanan', x1: 5.4, z1: -9.6, x2: 9.4, z2: -9.6, tebal: 0.4},
  {nama: 'kambing 1', x: -5.6, z: 4.4, r: 0.6}, {nama: 'kambing 2', x: -3.9, z: 5.2, r: 0.6}, {nama: 'kambing 3', x: -6.9, z: 3.6, r: 0.6},
];
const BENDA_PENUH: Rintangan[] = [...BENDA, {nama: 'air mancur', x: 2.4, z: -6.4, r: 1.35}, {nama: 'guci 3', x: 3.0, z: -7.4, r: 0.35}, {nama: 'keranjang 2', x: 2.0, z: -4.4, r: 0.32}];

// Yazid (Uji3D): datang lalu pulang
const yazid: TitikJalur = (tg) => {
  const gA = gerak(tg, -12, jY1.len, 0.047);
  const gB = gerak(tg, 98, jY2.len, 0.045);
  if (tg > 98 + gB.T - 3) return null;
  return tg < 98 ? jY1.at(gA.d) : jY2.at(gB.d);
};
const man: TitikJalur = (tg) => {
  if (tg < 94) return null;
  const gC = gerak(tg, 96, jM0.len, 0.05);
  const gD = gerak(tg, 190, jM.len, 0.06);
  if (tg > 190 + gD.T - 3) return null;
  return tg < 190 ? jM0.at(gC.d) : jM.at(gD.d);
};
const laki: TitikJalur = () => ({x: -0.15, z: 0});
const latar1: TitikJalur = (tg) => (tg * 0.04 < jT1.len - 0.3 ? jT1.at(tg * 0.04) : null);
const latar2: TitikJalur = (tg) => jT2.at(tg * 0.038);
const jamaah = (k: number): TitikJalur => {
  const j = JAMAAH[k];
  return (tg) => {
    const d = Math.max(0, (tg - j.tunda) * j.v);
    return d < j.jalur.len - 0.3 ? j.jalur.at(d) : null;
  };
};
// Video 40: Yazid dan Ma'n berjalan ke masjid (DuniaLuar mode lapang: tanpa air mancur, guci 3, keranjang 2)
const yazid40: TitikJalur = (g) => jY.at(gerak(g, 0, jY.len, 0.042).d);
const man40: TitikJalur = (g) => jMa.at(gerak(g, 6, jMa.len, 0.042).d);

const R = 330; // panjang adegan luar dalam frame
const hasil = [
  ...cekJalur('Yazid', yazid, -12, R, BENDA_PENUH),
  ...cekJalur("Ma'n", man, 94, R, BENDA_PENUH),
  ...cekJalur('pejalan latar 1', latar1, 0, R, BENDA_PENUH),
  ...cekJalur('pejalan latar 2', latar2, 0, R, BENDA_PENUH),
  ...JAMAAH.flatMap((_, k) => cekJalur(`jamaah ${k + 1}`, jamaah(k), 0, R, BENDA_PENUH)),
  // semua pejalan latar tidak saling tabrak
  ...(() => {
    const semua: [string, TitikJalur][] = [['pejalan latar 1', latar1], ['pejalan latar 2', latar2], ['Yazid', yazid], ["Ma'n", man], ...JAMAAH.map((_, k) => [`jamaah ${k + 1}`, jamaah(k)] as [string, TitikJalur])];
    const out: string[] = [];
    for (let i = 0; i < semua.length; i++) for (let j = i + 1; j < semua.length; j++) out.push(...cekAntarTokoh(semua[i][0], semua[i][1], semua[j][0], semua[j][1], 0, R, 0.6));
    return out;
  })(),
  ...cekAntarTokoh('Yazid', yazid, 'laki-laki masjid', laki, -12, R, 0.45),
  ...cekAntarTokoh("Ma'n", man, 'laki-laki masjid', laki, 94, R, 0.45),
  ...cekJalur('Yazid (sabda)', yazid40, 0, 400, BENDA),
  ...cekJalur("Ma'n (sabda)", man40, 0, 400, BENDA),
  ...cekAntarTokoh('Yazid (sabda)', yazid40, "Ma'n (sabda)", man40, 0, 400, 0.6),
];
console.log(hasil.length ? hasil.join('\n') : 'Aman: tidak ada yang menembus benda.');
