import {BahanPH} from './PolyHaven';
import MOCAP from './gerak-mocap.json';
import {Batu, BatuPasir, fbm, getRambut, getLilit, BayangKontak, DaunPintu3D, KisiRapat3D, Pendar, getTenun} from './Detail3D';
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';
import {getZirah, KepalaKartun, KerahKartun, Tutup, Varian, varianDari} from './TokohKartun';

// Dunia 3D "santri langit": manusia berkerangka (proporsi 7,5 kepala, IK lengan, siklus langkah), jubah berkain yang bergerak,
// serta masjid, rumah, palem, ubin, dan ruang dalam. Satuan: meter. Karakter menghadap +z. Tanpa wajah (arahan ustadz).

export type V3 = [number, number, number];
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
export const sm = (v: number, a: number, b: number) => clamp01((v - a) / (b - a));
export const ease = (t: number) => t * t * (3 - 2 * t);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mixV = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const rng = (seed: number) => {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

const UP = new THREE.Vector3(0, 1, 0);

/* ------------------------------------------------------------------ gerak rekaman (Mixamo, dari contoh three.js Xbot) */
// Kurva diambil dengan scripts/ambil_mocap.py: jalan (1 siklus = 2 langkah), diam, angguk, geleng. Satuan dinormalkan (tinggi badan / panjang lengan).
type Klip = {n: number; pinggulY: number[]; putar: number[]; condong: number[]; toleh: number[]; tunduk: number[]; tanganKiri: number[][]; tanganKanan: number[][]; kakiKiri: number[][]; kakiKanan: number[][]};
const KLIP = MOCAP as unknown as Record<'walk' | 'idle' | 'agree' | 'headShake', Klip>;
const putarU = (u: number) => ((u % 1) + 1) % 1;
const ambilS = (a: number[], u: number) => {
  const x = putarU(u) * a.length;
  const i = Math.floor(x);
  const t = x - i;
  return a[i % a.length] * (1 - t) + a[(i + 1) % a.length] * t;
};
const ambilV = (a: number[][], u: number) => [0, 1, 2].map((k) => ambilS(a.map((v) => v[k]), u));
// fase langkah kita: kaki kiri paling depan saat fase = π/2; di rekaman itu frame 6 dari 29
const uJalan = (fase: number) => (fase - Math.PI / 2) / (2 * Math.PI) + 6 / KLIP.walk.n;
const uDiam = (f: number) => f / KLIP.idle.n;
// isyarat kepala dari rekaman: angguk / geleng, `t` = frame sejak isyarat mulai
export const isyaratKepala = (jenis: 'angguk' | 'geleng', t: number) => {
  const k = jenis === 'angguk' ? KLIP.agree : KLIP.headShake;
  if (t < 0 || t >= k.n) return {toleh: 0, tunduk: 0};
  const u = t / k.n;
  const masuk = Math.min(1, t / 6) * Math.min(1, (k.n - t) / 6);
  return {toleh: ambilS(k.toleh, u) * masuk, tunduk: ambilS(k.tunduk, u) * masuk};
};

/* ------------------------------------------------------------------ ruas (tulang berotot) */

export const Ruas: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r1: number; r2: number; color: string; rough?: number; bahan?: React.ReactNode}> = ({a, b, r1, r2, color, rough = 0.85, bahan}) => {
  const d = b.clone().sub(a);
  const len = Math.max(1e-4, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <group position={mid} quaternion={q}>
      <mesh castShadow>
        <cylinderGeometry args={[r2, r1, len, 20, 1]} />
        {bahan ?? <meshStandardMaterial color={color} roughness={rough} />}
      </mesh>
      <mesh position={[0, -len / 2, 0]} castShadow>
        <sphereGeometry args={[r1, 16, 12]} />
        {bahan ?? <meshStandardMaterial color={color} roughness={rough} />}
      </mesh>
      <mesh position={[0, len / 2, 0]} castShadow>
        <sphereGeometry args={[r2, 16, 12]} />
        {bahan ?? <meshStandardMaterial color={color} roughness={rough} />}
      </mesh>
    </group>
  );
};

// Lengan baju dari kain: kerut memanjang dan cincin kerut di dekat siku, bukan pipa licin
const _lb: Record<string, THREE.BufferGeometry> = {};
const getLenganBaju = (r1: number, r2: number, sikuDiAtas: boolean) => {
  const key = `${r1}-${r2}-${sikuDiAtas}`;
  if (!_lb[key]) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 28, 14, true);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i) + 0.5, z = pos.getZ(i); // y: 0 = ujung a (r1), 1 = ujung b (r2)
      const th = Math.atan2(z, x);
      const dekatSiku = sikuDiAtas ? ss(0.55, 1, y) : ss(0.45, 0, y);
      const kerut = 1 + 0.05 * Math.sin(5 * th + y * 4.2) * (0.5 + 0.5 * Math.sin(y * 9 + th)) + 0.04 * dekatSiku * Math.sin(y * 34 + 2 * th);
      const r = (r1 + (r2 - r1) * y) * kerut;
      pos.setXYZ(i, x * r, y - 0.5, z * r);
    }
    g.computeVertexNormals();
    _lb[key] = g;
  }
  return _lb[key];
};
const LenganKain: React.FC<{a: THREE.Vector3; b: THREE.Vector3; r1: number; r2: number; atas: boolean; bahan: React.ReactNode}> = ({a, b, r1, r2, atas, bahan}) => {
  const d = b.clone().sub(a);
  const len = Math.max(1e-4, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const mid = a.clone().add(b).multiplyScalar(0.5);
  return (
    <group position={mid} quaternion={q}>
      <mesh geometry={getLenganBaju(r1, r2, atas)} scale={[1, len, 1]} castShadow>
        {bahan}
      </mesh>
      <mesh position={[0, -len / 2, 0]} castShadow>
        <sphereGeometry args={[r1 * 1.02, 16, 12]} />
        {bahan}
      </mesh>
      <mesh position={[0, len / 2, 0]} castShadow>
        <sphereGeometry args={[r2 * 1.02, 16, 12]} />
        {bahan}
      </mesh>
    </group>
  );
};

const ik = (S: THREE.Vector3, T: THREE.Vector3, l1: number, l2: number, hint: THREE.Vector3) => {
  const d = T.clone().sub(S);
  let dist = Math.max(0.06, d.length());
  const maxD = l1 + l2 - 0.006;
  if (dist > maxD) {
    d.multiplyScalar(maxD / dist);
    dist = maxD;
  }
  const dir = d.clone().normalize();
  const a = (dist * dist + l1 * l1 - l2 * l2) / (2 * dist);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const perp = hint.clone().sub(dir.clone().multiplyScalar(hint.dot(dir)));
  if (perp.lengthSq() < 1e-6) perp.set(0, -1, 0);
  perp.normalize();
  const E = S.clone().add(dir.clone().multiplyScalar(a)).add(perp.multiplyScalar(h));
  const Wr = S.clone().add(d);
  return {E, W: Wr};
};

/* ------------------------------------------------------------------ jubah (kain) */

const PROFIL: [number, number][] = [
  [0.298, 0.04],
  [0.286, 0.18],
  [0.266, 0.4],
  [0.24, 0.64],
  [0.21, 0.9],
  [0.186, 1.03],
  [0.199, 1.1],
  [0.192, 1.2],
  [0.215, 1.33],
  [0.225, 1.41],
  [0.17, 1.46],
  [0.085, 1.49],
];

const buatJubah = (phiStart: number, phiLen: number, inflate: number, fase: number, jalan: number, f: number, tebal: number, prof: [number, number][] = PROFIL, ayun = 0, duduk = 0, pg: [number, number, number] = [0, 0, 0]) => {
  const cur = new THREE.CatmullRomCurve3(prof.map(([r, y]) => new THREE.Vector3(r + inflate, y, 0)), false, 'centripetal');
  const pts = cur.getPoints(prof.length < 4 ? 2 : 44).map((q) => new THREE.Vector2(q.x, q.y));
  const g = new THREE.LatheGeometry(pts, phiLen < 6 ? 16 : 80, phiStart, phiLen);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const stride = 0.27 * jalan;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const tz = mix(0.9, 0.7, sm(y, 0.3, 1.25));
    z *= tz;
    x *= 1 + 0.05 * sm(y, 1.2, 1.4);
    const w = Math.pow(Math.max(0, 1 - y / 0.75), 1.4);
    const sisi = Math.max(-1, Math.min(1, x / 0.11));
    // kaki mendorong kain, keliman menyusul belakangan (lag makin besar ke bawah) dan terdorong ke belakang
    z += sisi * stride * Math.sin(fase - 0.9 * w) * w * 0.85 - 0.028 * jalan * w;
    y += Math.abs(sisi) * Math.max(0, Math.cos(fase + (sisi > 0 ? 0 : Math.PI))) * 0.02 * jalan * w;
    z += 0.012 * Math.sin(Math.atan2(x, z) * 3 + f * 0.13) * w;
    // lipatan kain: makin dalam ke arah keliman, mengerut di sabuk, halus di dada
    const th = Math.atan2(z, x);
    // lipatan menggantung dari sabuk: lekuk tajam (bukan gelombang halus), dan mengumpul rapat tepat di bawah sabuk
    const bawahSabuk = Math.max(0, 1 - y / 1.02);
    const dalamLipat = y < 1.02 ? 0.05 * Math.pow(bawahSabuk, 0.5) + 0.004 : 0.006 * sm(y, 1.08, 1.2) * (1 - sm(y, 1.36, 1.44));
    const F = 0.5 * Math.sin(6 * th + 0.5 + jalan * Math.sin(fase) * 0.3) + 0.3 * Math.sin(11 * th + 1.3 + 0.4 * bawahSabuk) + 0.2 * Math.sin(17 * th + 2.1);
    const tajam = Math.sign(F) * Math.pow(Math.abs(F), 0.65);
    const kerut = 0.014 * sm(y, 0.82, 0.98) * (1 - sm(y, 0.99, 1.03)) * Math.sin(23 * th + 0.8);
    const gelembung = 0.01 * sm(y, 1.03, 1.08) * (1 - sm(y, 1.08, 1.18)) * (0.6 + 0.4 * Math.sin(5 * th));
    const lipat = 1 + dalamLipat * tajam + kerut + gelembung;
    x *= lipat;
    z *= lipat;
    // keliman tidak rata, mengikuti lipatan
    if (y < 0.1) y += (0.012 * Math.sin(5 * th + 1) + 0.006 * Math.sin(11 * th + 0.3) + 0.008 * tajam) * (1 - y / 0.1);
    // angin: gelombang merambat dari sabuk ke bawah (fase tertinggal makin ke bawah), kain bawah paling bebas
    const bebas = Math.pow(bawahSabuk, 1.2);
    x += (0.011 * Math.sin(f * 0.07 - bawahSabuk * 4.5) + 0.004 * Math.sin(f * 0.17 - bawahSabuk * 7 + th * 2)) * bebas;
    z += 0.006 * Math.sin(f * 0.05 - bawahSabuk * 3.5 + 1.3) * bebas;
    // keliman tertinggal saat berat badan pindah (kain punya berat, tidak kaku ikut badan)
    x += ayun * w;
    // duduk (iftirasy): kain di bawah sabuk turun ke lantai, melebar, dan maju menutup lutut yang terlipat
    if (duduk > 0 && y < 1.02) {
      const t = (1.02 - y) / 1.02;
      y = 1.02 - t * (1.02 - 0.55 * duduk);
      const sb = duduk * Math.pow(t, 0.8);
      x *= 1 + 0.55 * sb;
      z = z > 0 ? z * (1 + 1.3 * sb) + 0.1 * sb : z * (1 + 0.6 * sb);
    }
    // pinggul bergerak sendiri (relatif dada): putar, miring, geser ke kaki tumpuan; makin ke atas makin ikut dada
    if (pg[0] !== 0 || pg[1] !== 0 || pg[2] !== 0) {
      const wp = 1 - sm(y, 0.78, 1.18);
      const ry = pg[0] * wp, rz = pg[1] * wp;
      const cy = Math.cos(ry), sy = Math.sin(ry);
      const x1 = x * cy + z * sy;
      z = -x * sy + z * cy;
      const dy = y - 1.0;
      const cz = Math.cos(rz), sz = Math.sin(rz);
      x = x1 * cz - dy * sz + pg[2] * wp;
      y = 1.0 + x1 * sz + dy * cz;
    }
    pos.setXYZ(i, x, y, z * (1 + tebal));
  }
  g.computeVertexNormals();
  return g;
};

