// Cari jalan otomatis (Recast/Detour): tokoh berjalan dari A ke B memutari benda, dengan jarak aman seukuran badan (0,3 m).
// Benda diambil dari daftar BENDA (sama dengan cek_tabrakan). Hasil: titik-titik jalur untuk buatJalur([...]).
// Pakai: npx tsx scripts/cari_jalur.mts x1 z1 x2 z2 [lapang]   (lapang = tanpa kolam/guci 3/keranjang 2, seperti video 40)
import {init, NavMeshQuery} from 'recast-navigation';
import {generateSoloNavMesh} from 'recast-navigation/generators';

type Benda = {nama: string; x: number; z: number; r: number} | {nama: string; x1: number; z1: number; x2: number; z2: number; tebal: number};
const BENDA: Benda[] = [
  {nama: 'palem 1', x: -3.8, z: -4.5, r: 0.3}, {nama: 'palem 2', x: 5.2, z: -3.5, r: 0.3}, {nama: 'palem 3', x: 4.5, z: 4.5, r: 0.3}, {nama: 'palem 4', x: -4.5, z: 5.2, r: 0.3},
  {nama: 'lentera 1', x: -2.6, z: -2.6, r: 0.2}, {nama: 'lentera 2', x: 3.4, z: -5.2, r: 0.2},
  {nama: 'bangku 1', x: -2.3, z: -3.6, r: 0.65}, {nama: 'bangku 2', x: 4.2, z: -2.4, r: 0.65},
  {nama: 'guci 1', x: -1.2, z: -4.2, r: 0.3}, {nama: 'guci 2', x: -0.8, z: -4.4, r: 0.22}, {nama: 'keranjang 1', x: -3.5, z: -2.2, r: 0.32},
  {nama: 'tiang tenda kiri', x: -4, z: -7.6, r: 0.08}, {nama: 'tiang tenda kanan', x: 0, z: -7.6, r: 0.08},
  {nama: 'tembok rendah kiri', x1: -5.7, z1: -9.6, x2: -0.7, z2: -9.6, tebal: 0.4}, {nama: 'tembok rendah kanan', x1: 5.4, z1: -9.6, x2: 9.4, z2: -9.6, tebal: 0.4},
  {nama: 'kambing 1', x: -5.6, z: 4.4, r: 0.6}, {nama: 'kambing 2', x: -3.9, z: 5.2, r: 0.6}, {nama: 'kambing 3', x: -6.9, z: 3.6, r: 0.6},
  {nama: 'rumah', x1: -9.7, z1: -1, x2: -3.7, z2: -1, tebal: 5},
];
const TAMBAH: Benda[] = [{nama: 'air mancur', x: 2.4, z: -6.4, r: 1.35}, {nama: 'guci 3', x: 3.0, z: -7.4, r: 0.35}, {nama: 'keranjang 2', x: 2.0, z: -4.4, r: 0.32}];

const [x1, z1, x2, z2] = process.argv.slice(2, 6).map(Number);
const lapang = process.argv[6] === 'lapang';
await init();
const pos: number[] = [];
const idx: number[] = [];
const kotak = (cx: number, cz: number, sx: number, sz: number, h: number) => {
  const b = pos.length / 3;
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(cx + dx * sx, 0, cz + dz * sz);
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pos.push(cx + dx * sx, h, cz + dz * sz);
  idx.push(b + 4, b + 6, b + 5, b + 4, b + 7, b + 6); // atas
  for (let k = 0; k < 4; k++) {
    const a = b + k, c = b + ((k + 1) % 4);
    idx.push(a, c, c + 4, a, c + 4, a + 4);
  }
};
// tanah
pos.push(-15, 0, -15, 15, 0, -15, 15, 0, 15, -15, 0, 15);
idx.push(0, 2, 1, 0, 3, 2);
for (const o of [...BENDA, ...(lapang ? [] : TAMBAH)]) {
  if ('r' in o) kotak(o.x, o.z, o.r, o.r, 1.5);
  else kotak((o.x1 + o.x2) / 2, (o.z1 + o.z2) / 2, Math.abs(o.x2 - o.x1) / 2 + o.tebal / 2, Math.abs(o.z2 - o.z1) / 2 + o.tebal / 2, 1.5);
}
const {success, navMesh} = generateSoloNavMesh(new Float32Array(pos), new Uint32Array(idx), {cs: 0.05, ch: 0.05, walkableRadius: 6, walkableHeight: 34, walkableClimb: 4});
if (!success || !navMesh) throw new Error('navmesh gagal');
const q = new NavMeshQuery(navMesh);
const {success: ok, path} = q.computePath({x: x1, y: 0, z: z1}, {x: x2, y: 0, z: z2});
if (!ok) throw new Error('jalur tidak ditemukan');
console.log(JSON.stringify(path.map((p) => [+p.x.toFixed(2), +p.z.toFixed(2)])));