const PROFIL_ZIRAH: [number, number][] = [
  [0.262, 0.7],
  [0.222, 0.9],
  [0.196, 1.06],
  [0.2, 1.2],
  [0.224, 1.33],
  [0.233, 1.41],
  [0.18, 1.458],
];
const PROFIL_PLAKET: [number, number][] = [
  [0.19, 1.16],
  [0.215, 1.33],
  [0.225, 1.41],
  [0.17, 1.46],
];
export type Baju = 'gamis' | 'polos' | 'bisht' | 'perang' | 'kerja';

/* ------------------------------------------------------------------ manusia */

// Kepala dipahat seperti patung: dahi, alis, tulang pipi, hidung, rahang, dagu, telinga. TANPA mata dan mulut (adab: tokoh tanpa wajah).
// Dibuat dari bola rapat yang permukaannya digeser (x kanan, y atas, z depan; satuan bola satuan, lalu diskalakan ke ukuran kepala).
const g2 = (a: number, b: number, sa: number, sb: number) => Math.exp(-(a * a) / (2 * sa * sa) - (b * b) / (2 * sb * sb));
const ss = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const UK = {x: 0.091, y: 0.118, z: 0.104};
const pahat = (x: number, y: number, z: number) => {
  // bentuk telur: rahang lebih sempit, belakang kepala penuh
  const u = Math.max(0, -y);
  let sx = 1 - 0.2 * Math.pow(u, 1.5);
  let sz = 1 - 0.1 * Math.pow(u, 1.5) + 0.06 * ss(0, -0.8, z) * ss(-0.4, 0.5, y);
  // muka lebih datar dari bola
  const depan = ss(0.15, 0.7, z);
  sz -= 0.025 * depan * ss(0.2, 0.7, Math.abs(x));
  let px = x * sx;
  let py = y;
  let pz = z * sz;
  const muka = depan;
  // alis dan dahi
  pz += 0.045 * muka * g2(x, y - 0.2, 0.4, 0.08);
  // ceruk bawah alis (dangkal, bukan mata)
  pz -= 0.035 * muka * (g2(x - 0.32, y - 0.06, 0.15, 0.09) + g2(x + 0.32, y - 0.06, 0.15, 0.09));
  // hidung: batang dari alis ke ujung, cuping melebar di bawah
  const batang = ss(0.12, -0.05, y) * ss(-0.42, -0.3, y);
  pz += muka * (0.07 * g2(x, 0, 0.06, 1) * batang + 0.075 * g2(x, y + 0.32, 0.075, 0.07) + 0.035 * (g2(x - 0.08, y + 0.37, 0.05, 0.045) + g2(x + 0.08, y + 0.37, 0.05, 0.045)));
  // tulang pipi
  const pipi = g2(Math.abs(x) - 0.55, y + 0.12, 0.16, 0.12);
  pz += 0.045 * muka * pipi;
  px += Math.sign(x) * 0.035 * pipi * muka;
  // pipi bawah sedikit cekung, garis rahang tegas
  px -= Math.sign(x) * 0.025 * g2(Math.abs(x) - 0.62, y + 0.45, 0.14, 0.12) * muka;
  px += Math.sign(x) * 0.025 * g2(Math.abs(x) - 0.62, y + 0.72, 0.2, 0.12) * ss(-0.5, 0.2, z);
  // dagu
  pz += 0.04 * muka * g2(x, y + 0.86, 0.24, 0.11);
  py -= 0.03 * g2(x, z - 0.6, 0.3, 0.3) * ss(-0.6, -0.95, y);
  return [px * UK.x, py * UK.y, pz * UK.z];
};
let _kepala: THREE.BufferGeometry | null = null;
const getKepala = () => {
  if (!_kepala) {
    const g = new THREE.SphereGeometry(1, 96, 72);
    const pos = g.attributes.position;
    const warna: number[] = [];
    const dasar = new THREE.Color('#C99468');
    const merah = new THREE.Color('#C07E5E');
    const gelap = new THREE.Color('#A8724F');
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const [a, b, c] = pahat(x, y, z);
      pos.setXYZ(i, a, b, c);
      // warna kulit tidak rata: pipi dan hidung sedikit kemerahan, ceruk alis sedikit gelap
      const k = dasar.clone();
      const muka = ss(0.15, 0.7, z);
      k.lerp(merah, Math.min(1, 0.55 * muka * (g2(Math.abs(x) - 0.45, y + 0.2, 0.18, 0.14) + g2(x, y + 0.33, 0.1, 0.1))));
      k.lerp(gelap, 0.35 * muka * (g2(x - 0.33, y - 0.06, 0.16, 0.08) + g2(x + 0.33, y - 0.06, 0.16, 0.08)));
      warna.push(k.r, k.g, k.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    g.computeVertexNormals();
    _kepala = g;
  }
  return _kepala;
};
// Jenggot mengikuti rahang: kulit kepala bagian bawah digeser keluar, sisanya masuk ke dalam kepala (tersembunyi)
let _jenggot: THREE.BufferGeometry | null = null;
const getJenggot = () => {
  if (!_jenggot) {
    const g = new THREE.SphereGeometry(1, 128, 96);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const [a, b, c] = pahat(x, y, z);
      // daerah jenggot: dari cambang (samping, sejajar telinga) turun ke rahang dan dagu; di depan mulai di bawah hidung
      const batasAtas = -0.02 - 0.46 * ss(0.15, 0.6, z) - 0.05 * ss(0.6, 0.95, z) * (1 - Math.abs(x));
      const ada = ss(batasAtas + 0.04, batasAtas - 0.14, y) * ss(-0.6, -0.2, z);
      const tebal = ada * (0.0035 + 0.007 * ss(-0.3, -0.95, y) + 0.002 * ss(0.5, 0.9, z)) - 0.003 * (1 - ada);
      const n = new THREE.Vector3(a / UK.x, b / UK.y, c / UK.z).normalize();
      const k = 1; // di luar daerah: tenggelam sedikit di bawah kulit, jadi tepinya halus
      const turun = ada * 0.012 * ss(-0.7, -1, y) * ss(0, 0.8, z); // ujung dagu memanjang sedikit
      pos.setXYZ(i, a * k + n.x * tebal, b * k + n.y * tebal - turun, c * k + n.z * tebal);
    }
    g.computeVertexNormals();
    _jenggot = g;
  }
  return _jenggot;
};
// Rambut mengikuti bentuk kepala: garis rambut di atas telinga, turun sampai tengkuk di belakang
let _rambut: THREE.BufferGeometry | null = null;
const getRambutG = () => {
  if (!_rambut) {
    const g = new THREE.SphereGeometry(1, 128, 96);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)];
      const [a, b, c] = pahat(x, y, z);
      const belakang = ss(0.1, -0.6, z);
      const garis = 0.5 * ss(-0.1, 0.5, z) + 0.12 * (1 - belakang) - 0.62 * belakang;
      const ada = ss(garis - 0.06, garis + 0.06, y);
      const tebal = ada * (0.0045 + 0.004 * ss(0.2, 0.9, y)) - 0.003 * (1 - ada);
      const n = new THREE.Vector3(a / UK.x, b / UK.y, c / UK.z).normalize();
      const k = 1;
      pos.setXYZ(i, a * k + n.x * tebal, b * k + n.y * tebal, c * k + n.z * tebal);
    }
    g.computeVertexNormals();
    _rambut = g;
  }
  return _rambut;
};
/* ---- lukis berlapis (belajar dari video "17.780 bentuk, 7.000 helai"): sapuan airbrush lembut untuk kulit, lalu helai rambut satu per satu ---- */
// Kulit kepala: peta UV bola (u=0,25 = depan muka, v = tinggi). Ribuan sapuan lembut tembus pandang: rona pipi/hidung/telinga,
// bayangan di bawah alis dan rahang, belang halus, lalu pori-pori. Tanpa mata dan mulut.
let _kulit: {map: THREE.CanvasTexture; bump: THREE.CanvasTexture} | null = null;
const getKulit = () => {
  if (!_kulit) {
    const W = 2048, H = 1024;
    const c1 = document.createElement('canvas');
    c1.width = W;
    c1.height = H;
    const c = c1.getContext('2d')!;
    const r = rng(404);
    c.fillStyle = '#C99468';
    c.fillRect(0, 0, W, H);
    const sapu = (u: number, v: number, rad: number, warna: string, a: number) => {
      const x = (((u % 1) + 1) % 1) * W, y = v * H;
      for (const dx of [0, -W, W]) {
        const g = c.createRadialGradient(x + dx, y, 0, x + dx, y, rad);
        g.addColorStop(0, warna.replace('A', String(a)));
        g.addColorStop(1, warna.replace('A', '0'));
        c.fillStyle = g;
        c.fillRect(x + dx - rad, y - rad, rad * 2, rad * 2);
      }
    };
    // 1) belang halus seluruh kulit (sapuan besar, sangat tipis)
    for (let i = 0; i < 2500; i++) sapu(r(), r(), 20 + r() * 70, r() < 0.5 ? 'rgba(214,160,120,A)' : 'rgba(170,112,78,A)', 0.04 + r() * 0.05);
    // 2) rona: pipi, ujung hidung, dagu, telinga
    const rona = (u: number, v: number, su: number, sv: number, n: number, a: number) => {
      for (let i = 0; i < n; i++) {
        const gu = (r() + r() + r() - 1.5) * su, gv = (r() + r() + r() - 1.5) * sv;
        sapu(u + gu, v + gv, 10 + r() * 30, 'rgba(196,104,84,A)', a * (0.5 + r()));
      }
    };
    rona(0.25 - 0.08, 0.57, 0.07, 0.08, 500, 0.008);
    rona(0.25 + 0.08, 0.57, 0.07, 0.08, 500, 0.008);
    rona(0.25, 0.6, 0.02, 0.04, 200, 0.008);
    rona(0.0, 0.5, 0.03, 0.06, 300, 0.012);
    rona(0.5, 0.5, 0.03, 0.06, 300, 0.012);
    // 3) bayangan lembut hanya di bawah rahang (TIDAK ada bayangan di daerah mata, supaya tidak tampak seperti mata/alis)
    for (let i = 0; i < 1500; i++) sapu(r(), 0.92 + r() * 0.08, 15 + r() * 40, 'rgba(110,66,42,A)', 0.02 + r() * 0.03);
    // 5) pori-pori dan bintik
    for (let i = 0; i < 40000; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? '110,60,40' : '230,180,150'},${0.05 + r() * 0.08})`;
      const d = 1 + r() * 2;
      c.fillRect(r() * W, r() * H, d, d);
    }
    // peta tonjolan: pori-pori dan kerut halus
    const c2 = document.createElement('canvas');
    c2.width = 1024;
    c2.height = 512;
    const b = c2.getContext('2d')!;
    b.fillStyle = '#808080';
    b.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 30000; i++) {
      b.fillStyle = `rgba(${r() < 0.6 ? '40,40,40' : '200,200,200'},${0.15 + r() * 0.25})`;
      b.beginPath();
      b.arc(r() * 1024, r() * 512, 0.6 + r() * 1.1, 0, Math.PI * 2);
      b.fill();
    }
    const map = new THREE.CanvasTexture(c1);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const bump = new THREE.CanvasTexture(c2);
    _kulit = {map, bump};
  }
  return _kulit;
};
// Kulit tangan dan kaki: sapuan lembut yang sama, diulang
let _kulitT: THREE.CanvasTexture | null = null;
const getKulitTangan = () => {
  if (!_kulitT) {
    const c1 = document.createElement('canvas');
    c1.width = c1.height = 512;
    const c = c1.getContext('2d')!;
    const r = rng(405);
    c.fillStyle = '#C99468';
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 900; i++) {
      const x = r() * 512, y = r() * 512, rad = 10 + r() * 40;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      const w = r() < 0.5 ? '214,160,120' : r() < 0.5 ? '170,112,78' : '196,110,88';
      g.addColorStop(0, `rgba(${w},${0.05 + r() * 0.06})`);
      g.addColorStop(1, `rgba(${w},0)`);
      c.fillStyle = g;
      c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 8000; i++) {
      c.fillStyle = `rgba(${r() < 0.5 ? '110,60,40' : '230,180,150'},${0.05 + r() * 0.08})`;
      c.fillRect(r() * 512, r() * 512, 1.5, 1.5);
    }
    _kulitT = new THREE.CanvasTexture(c1);
    _kulitT.colorSpace = THREE.SRGBColorSpace;
    _kulitT.wrapS = _kulitT.wrapT = THREE.RepeatWrapping;
  }
  return _kulitT;
};

// Helai rambut satu per satu: tiap helai = batang tipis meruncing, 2 ruas, melengkung mengikuti arah tumbuh.
// akar: titik di daerah rambut/jenggot pada kepala pahatan; arah: gravitasi diproyeksikan ke permukaan.
const buatHelai = (n: number, seed: number, pilih: (x: number, y: number, z: number) => number, arahG: THREE.Vector3, panjang: (y: number, z: number) => number, warna: [string, string]) => {
  const r = rng(seed);
  const pos: number[] = [];
  const col: number[] = [];
  const cA = new THREE.Color(warna[0]), cB = new THREE.Color(warna[1]);
  const v = new THREE.Vector3(), nrm = new THREE.Vector3(), t = new THREE.Vector3(), s1 = new THREE.Vector3(), s2 = new THREE.Vector3();
  let dibuat = 0;
  for (let coba = 0; coba < n * 20 && dibuat < n; coba++) {
    // titik acak di bola satuan
    const zz = r() * 2 - 1, ph = r() * Math.PI * 2, rr = Math.sqrt(1 - zz * zz);
    const x = rr * Math.cos(ph), y = zz, z = rr * Math.sin(ph);
    if (r() > pilih(x, y, z)) continue;
    dibuat++;
    const [a, b, cc] = pahat(x, y, z);
    nrm.set(a / UK.x, b / UK.y, cc / UK.z).normalize();
    const akar = new THREE.Vector3(a, b, cc).addScaledVector(nrm, 0.002);
    t.copy(arahG).addScaledVector(nrm, -arahG.dot(nrm));
    t.x += (r() - 0.5) * 0.5;
    t.z += (r() - 0.5) * 0.3;
    t.addScaledVector(nrm, -t.dot(nrm)).normalize();
    const L = panjang(y, z) * (0.7 + r() * 0.6);
    // ruas: akar -> tengah (sedikit keluar dari kulit) -> ujung (rebah ke permukaan)
    const tengah = akar.clone().addScaledVector(t, L * 0.5).addScaledVector(nrm, L * 0.22);
    const ujung = akar.clone().addScaledVector(t, L).addScaledVector(nrm, L * 0.18 + (r() - 0.5) * L * 0.2);
    s1.crossVectors(t, nrm).normalize();
    s2.crossVectors(s1, t).normalize();
    const tebal = 0.0007 + r() * 0.0004;
    const cincin = (p: THREE.Vector3, w: number) => [0, 1, 2].map((k) => {
      const a2 = (k / 3) * Math.PI * 2;
      return p.clone().addScaledVector(s1, Math.cos(a2) * w).addScaledVector(s2, Math.sin(a2) * w);
    });
    const R0 = cincin(akar, tebal), R1 = cincin(tengah, tebal * 0.7);
    const ck = cA.clone().lerp(cB, r() * 0.6);
    const cu = ck.clone().lerp(cB, 0.5);
    const tri = (p: THREE.Vector3, q: THREE.Vector3, w: THREE.Vector3, c0: THREE.Color, c1: THREE.Color, c2: THREE.Color) => {
      pos.push(p.x, p.y, p.z, q.x, q.y, q.z, w.x, w.y, w.z);
      col.push(c0.r, c0.g, c0.b, c1.r, c1.g, c1.b, c2.r, c2.g, c2.b);
    };
    for (let k = 0; k < 3; k++) {
      const k2 = (k + 1) % 3;
      tri(R0[k], R0[k2], R1[k2], ck, ck, ck);
      tri(R0[k], R1[k2], R1[k], ck, ck, ck);
      tri(R1[k], R1[k2], ujung, ck, ck, cu);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
};
const daerahRambut = (x: number, y: number, z: number) => {
  const belakang = ss(0.1, -0.6, z);
  const garis = 0.5 * ss(-0.1, 0.5, z) + 0.12 * (1 - belakang) - 0.62 * belakang;
  return ss(garis + 0.02, garis + 0.1, y);
};
const daerahJenggot = (x: number, y: number, z: number) => {
  const batasAtas = -0.02 - 0.46 * ss(0.15, 0.6, z) - 0.05 * ss(0.6, 0.95, z) * (1 - Math.abs(x));
  return ss(batasAtas - 0.02, batasAtas - 0.12, y) * ss(-0.5, -0.15, z);
};
let _helaiR: THREE.BufferGeometry | null = null;
let _helaiJ: THREE.BufferGeometry | null = null;
const getHelaiRambut = () =>
  (_helaiR ??= buatHelai(3500, 71, daerahRambut, new THREE.Vector3(0, -1, -0.5), () => 0.013, ['#2E2219', '#5A4330']));
const getHelaiJenggot = () =>
  (_helaiJ ??= buatHelai(4500, 72, daerahJenggot, new THREE.Vector3(0, -1, 0.35), (y, z) => 0.01 + 0.014 * ss(-0.5, -0.95, y) * ss(0, 0.8, z), ['#2A1E15', '#5C4532']));

// Telinga: cakram tipis dengan lekuk tepi
let _telinga: THREE.BufferGeometry | null = null;
const getTelinga = () => {
  if (!_telinga) {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(new THREE.Vector2(Math.sin(t * Math.PI) * 0.5 + 0.0001, -Math.cos(t * Math.PI) * 0.5 - 0.12 * Math.sin(t * Math.PI * 2)));
    }
    _telinga = new THREE.LatheGeometry(pts, 20);
    _telinga.computeVertexNormals();
  }
  return _telinga;
};

export type Tangan = {kanan?: V3 | null; kiri?: V3 | null};

export const Manusia: React.FC<{
  x: number;
  z: number;
  rotY: number;
  f: number;
  fase?: number;
  jalan?: number;
  gamis: string;
  baju?: Baju;
  tas?: boolean;
  luar?: string;
  dalam?: string;
  kain?: string;
  sorban?: boolean;
  jenggot?: boolean;
  tangan?: Tangan;
  // genggam 0..1: jari menekuk dan sasaran tangan dianggap titik tengah telapak (bukan pergelangan)
  genggam?: {kanan?: number; kiri?: number};
  // putar telapak di sekitar lengan bawah (radian)
  putarTangan?: {kanan?: number; kiri?: number};
  // putaran pinggang tambahan (radian, + = dada berputar ke kiri tokoh)
  putar?: number;
  // duduk 0..1: berdiri -> duduk iftirasy di lantai (badan turun 0,55 m)
  duduk?: number;
  tunduk?: number;
  toleh?: number;
  skala?: number;
  tinggi?: number;
  wajah?: boolean;
  varian?: Partial<Varian>;
  tutup?: Tutup;
}> = ({x, z, rotY, f, fase = 0, jalan = 0, gamis, baju = 'gamis', tas = false, luar = '#2B2622', dalam = '#EFE3C8', kain = '#EDE2CA', sorban = true, jenggot = false, tangan = {}, genggam = {}, putarTangan = {}, putar = 0, duduk = 0, tunduk = 0, toleh = 0, skala = 1, tinggi = 0, wajah = false, varian, tutup}) => {
  const V = useMemo(() => varianDari(gamis + (dalam ?? ''), varian), [gamis, dalam, varian]);
  const tutupK: Tutup = tutup ?? (sorban ? 'sorban' : 'peci');
  const lb = wajah ? V.badan : 1;
  const KULIT = '#C99468';
  const KULIT2 = '#B7825A';
  const inv = useMemo(() => new THREE.Matrix4().makeRotationY(-rotY), [rotY]);
  const lbR = wajah ? varianDari(gamis + (dalam ?? ''), varian).badan : 1;
  const toLocal = (p: V3) => {
    const v = new THREE.Vector3((p[0] - x) / skala, (p[1] - tinggi) / skala + 0.55 * duduk, (p[2] - z) / skala).applyMatrix4(inv);
    return new THREE.Vector3(v.x / lbR, v.y, v.z / (0.5 + 0.5 * lbR));
  };

  // tiap tokoh punya irama sendiri (tidak bergerak serempak)
  const o = useMemo(() => [...gamis].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0) % 200, [gamis]);
  const fo = f + o;
  const nafas = Math.sin(fo / 26);
  // berdiri: berat badan pindah pelan kiri-kanan, badan atas sedikit miring berlawanan (bukan patung)
  const geserBerat = (1 - jalan) * (Math.sin(fo / 53) * 0.7 + Math.sin(fo / 31) * 0.3);
  // jalan: pinggul miring dan bergeser ke kaki tumpuan; dada sedikit melawan (tidak kaku satu balok)
  const tumpu = Math.sin(fase - 0.6);
  const pinggulMiring = jalan * 0.05 * tumpu;
  const pinggulGeser = jalan * 0.022 * tumpu;
  const miring = -geserBerat * 0.018 - pinggulMiring * 0.45;
  // kepala: gerak kecil sendiri, menoleh-menunduk-memiring (3-6 derajat), sedikit terlambat dari badan
  const kepalaHidup = {
    toleh: (1 - jalan * 0.6) * (Math.sin(fo / 67) * 0.05 + Math.sin(fo / 29) * 0.015),
    tunduk: Math.sin(fo / 43 + 1) * 0.025,
    miring: Math.sin(fo / 59 + 2) * 0.045 + geserBerat * 0.02,
  };
  // gerak dari rekaman: saat jalan pakai klip jalan (mengikuti fase langkah), saat berdiri pakai klip diam (mengikuti waktu)
  const uj = uJalan(fase);
  const ud = uDiam(f);
  const diam = 1 - jalan;
  const bobY = (jalan * ambilS(KLIP.walk.pinggulY, uj) + diam * ambilS(KLIP.idle.pinggulY, ud) * 3) * 1.75 + nafas * 0.002;
  // putaran rekaman = putaran pinggul; bahu berputar berlawanan (pinggul kiri maju -> bahu kanan maju)
  const pinggulPutar = jalan * ambilS(KLIP.walk.putar, uj) * 0.8;
  const bahuPutar = -0.45 * pinggulPutar;
  const puntir = bahuPutar + diam * ambilS(KLIP.idle.putar, ud) * 2 + putar;
  const pg: [number, number, number] = [pinggulPutar - bahuPutar, pinggulMiring - miring + (-geserBerat * 0.018), pinggulGeser];
  const condong = jalan * 0.045 + diam * ambilS(KLIP.idle.condong, ud) * 0.6 + Math.sin(fo / 91) * 0.008 + nafas * 0.004;
  const kepalaRek = {
    toleh: jalan * ambilS(KLIP.walk.toleh, uj) * 0.6 + diam * ambilS(KLIP.idle.toleh, ud) * 0.8,
    tunduk: jalan * ambilS(KLIP.walk.tunduk, uj) * 0.5 + diam * ambilS(KLIP.idle.tunduk, ud) * 0.8,
  };
  // posisi tangan bebas: pergelangan relatif bahu dari rekaman (satuan panjang lengan 0,56 m)
  const tanganRek = (sisi: number) => {
    const w = ambilV(sisi > 0 ? KLIP.walk.tanganKiri : KLIP.walk.tanganKanan, uj);
    const d = ambilV(sisi > 0 ? KLIP.idle.tanganKiri : KLIP.idle.tanganKanan, ud);
    const v = [0, 1, 2].map((k) => (jalan * w[k] + diam * d[k]) * 0.56);
    // diam: tangan sedikit ke depan dan siku agak menekuk, bergerak pelan (tidak lurus seperti tiang)
    v[2] += diam * (0.06 + Math.sin(fo / 41 + sisi) * 0.015);
    v[1] += diam * (0.035 + Math.sin(fo / 37 + sisi * 2) * 0.01);
    // jaga tangan di luar badan berjubah (tidak menembus kain)
    v[0] = sisi * Math.max(0.035, Math.abs(v[0]));
    return v;
  };

  // bahu naik saat menarik napas; bahu yang menahan berat sedikit turun
  const bahu = (sisi: number) => new THREE.Vector3(sisi * 0.2 + geserBerat * 0.012, 1.4 + nafas * 0.004 - sisi * geserBerat * 0.008, 0);
  // ruang badan atas (ikut bergeser, puntir, condong, miring): sasaran tangan dihitung di ruang ini supaya tepat kena
  const badanAtasInv = new THREE.Matrix4()
    .compose(new THREE.Vector3(geserBerat * 0.012, bobY, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(condong, puntir, miring)), new THREE.Vector3(1, 1, 1))
    .invert();
  const lengan = (sisi: number, target?: V3 | null) => {
    const S = bahu(sisi);
    const r = tanganRek(sisi);
    let T = target ? toLocal(target).applyMatrix4(badanAtasInv) : new THREE.Vector3(S.x + r[0], S.y + r[1], r[2] + 0.04);
    const g = (sisi > 0 ? genggam.kiri : genggam.kanan) ?? 0;
    const hint = new THREE.Vector3(sisi * 0.55, -1, -0.45);
    let {E, W} = ik(S, T, 0.29, 0.27, hint);
    if (target && g > 0) {
      // sasaran = titik tengah kepalan (bukan pergelangan): koreksi berulang sampai kepalan tepat di sasaran
      const roll = (sisi > 0 ? putarTangan.kiri : putarTangan.kanan) ?? 0;
      const sk = wajah ? 1.3 : 1;
      const k = Math.min(1, g * 1.5);
      let Tw = T.clone();
      for (let it = 0; it < 4; it++) {
        const dir = W.clone().sub(E).normalize();
        const q = new THREE.Quaternion().setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));
        const kepal = W.clone().add(new THREE.Vector3(0, 0.085 * sk, 0.02 * sk * g).applyQuaternion(q));
        Tw = Tw.add(T.clone().sub(kepal).multiplyScalar(k));
        ({E, W} = ik(S, Tw, 0.29, 0.27, hint));
      }
    }
    // lengan ikut badan (puntir dan condong) hanya untuk posisi bahu; target sudah dalam ruang lokal karakter
    return {S, E, W};
  };
  const kainGamis = <BahanPH nama="rough_linen" warna={false} tint={baju === 'bisht' ? luar : gamis} ulang={[10, 7]} normal={1} sheen={0.25} rough={0.95} />;
  const kainGamisDS = <BahanPH nama="rough_linen" warna={false} tint={baju === 'bisht' ? luar : gamis} ulang={[3, 2]} normal={1} sheen={0.25} rough={0.95} side={THREE.DoubleSide} />;
  const kanan = lengan(-1, tangan.kanan);
  const kiri = lengan(1, tangan.kiri);

  // kaki dari rekaman jalan: maju-mundur diskalakan supaya satu langkah = STEP 0,52 m (kaki tidak meluncur), angkat ±10 cm
  const kaki = (sisi: number) => {
    const fs = fase + (sisi > 0 ? 0 : Math.PI);
    const k = ambilV(sisi > 0 ? KLIP.walk.kakiKiri : KLIP.walk.kakiKanan, uj);
    const zz = jalan * k[2] * 1.18;
    const yy = jalan * k[1] * 1.0;
    return {p: new THREE.Vector3(sisi * 0.1, yy, zz + 0.05), ang: -jalan * Math.cos(fs) * 0.3};
  };
  const kk = kaki(1);
  const kr = kaki(-1);

  const ayunKain = -(1 - jalan) * (Math.sin((fo - 14) / 53) * 0.7 + Math.sin((fo - 9) / 31) * 0.3) * 0.022 - jalan * Math.sin(fase - 0.6) * 0.012;
  const gJubah = useMemo(() => buatJubah(0, Math.PI * 2, 0, fase, jalan, fo, 0, PROFIL, ayunKain, duduk, pg), [fase, jalan, fo, ayunKain, duduk, pg[0], pg[1], pg[2]]);
  const gDepan = useMemo(() => buatJubah(-0.2, 0.4, 0.006, fase, jalan, fo, 0, PROFIL, ayunKain, duduk, pg), [fase, jalan, fo, ayunKain, duduk, pg[0], pg[1], pg[2]]);
  // lis emas keliman: pita tipis yang ikut berubah bentuk bersama jubah (tidak melayang)
  const gLis = useMemo(() => buatJubah(0, Math.PI * 2, 0.004, fase, jalan, fo, 0, [[0.3015, 0.045], [0.2995, 0.075]], ayunKain, duduk, pg), [fase, jalan, fo, ayunKain, duduk, pg[0], pg[1], pg[2]]);
  const gLapis = useMemo(() => {
    if (baju === 'bisht')
      return [
        buatJubah(0.42, Math.PI * 2 - 0.84, 0.016, fase, jalan, fo, 0, PROFIL, ayunKain, duduk, pg),
        buatJubah(0.36, 0.07, 0.019, fase, jalan, fo, 0, PROFIL, ayunKain, duduk, pg),
        buatJubah(Math.PI * 2 - 0.43, 0.07, 0.019, fase, jalan, fo, 0, PROFIL, ayunKain, duduk, pg),
      ];
    if (baju === 'perang') return [buatJubah(0, Math.PI * 2, 0.012, fase, jalan, fo, 0, PROFIL_ZIRAH, ayunKain, duduk, pg)];
    if (baju === 'polos') return [buatJubah(-0.014, 0.028, 0.004, fase, jalan, fo, 0, PROFIL_PLAKET, ayunKain, duduk, pg)];
    return [];
  }, [baju, fase, jalan, fo, ayunKain, duduk, pg[0], pg[1], pg[2]]);
  useEffect(() => () => {
    gJubah.dispose();
    gDepan.dispose();
    gLis.dispose();
    gLapis.forEach((g) => g.dispose());
  }, [gJubah, gDepan, gLis, gLapis]);
  const warnaLengan = baju === 'bisht' ? luar : gamis;

  const hand = (S: {E: THREE.Vector3; W: THREE.Vector3}, sisi: number) => {
    const dir = S.W.clone().sub(S.E).normalize();
    const roll = (sisi > 0 ? putarTangan.kiri : putarTangan.kanan) ?? 0;
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir).multiply(new THREE.Quaternion().setFromAxisAngle(UP, roll));
    const c = (sisi > 0 ? genggam.kiri : genggam.kanan) ?? 0;
    return (
      <group userData={{bagian: 'tangan'}} position={S.W} quaternion={q} scale={wajah ? 1.3 : 1}>
        {/* manset */}
        <mesh position={[0, 0.0, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.062, 0.045, 18]} />
          <meshStandardMaterial color={warnaLengan} roughness={0.85} bumpMap={getTenun()} bumpScale={0.6} />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <torusGeometry args={[0.058, 0.008, 8, 24]} />
          <meshStandardMaterial color="#C9A24A" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* telapak dan jari */}
        <mesh position={[0, 0.06, 0]} scale={[1, 1, 0.55]} castShadow>
          <sphereGeometry args={[0.04, 16, 12]} />
          <meshStandardMaterial color="#FFFFFF" map={getKulitTangan()} roughness={0.68} />
        </mesh>
        {/* jari dua ruas: menekuk ke arah telapak (+z) sebanyak c */}
        {[-0.024, -0.008, 0.008, 0.024].map((fx, i) => {
          const L = 0.05 - Math.abs(fx) * 0.4;
          return (
            <group key={i} position={[fx, 0.09 - Math.abs(fx) * 0.5 - L * 0.3, 0.004]} rotation={[c * 1.45, 0, 0]}>
              <mesh position={[0, L * 0.3, 0]} castShadow>
                <capsuleGeometry args={[0.0078, L * 0.45, 4, 8]} />
                <meshStandardMaterial color="#FFFFFF" map={getKulitTangan()} roughness={0.68} />
              </mesh>
              <group position={[0, L * 0.62, 0]} rotation={[c * 1.35, 0, 0]}>
                <mesh position={[0, L * 0.22, 0]} castShadow>
                  <capsuleGeometry args={[0.0072, L * 0.32, 4, 8]} />
                  <meshStandardMaterial color="#FFFFFF" map={getKulitTangan()} roughness={0.68} />
                </mesh>
              </group>
            </group>
          );
        })}
        <mesh position={[sisi * (0.04 - c * 0.01), 0.075 + c * 0.01, 0.012 + c * 0.014]} rotation={[0.3 + c * 0.7, 0, sisi * (0.9 - c * 0.45)]} castShadow>
          <capsuleGeometry args={[0.009, 0.04, 4, 8]} />
          <meshStandardMaterial color="#FFFFFF" map={getKulitTangan()} roughness={0.68} />
        </mesh>
      </group>
    );
  };

  const berkain = wajah && (tutupK === 'syimagh' || tutupK === 'ghutra' || tutupK === 'helm');
  const lengannya = (S: {S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3}, sisi: number) => (
    <group>
      <LenganKain a={S.S} b={S.E} r1={0.064 * (wajah ? (berkain ? 0.85 : 1.22) : 1)} r2={0.058 * (wajah ? 1.22 : 1)} atas bahan={kainGamisDS} />
      <group userData={{bagian: 'lenganBawah'}}><LenganKain a={S.E} b={S.W} r1={0.058 * (wajah ? 1.22 : 1)} r2={0.074 * (wajah ? 1.22 : 1)} atas={false} bahan={kainGamisDS} /></group>
      {hand(S, sisi)}
    </group>
  );

  const kepalaY = 1.5;
  return (
    <group userData={{tokoh: `${gamis}${dalam}${baju}`}} position={[x, tinggi, z]} rotation={[0, rotY, 0]} scale={[skala * lb, skala, skala * (0.5 + 0.5 * lb)]}>
      <BayangKontak r={0.55} />
      <group position={[0, -0.55 * duduk, 0]}>
      {/* kaki / sandal (tersembunyi di bawah kain saat duduk) */}
      {duduk < 0.4 && [kk, kr].map((k, i) => (
        <group key={i} position={k.p} rotation={[k.ang, 0, 0]}>
          <mesh position={[0, 0.02, 0.04]} scale={[1, 0.5, 2.4]} castShadow>
            <sphereGeometry args={[0.05, 14, 10]} />
            <meshStandardMaterial color="#FFFFFF" map={getKulitTangan()} roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.004, 0.045]} scale={[1.1, 0.35, 2.7]} castShadow>
            <sphereGeometry args={[0.05, 14, 10]} />
            <meshStandardMaterial color="#5B3B22" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* badan atas bergerak (bob, puntir, condong) */}
      <group position={[geserBerat * 0.012, bobY, 0]} rotation={[condong, puntir, miring]}>
        <mesh geometry={gJubah} castShadow receiveShadow>
          <BahanPH nama="rough_linen" warna={false} tint={gamis} ulang={baju === 'kerja' ? [16, 11] : [10, 7]} normal={baju === 'kerja' ? 2 : 1} sheen={baju === 'kerja' ? 0.05 : 0.25} rough={0.95} side={THREE.DoubleSide} />
        </mesh>
        {baju === 'gamis' && (
          <mesh geometry={gDepan}>
            <BahanPH nama="rough_linen" warna={false} tint={dalam} ulang={[3, 7]} normal={0.8} sheen={0.2} rough={0.95} side={THREE.DoubleSide} />
          </mesh>
        )}
        {/* lis keliman: emas untuk gamis/bisht, senada untuk baju polos dan perang */}
        <mesh geometry={gLis}>
          {baju === 'gamis' || baju === 'bisht' ? (
            <meshStandardMaterial color="#C9A24A" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
          ) : (
            <meshStandardMaterial color={gamis} roughness={0.8} side={THREE.DoubleSide} />
          )}
        </mesh>
        {/* lapisan baju: bisht terbuka bertepi emas, zirah rantai, atau plaket kancing */}
        {baju === 'bisht' && (
          <>
            <mesh geometry={gLapis[0]} castShadow>
              <BahanPH nama="rough_linen" warna={false} tint={luar} ulang={[10, 7]} normal={0.8} sheen={0.5} rough={0.8} side={THREE.DoubleSide} />
            </mesh>
            {[1, 2].map((i) => (
              <mesh key={i} geometry={gLapis[i]}>
                <meshStandardMaterial color="#C9A24A" metalness={0.65} roughness={0.3} side={THREE.DoubleSide} />
              </mesh>
            ))}
          </>
        )}
        {baju === 'perang' && (
          <>
            <mesh geometry={gLapis[0]} castShadow>
              <meshStandardMaterial map={getZirah()} bumpMap={getZirah()} bumpScale={2} color="#D8DCE0" metalness={0.75} roughness={0.42} side={THREE.DoubleSide} />
            </mesh>
            {/* pelindung bahu kulit */}
            {[-1, 1].map((sd) => (
              <mesh key={sd} visible={tutupK !== 'helm'} position={[sd * 0.2, 1.39, 0]} rotation={[0, 0, sd * -0.35]} scale={[1.15, 0.6, 1.0]} castShadow>
                <sphereGeometry args={[0.078, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
                <meshStandardMaterial color="#5A3A22" roughness={0.65} />
              </mesh>
            ))}
          </>
        )}
        {baju === 'polos' && (
          <>
            <mesh geometry={gLapis[0]}>
              <meshStandardMaterial color={gamis} roughness={0.9} emissive="#000000" side={THREE.DoubleSide} />
            </mesh>
            {[1.24, 1.31, 1.38].map((yy) => (
              <mesh key={yy} position={[0, yy, 0.152 + (yy - 1.24) * 0.12]}>
                <sphereGeometry args={[0.007, 10, 8]} />
                <meshStandardMaterial color="#D8D0C0" roughness={0.4} />
              </mesh>
            ))}
          </>
        )}
        {tas && (
          <group>
            {/* tali selempang dari bahu kanan ke pinggang kiri */}
            <mesh position={[-0.02, 1.2, 0.0]} rotation={[0, 0, 0.75]} scale={[1, 1, 0.82]}>
              <torusGeometry args={[0.255, 0.009, 6, 40, Math.PI * 0.62]} />
              <meshStandardMaterial color="#6A4A2C" roughness={0.8} />
            </mesh>
            <mesh position={[-0.2, 0.93, 0.13]} rotation={[0, -0.5, 0]} scale={[1, 1.1, 0.55]} castShadow>
              <sphereGeometry args={[0.085, 18, 14]} />
              <meshStandardMaterial color="#9C7A4E" roughness={0.9} bumpMap={getTenun()} bumpScale={2} />
            </mesh>
          </group>
        )}
        {/* sabuk: kulit lebar bergesper untuk perang, kain untuk lainnya */}
        <mesh position={[0, 1.03, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.78, baju === 'perang' ? 1.8 : 1]}>
          <torusGeometry args={[baju === 'perang' ? 0.205 : 0.187, baju === 'kerja' ? 0.014 : 0.03, 12, 40]} />
          <meshStandardMaterial color={baju === 'perang' ? '#4A2E1A' : baju === 'kerja' ? '#9A8460' : '#B88A4A'} roughness={baju === 'kerja' ? 0.95 : 0.6} bumpMap={baju === 'kerja' ? getTenun() : null} bumpScale={2} />
        </mesh>
        {baju === 'kerja' ? null : baju === 'perang' ? (
          <mesh position={[0, 1.03, 0.165]} rotation={[0.15, 0, 0]}>
            <boxGeometry args={[0.06, 0.06, 0.015]} />
            <meshStandardMaterial color="#B8B8B0" metalness={0.8} roughness={0.3} />
          </mesh>
        ) : (
          <mesh position={[0.07, 0.86, 0.14]} rotation={[0.1, 0, 0.12]}>
            <boxGeometry args={[0.07, 0.3, 0.02]} />
            <meshStandardMaterial color="#B88A4A" roughness={0.6} />
          </mesh>
        )}
        {/* bahu */}
        {[-1, 1].map((s) => (
          <mesh key={s} visible={!berkain} position={[s * 0.185, 1.385, 0]} scale={[1, 0.7, 0.9]} castShadow>
            <sphereGeometry args={[0.068, 16, 12]} />
            {kainGamis}
          </mesh>
        ))}
        {lengannya(kanan, -1)}
        {lengannya(kiri, 1)}

        {/* pundak: lereng dari leher ke bahu */}
        <mesh position={[0, 1.415 + nafas * 0.003, -0.01]} scale={[0.2, 0.06, 0.12]} castShadow>
          <sphereGeometry args={[1, 28, 16]} />
          {kainGamis}
        </mesh>
        {/* leher dan kepala */}
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.064, 0.12, 20]} />
          <meshStandardMaterial color={KULIT2} roughness={0.75} />
        </mesh>
        {wajah && <group position={[0, 1.49, 0.005]}><KerahKartun /></group>}
        <mesh position={[0, 1.47, 0.0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
          <torusGeometry args={[0.095, 0.012, 8, 28]} />
          <meshStandardMaterial color="#C9A24A" metalness={0.5} roughness={0.35} />
        </mesh>
        <group userData={{bagian: 'kepala'}} position={[0, kepalaY + 0.03, 0]} rotation={[tunduk + kepalaRek.tunduk + kepalaHidup.tunduk, toleh + kepalaRek.toleh + kepalaHidup.toleh, kepalaHidup.miring]}>
          <group position={[0, wajah ? 0.15 : 0.1, 0.01]} scale={wajah ? [1.5 / lb, 1.5, 1.5 / (0.5 + 0.5 * lb)] : 1}>
            {wajah ? <KepalaKartun f={f} fase={fase} jalan={jalan} v={V} tutup={tutupK} /> : <>
            <mesh geometry={getKepala()} castShadow receiveShadow>
              <meshPhysicalMaterial map={getKulit().map} bumpMap={getKulit().bump} bumpScale={0.6} roughness={0.6} sheen={0.35} sheenRoughness={0.6} sheenColor="#F2B48C" clearcoat={0.08} clearcoatRoughness={0.6} />
            </mesh>
            {!wajah && [-1, 1].map((s) => (
              <group key={s} position={[s * 0.088, -0.012, -0.012]} rotation={[0, s * 0.35, s * 0.08]}>
                <mesh geometry={getTelinga()} scale={[0.014, 0.05, 0.03]} rotation={[0, 0, 0]} castShadow>
                  <meshStandardMaterial color={KULIT2} roughness={0.7} />
                </mesh>
              </group>
            ))}
            {!wajah && <mesh geometry={getRambutG()} castShadow>
              <meshStandardMaterial color="#3E2E22" map={getRambut().map} bumpMap={getRambut().bump} bumpScale={1.5} roughness={0.85} />
            </mesh>}
            {/* helai rambut satu per satu di atas lapisan rambut */}
            {!wajah && <mesh geometry={getHelaiRambut()}>
              <meshStandardMaterial vertexColors roughness={0.55} />
            </mesh>}
            {jenggot && (
              <mesh geometry={getHelaiJenggot()}>
                <meshStandardMaterial vertexColors roughness={0.6} />
              </mesh>
            )}
            {jenggot && (
              <mesh geometry={getJenggot()} castShadow>
                <meshStandardMaterial color="#4A3626" map={getRambut().map} bumpMap={getRambut().bump} bumpScale={3} roughness={0.92} />
              </mesh>
            )}
            </>}
            {(!wajah || tutupK === 'sorban' || tutupK === 'peci') && <group position={[0, wajah ? 0.004 : 0, wajah ? -0.006 : 0]} scale={wajah ? [0.92, 0.8, 0.92] : 1}>{((wajah ? tutupK === 'sorban' : sorban) ? (
              <group position={[0, 0.115, 0]}>
                <mesh scale={[0.122, 0.095, 0.132]}>
                  <sphereGeometry args={[1, 32, 20]} />
                  <meshPhysicalMaterial color={kain} roughness={0.9} bumpMap={getLilit()} bumpScale={1} sheen={0.6} sheenRoughness={0.8} sheenColor="#FFFFFF" />
                </mesh>
                {[0, 1, 2].map((i) => (
                  <mesh key={i} position={[0, -0.022 + i * 0.03, 0]} rotation={[Math.PI / 2 + (i - 1) * 0.12, 0.1 * (i - 1), (i - 1) * 0.1]}>
                    <torusGeometry args={[0.118 - i * 0.012, 0.024, 16, 48]} />
                    <meshPhysicalMaterial color={i % 2 ? '#E4D8BC' : kain} roughness={0.92} bumpMap={getLilit()} bumpScale={1.5} sheen={0.6} sheenRoughness={0.8} sheenColor="#FFFFFF" />
                  </mesh>
                ))}
                <group position={[-0.07, -0.02, -0.1]} rotation={[0.1, 0, Math.sin(f / 19) * 0.06 + jalan * Math.sin(fase) * 0.1]}>
                  <mesh position={[0, -0.14, 0]} scale={[1, 1, 0.45]}>
                    <capsuleGeometry args={[0.036, 0.24, 6, 12]} />
                    <meshStandardMaterial color={kain} roughness={0.92} />
                  </mesh>
                </group>
              </group>
            ) : (
              <group position={[0, 0, -0.004]} rotation={[-0.06, 0, 0]}>
                <mesh position={[0, 0.07, 0]} scale={[0.097, 0.084, 0.109]} castShadow>
                  <cylinderGeometry args={[0.95, 1, 1, 32, 1, true]} />
                  <meshStandardMaterial color="#22222D" roughness={0.8} side={THREE.DoubleSide} bumpMap={getTenun()} bumpScale={0.3} />
                </mesh>
                <mesh position={[0, 0.112, 0]} scale={[0.0925, 0.008, 0.1037]}>
                  <sphereGeometry args={[1, 28, 10]} />
                  <meshStandardMaterial color="#22222D" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.032, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.098, 0.11, 0.098]}>
                  <torusGeometry args={[1, 0.05, 6, 40]} />
                  <meshStandardMaterial color="#C9A24A" metalness={0.5} roughness={0.35} />
                </mesh>
              </group>
            ))}</group>}
          </group>
        </group>
      </group>
      </group>
    </group>
  );
};


/* ------------------------------------------------------------------ benda */

export const Kantong3D: React.FC<{p: V3; s?: number; f: number}> = ({p, s = 1, f}) => (
  <group position={p} scale={s} rotation={[0, 0, Math.sin(f / 9) * 0.04]}>
    <mesh position={[0, -0.07, 0]} scale={[1, 0.88, 1]} castShadow>
      <sphereGeometry args={[0.085, 20, 16]} />
      <meshStandardMaterial color="#B99A62" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0.0, 0]} castShadow>
      <cylinderGeometry args={[0.02, 0.04, 0.05, 14]} />
      <meshStandardMaterial color="#A78850" roughness={0.9} />
    </mesh>
    <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.03, 0.006, 8, 20]} />
      <meshStandardMaterial color="#C9A24A" metalness={0.6} roughness={0.3} />
    </mesh>
    <mesh position={[0, 0.03, 0]} castShadow>
      <coneGeometry args={[0.03, 0.05, 12]} />
      <meshStandardMaterial color="#A78850" roughness={0.9} />
    </mesh>
    <mesh position={[0.02, -0.03, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.016, 0.016, 0.004, 14]} />
      <meshStandardMaterial color="#E0B84A" metalness={0.7} roughness={0.3} />
    </mesh>
  </group>
);

const useTekstur = (buat: (c: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, ulang: [number, number]) =>
  useMemo(() => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    buat(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(ulang[0], ulang[1]);
    t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

export const Lantai: React.FC<{ukuran?: number; y?: number}> = ({ukuran = 80, y = 0}) => {
  void useTekstur;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow>
      <planeGeometry args={[ukuran, ukuran]} />
      <BahanPH nama="sandstone_blocks_08" ulang={[ukuran / 3, ukuran / 3]} tint="#F4E6CC" />
    </mesh>
  );
};

const lengkungMeruncing = (s: THREE.Shape | THREE.Path, cx: number, w: number, y0: number, yPundak: number, yPuncak: number) => {
  s.moveTo(cx - w / 2, y0);
  s.lineTo(cx - w / 2, yPundak);
  s.quadraticCurveTo(cx - w / 2, yPundak + (yPuncak - yPundak) * 0.62, cx, yPuncak);
  s.quadraticCurveTo(cx + w / 2, yPundak + (yPuncak - yPundak) * 0.62, cx + w / 2, yPundak);
  s.lineTo(cx + w / 2, y0);
  s.lineTo(cx - w / 2, y0);
};

export const Masjid3D: React.FC<{lebar?: number; tinggi?: number}> = ({lebar = 16, tinggi = 6.4}) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(lebar, 0);
    s.lineTo(lebar, tinggi);
    s.lineTo(0, tinggi);
    s.lineTo(0, 0);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const h = new THREE.Path();
      lengkungMeruncing(h, ((i + 0.5) * lebar) / n, 2.1, 0.0, 2.5, 4.3);
      s.holes.push(h);
    }
    return new THREE.ExtrudeGeometry(s, {depth: 0.9, bevelEnabled: false});
  }, [lebar, tinggi]);
  useEffect(() => () => geo.dispose(), [geo]);
  const tepi = useMemo(() => {
    const out: JSX.Element[] = [];
    const n = 5;
    for (let i = 0; i < n; i++) {
      const cx = ((i + 0.5) * lebar) / n;
      out.push(
        <mesh key={`t${i}`} position={[cx, 4.55, 0.93]}>
          <boxGeometry args={[2.5, 0.12, 0.06]} />
          <meshStandardMaterial color="#C9A24A" metalness={0.4} roughness={0.4} />
        </mesh>,
      );
      out.push(
        <mesh key={`c${i}`} position={[cx - 1.25, 1.6, 0.95]}>
          <cylinderGeometry args={[0.12, 0.14, 3.2, 14]} />
          <meshStandardMaterial color="#EAD6A8" roughness={0.8} />
        </mesh>,
      );
    }
    for (let i = 0; i < 34; i++) {
      out.push(
        <mesh key={`k${i}`} position={[0.25 + i * (lebar / 33.2), tinggi + 0.16, 0.45]} castShadow>
          <boxGeometry args={[0.36, 0.32, 0.5]} />
          <meshStandardMaterial color="#E6CD9C" roughness={0.9} />
        </mesh>,
      );
    }
    return out;
  }, [lebar, tinggi]);
  const menara = (px: number, key: string) => (
    <group key={key} position={[px, 0, 0.2]}>
      <mesh position={[0, 6.2, 0]} castShadow>
        <cylinderGeometry args={[0.55, 0.7, 12.4, 24]} />
        <BahanPH nama="old_sandstone_02" ulang={[1.5, 5]} tint="#F2E2C4" />
      </mesh>
      {[4.5, 8.2].map((y) => (
        <mesh key={y} position={[0, y, 0]} castShadow>
          <cylinderGeometry args={[0.95, 0.95, 0.22, 24]} />
          <meshStandardMaterial color="#C9A24A" metalness={0.3} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[0, 12.9, 0]} castShadow>
        <cylinderGeometry args={[0.9, 0.7, 0.9, 24]} />
        <meshStandardMaterial color="#E6CF9E" roughness={0.85} />
      </mesh>
      <mesh position={[0, 14.15, 0]} castShadow>
        <sphereGeometry args={[0.75, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#C9A062" metalness={0.35} roughness={0.35} />
      </mesh>
      <mesh position={[0, 15.1, 0]}>
        <sphereGeometry args={[0.09, 10, 8]} />
        <meshStandardMaterial color="#E0B84A" metalness={0.7} roughness={0.3} />
      </mesh>
    </group>
  );
  return (
    <group>
      <mesh geometry={geo} position={[0, 0, 0]} castShadow receiveShadow>
        <BahanPH nama="old_sandstone_02" ulang={[0.4, 0.4]} tint="#F2E2C4" />
      </mesh>
      <mesh position={[lebar / 2, 3.2, -1.4]} receiveShadow>
        <boxGeometry args={[lebar, tinggi, 2]} />
        <meshStandardMaterial color="#3B2716" roughness={1} />
      </mesh>
      {tepi}
      <mesh position={[lebar / 2, tinggi + 0.7, 2.2]} castShadow>
        <cylinderGeometry args={[3.6, 3.9, 1.4, 40]} />
        <BahanPH nama="old_sandstone_02" ulang={[9, 0.6]} tint="#F2E2C4" />
      </mesh>
      <mesh position={[lebar / 2, tinggi + 1.4, 2.2]} castShadow>
        <sphereGeometry args={[3.5, 48, 28, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#C9A062" metalness={0.35} roughness={0.34} />
      </mesh>
      <mesh position={[lebar / 2, tinggi + 5.2, 2.2]} castShadow>
        <cylinderGeometry args={[0.04, 0.05, 1.2, 8]} />
        <meshStandardMaterial color="#E0B84A" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[lebar / 2, tinggi + 5.55, 2.2]} rotation={[0, 0, 0.5]}>
        <torusGeometry args={[0.2, 0.04, 8, 20, Math.PI * 1.5]} />
        <meshStandardMaterial color="#E0B84A" metalness={0.7} roughness={0.3} />
      </mesh>
      {menara(0.2, 'm1')}
      {menara(lebar - 0.2, 'm2')}
      {/* pintu kayu di lengkung tengah */}
      <mesh position={[lebar / 2, 1.7, 0.5]} castShadow>
        <boxGeometry args={[1.9, 3.4, 0.16]} />
        <meshStandardMaterial color="#6B4527" roughness={0.8} />
      </mesh>
      {[-0.45, 0.45].map((dx) => (
        <mesh key={dx} position={[lebar / 2 + dx, 1.7, 0.6]}>
          <boxGeometry args={[0.8, 3.0, 0.04]} />
          <meshStandardMaterial color="#7A5330" roughness={0.75} />
        </mesh>
      ))}
    </group>
  );
};

export const Rumah3D: React.FC<{lebar?: number; dalam?: number; tinggi?: number}> = ({lebar = 6, dalam = 5, tinggi = 3.2}) => {
  const depan = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(lebar, 0);
    s.lineTo(lebar, tinggi);
    s.lineTo(0, tinggi);
    s.lineTo(0, 0);
    const pintu = new THREE.Path();
    lengkungMeruncing(pintu, 1.4, 1.1, 0, 1.7, 2.35);
    s.holes.push(pintu);
    [3.4, 4.8].forEach((cx) => {
      const j = new THREE.Path();
      lengkungMeruncing(j, cx, 0.8, 1.2, 1.9, 2.4);
      s.holes.push(j);
    });
    return new THREE.ExtrudeGeometry(s, {depth: 0.35, bevelEnabled: false});
  }, [lebar, tinggi]);
  useEffect(() => () => depan.dispose(), [depan]);
  const c = '#B8905F';
  return (
    <group>
      <mesh geometry={depan} castShadow receiveShadow>
        <BahanPH nama="sandstone_blocks_04" ulang={[0.4, 0.4]} />
      </mesh>
      <mesh position={[lebar / 2, tinggi / 2, -dalam]} castShadow receiveShadow>
        <boxGeometry args={[lebar, tinggi, 0.35]} />
        <BahanPH nama="sandstone_blocks_04" ulang={[2.4, 1.3]} />
      </mesh>
      <mesh position={[0.17, tinggi / 2, -dalam / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.35, tinggi, dalam]} />
        <BahanPH nama="sandstone_blocks_04" ulang={[2, 1.3]} />
      </mesh>
      <mesh position={[lebar - 0.17, tinggi / 2, -dalam / 2]} castShadow receiveShadow>
        <boxGeometry args={[0.35, tinggi, dalam]} />
        <BahanPH nama="sandstone_blocks_04" ulang={[2, 1.3]} />
      </mesh>
      <mesh position={[lebar / 2, tinggi + 0.12, -dalam / 2]} castShadow>
        <boxGeometry args={[lebar + 0.4, 0.24, dalam + 0.4]} />
        <meshStandardMaterial color="#8A6A44" roughness={0.95} />
      </mesh>
      <mesh position={[lebar / 2, 1.0, -dalam / 2 + 0.02]}>
        <boxGeometry args={[lebar - 0.5, 2, dalam - 0.5]} />
        <meshStandardMaterial color="#2C1B0E" roughness={1} />
      </mesh>
      {[3.4, 4.8].map((cx) => (
        <KisiRapat3D key={cx} p={[cx, 1.6, 0.22]} w={0.8} h={0.78} />
      ))}
      {/* daun pintu berukir, terbuka ke luar menempel dinding */}
      <DaunPintu3D p={[0.86, 0, 0.38]} w={0.53} h={1.68} buka={-2.88} />
      <DaunPintu3D p={[1.94, 0, 0.38]} w={0.53} h={1.68} buka={-0.26 + Math.PI} />
      {/* ambang atas kayu */}
      <mesh position={[1.4, 1.74, 0.36]} castShadow>
        <boxGeometry args={[1.25, 0.08, 0.06]} />
        <meshStandardMaterial color="#5B3B22" roughness={0.8} />
      </mesh>
      <mesh position={[1.4, 0.04, 0.5]}>
        <boxGeometry args={[1.6, 0.08, 0.8]} />
        <meshStandardMaterial color="#B9A27A" roughness={0.95} />
      </mesh>
    </group>
  );
};

export const Palem3D: React.FC<{p: V3; s?: number; f: number; seed?: number}> = ({p, s = 1, f, seed = 1}) => {
  const batang = useMemo(() => {
    const r = rng(seed * 7);
    const pts = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3(Math.sin(i * 0.7 + seed) * 0.12 * i, i * 1.2, Math.cos(i * 0.5) * 0.08 * i));
    const cur = new THREE.CatmullRomCurve3(pts);
    return {g: new THREE.TubeGeometry(cur, 20, 0.16, 10, false), top: cur.getPoint(1), r: r()};
  }, [seed]);
  const daun = useMemo(() => {
    const N = 14;
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const zc = 3.4 * u;
      const yc = 1.3 * u - 1.9 * u * u;
      const w = 0.55 * Math.sin(Math.PI * Math.pow(u, 0.65)) + 0.02;
      pos.push(-w, yc + w * 0.35, zc, w, yc + w * 0.35, zc);
      pos.push(0, yc, zc);
    }
    for (let i = 0; i < N; i++) {
      const a = i * 3, b = (i + 1) * 3;
      idx.push(a, b, a + 2, a + 2, b, b + 2, a + 2, b + 2, a + 1, a + 1, b + 2, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group position={p} scale={s}>
      <mesh geometry={batang.g} castShadow receiveShadow>
        <meshStandardMaterial color="#7A5733" roughness={0.95} />
      </mesh>
      <group position={batang.top}>
        {Array.from({length: 11}, (_, k) => (
          <group key={k} rotation={[0, (k / 11) * Math.PI * 2 + seed, 0]}>
            <group rotation={[-0.25 + Math.sin(f / 26 + k + seed) * 0.05 + (k % 3) * 0.08, 0, 0]}>
              <mesh geometry={daun} castShadow>
                <meshStandardMaterial color={k % 2 ? '#4F6B3A' : '#3E5A30'} roughness={0.85} side={THREE.DoubleSide} />
              </mesh>
            </group>
          </group>
        ))}
        <mesh position={[0, 0.05, 0]}>
          <sphereGeometry args={[0.2, 12, 10]} />
          <meshStandardMaterial color="#6B4A2A" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
};

export const Lentera3D: React.FC<{p: V3; f: number}> = ({p, f}) => (
  <group position={p}>
    <mesh position={[0, 1.1, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.05, 2.2, 10]} />
      <meshStandardMaterial color="#3A2614" roughness={0.8} />
    </mesh>
    <mesh position={[0, 2.3, 0]}>
      <boxGeometry args={[0.22, 0.32, 0.22]} />
      <meshStandardMaterial color="#FFE9B0" emissive="#FFC766" emissiveIntensity={1.4 + Math.sin(f / 6) * 0.25} />
    </mesh>
    <pointLight position={[0, 2.3, 0]} color="#FFC766" intensity={6} distance={5} decay={2} />
    <Pendar p={[0, 2.3, 0]} s={0.9} opa={0.45} />
  </group>
);

export const Kambing3D: React.FC<{p: V3; rotY: number; f: number}> = ({p, rotY, f}) => (
  <group position={p} rotation={[0, rotY, 0]}>
    <mesh position={[0, 0.5, 0]} scale={[0.3, 0.26, 0.55]} castShadow>
      <sphereGeometry args={[1, 18, 14]} />
      <meshStandardMaterial color="#EDE3D0" roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.72, 0.5]} rotation={[0.5 + Math.sin(f / 18) * 0.15, 0, 0]} castShadow>
      <capsuleGeometry args={[0.07, 0.25, 4, 10]} />
      <meshStandardMaterial color="#EDE3D0" roughness={0.95} />
    </mesh>
    <mesh position={[0, 0.78, 0.68]} scale={[0.1, 0.1, 0.14]} castShadow>
      <sphereGeometry args={[1, 12, 10]} />
      <meshStandardMaterial color="#D9CDB4" roughness={0.95} />
    </mesh>
    {[[-0.12, 0.34], [0.12, 0.34], [-0.12, -0.34], [0.12, -0.34]].map(([lx, lz], i) => (
      <mesh key={i} position={[lx, 0.2, lz]} castShadow>
        <cylinderGeometry args={[0.025, 0.02, 0.4, 8]} />
        <meshStandardMaterial color="#8C6B4B" roughness={0.9} />
      </mesh>
    ))}
  </group>
);

export const AirMancur3D: React.FC<{p: V3; f: number}> = ({p, f}) => (
  <group position={p}>
    <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[1.3, 1.4, 0.4, 36]} />
      <meshStandardMaterial color="#C9A062" roughness={0.7} />
    </mesh>
    <mesh position={[0, 0.38, 0]}>
      <cylinderGeometry args={[1.12, 1.12, 0.05, 36]} />
      <meshStandardMaterial color="#7FA9BC" roughness={0.15} metalness={0.2} />
    </mesh>
    {[0, 1, 2].map((k) => {
      const u = (f / 40 + k / 3) % 1;
      return (
        <mesh key={k} position={[0, 0.41, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.2 + u * 0.8, 0.24 + u * 0.8, 40]} />
          <meshBasicMaterial color="#FFFFFF" transparent opacity={0.6 * (1 - u)} />
        </mesh>
      );
    })}
  </group>
);

/* ------------------------------------------------------------------ ruang dalam */

export const Ruang3D: React.FC<{f: number}> = ({f}) => {
  const karpet = useTekstur(
    (c, w, h) => {
      c.fillStyle = '#7A1F2B';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#D9B15A';
      c.lineWidth = 10;
      c.strokeRect(30, 30, w - 60, h - 60);
      c.lineWidth = 4;
      c.strokeRect(54, 54, w - 108, h - 108);
      c.fillStyle = 'rgba(217,177,90,0.55)';
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          const cx = 120 + i * 54 * 1.6 + (j % 2) * 20;
          const cy = 120 + j * 54 * 1.6;
          if (cx > w - 100 || cy > h - 100) continue;
          c.beginPath();
          c.moveTo(cx, cy - 18);
          c.lineTo(cx + 14, cy);
          c.lineTo(cx, cy + 18);
          c.lineTo(cx - 14, cy);
          c.closePath();
          c.fill();
        }
      const r = rng(5);
      for (let k = 0; k < 4000; k++) {
        c.fillStyle = `rgba(${r() > 0.5 ? '255,220,200' : '40,0,10'},${0.03 + r() * 0.05})`;
        c.fillRect(r() * w, r() * h, 2, 2);
      }
    },
    512,
    512,
    [1, 1],
  );
  const lantaiKayu = useTekstur(
    (c, w, h) => {
      const r = rng(3);
      for (let i = 0; i < 8; i++) {
        const v = 0.85 + r() * 0.25;
        c.fillStyle = `rgb(${Math.round(120 * v)},${Math.round(82 * v)},${Math.round(50 * v)})`;
        c.fillRect(0, (i * h) / 8, w, h / 8);
        c.fillStyle = 'rgba(0,0,0,0.35)';
        c.fillRect(0, (i * h) / 8, w, 3);
      }
    },
    512,
    512,
    [3, 3],
  );
  const dinding = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-3.4, 0);
    s.lineTo(3.4, 0);
    s.lineTo(3.4, 3.6);
    s.lineTo(-3.4, 3.6);
    s.lineTo(-3.4, 0);
    const j = new THREE.Path();
    lengkungMeruncing(j, 1.6, 1.3, 1.1, 2.3, 3.1);
    s.holes.push(j);
    return new THREE.ExtrudeGeometry(s, {depth: 0.3, bevelEnabled: false});
  }, []);
  useEffect(() => () => dinding.dispose(), [dinding]);
  const buku = useMemo(() => {
    const r = rng(9);
    const out: JSX.Element[] = [];
    const warna = ['#6B2A2A', '#2E4A5A', '#7A6A2E', '#3E5A3A', '#5A3A6A', '#8A5A2E'];
    for (let rak = 0; rak < 4; rak++) {
      let x = -0.85;
      for (let i = 0; i < 14; i++) {
        const w = 0.06 + r() * 0.05;
        const h = 0.26 + r() * 0.14;
        out.push(
          <mesh key={`${rak}-${i}`} position={[x + w / 2, 0.75 + rak * 0.55 + h / 2 - 0.02, 0.0]} castShadow>
            <boxGeometry args={[w, h, 0.28]} />
            <meshStandardMaterial color={warna[Math.floor(r() * warna.length)]} roughness={0.8} />
          </mesh>,
        );
        x += w + 0.008;
      }
    }
    return out;
  }, []);
  return (
    <group>
      {/* lantai kayu sedikit di bawah karpet supaya tidak tembus (efek lensa memakai kedalaman yang kurang teliti) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[7, 7]} />
        <meshStandardMaterial map={lantaiKayu} roughness={0.7} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0.4]} receiveShadow>
        <planeGeometry args={[3.6, 3.0]} />
        {/* polygonOffset: karpet selalu di atas lantai kayu (mencegah lantai tembus sekejap saat kamera bergoyang) */}
        <meshStandardMaterial map={karpet} roughness={0.95} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      {/* dinding belakang berjendela lengkung */}
      <group position={[0, 0, -2.6]}>
        <mesh geometry={dinding} castShadow receiveShadow>
          <meshStandardMaterial color="#8F7253" roughness={0.95} />
        </mesh>
        <mesh position={[1.6, 2.2, 0.2]}>
          <planeGeometry args={[2.2, 3.4]} />
          <meshBasicMaterial color="#FFE7B0" />
        </mesh>
      </group>
      <mesh position={[-3.4, 1.8, -0.2]} rotation={[0, Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6.4, 3.6]} />
        <meshStandardMaterial color="#7C6247" roughness={0.95} />
      </mesh>
      <mesh position={[3.4, 1.8, -0.2]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[6.4, 3.6]} />
        <meshStandardMaterial color="#7C6247" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.6, -0.2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7, 6.4]} />
        <meshStandardMaterial color="#4B3523" roughness={1} />
      </mesh>
      {/* rak kitab */}
      <group position={[-2.55, 0, -2.25]}>
        <mesh position={[0, 1.3, -0.06]} castShadow receiveShadow>
          <boxGeometry args={[1.9, 2.6, 0.12]} />
          <meshStandardMaterial color="#4B3018" roughness={0.85} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i} position={[0, 0.5 + i * 0.55, 0.06]} castShadow>
            <boxGeometry args={[1.9, 0.04, 0.34]} />
            <meshStandardMaterial color="#5E3F20" roughness={0.85} />
          </mesh>
        ))}
        {buku}
      </group>
      {/* meja rendah dan kitab terbuka */}
      <group position={[-1.35, 0, -1.2]}>
        <mesh position={[0, 0.28, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.06, 0.6]} />
          <meshStandardMaterial color="#6B4527" roughness={0.75} />
        </mesh>
        {[[-0.42, -0.24], [0.42, -0.24], [-0.42, 0.24], [0.42, 0.24]].map(([a, b], i) => (
          <mesh key={i} position={[a, 0.13, b]} castShadow>
            <boxGeometry args={[0.05, 0.26, 0.05]} />
            <meshStandardMaterial color="#5B3B22" roughness={0.8} />
          </mesh>
        ))}
        <mesh position={[-0.1, 0.33, 0]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.28, 0.035, 0.2]} />
          <meshStandardMaterial color="#E9DDBE" roughness={0.9} />
        </mesh>
        <mesh position={[0.18, 0.33, 0.02]} rotation={[0, 0.2, 0]} castShadow>
          <boxGeometry args={[0.28, 0.035, 0.2]} />
          <meshStandardMaterial color="#E9DDBE" roughness={0.9} />
        </mesh>
      </group>
      {/* lampu gantung */}
      <group position={[0.2, 0, -0.9]}>
        <mesh position={[0, 3.05, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.1, 6]} />
          <meshStandardMaterial color="#2A1A0A" />
        </mesh>
        <mesh position={[0, 2.38, 0]} castShadow>
          <sphereGeometry args={[0.17, 20, 14]} />
          <meshStandardMaterial color="#FFE9B0" emissive="#FFC766" emissiveIntensity={1.6 + Math.sin(f / 9) * 0.2} />
        </mesh>
        <Pendar p={[0, 2.38, 0]} s={1.5 + Math.sin(f / 9) * 0.05} opa={0.7} />
        <mesh position={[0, 2.55, 0]} castShadow>
          <coneGeometry args={[0.24, 0.16, 20]} />
          <meshStandardMaterial color="#8A6A2E" metalness={0.5} roughness={0.4} />
        </mesh>
        <pointLight position={[0, 2.3, 0]} color="#FFB454" intensity={9} distance={6} decay={2} />
      </group>
      {/* sinar dari jendela */}
      <spotLight position={[1.8, 3.3, -3.1]} color="#FFE2A8" intensity={110} angle={0.5} penumbra={0.5} distance={14} decay={1.6} castShadow shadow-mapSize={[1024, 1024]} />
      <mesh position={[1.6, 1.8, -0.9]} rotation={[0.38, 0, 0]}>
        <coneGeometry args={[1.5, 4.2, 24, 1, true]} />
        <meshBasicMaterial color="#FFE2A8" transparent opacity={0.06} depthWrite={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
};
