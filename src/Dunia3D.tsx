import {BahanPH} from './PolyHaven';
import MOCAP from './gerak-mocap.json';
import {Batu, BatuPasir, fbm, getRambut, getLilit, BayangKontak, DaunPintu3D, KisiRapat3D, Pendar, getTenun} from './Detail3D';
import React, {useEffect, useMemo} from 'react';
import * as THREE from 'three';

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
  [0.32, 0.04],
  [0.305, 0.18],
  [0.28, 0.4],
  [0.245, 0.64],
  [0.21, 0.9],
  [0.185, 1.06],
  [0.19, 1.2],
  [0.215, 1.33],
  [0.225, 1.41],
  [0.17, 1.46],
  [0.085, 1.49],
];

const buatJubah = (phiStart: number, phiLen: number, inflate: number, fase: number, jalan: number, f: number, tebal: number, prof: [number, number][] = PROFIL) => {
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
    z += sisi * stride * Math.sin(fase) * w * 0.85;
    y += Math.abs(sisi) * Math.max(0, Math.cos(fase + (sisi > 0 ? 0 : Math.PI))) * 0.02 * jalan * w;
    z += 0.012 * Math.sin(Math.atan2(x, z) * 3 + f * 0.13) * w;
    // lipatan kain: makin dalam ke arah keliman, mengerut di sabuk, halus di dada
    const th = Math.atan2(z, x);
    const dalamLipat = y < 1.02 ? 0.045 * Math.pow(Math.max(0, 1 - y / 1.02), 0.6) + 0.004 : 0.006 * sm(y, 1.08, 1.2) * (1 - sm(y, 1.36, 1.44));
    const lipat = 1 + dalamLipat * (0.6 * Math.sin(7 * th + 0.5 + jalan * Math.sin(fase) * 0.3) + 0.4 * Math.sin(13 * th + 1.3));
    x *= lipat;
    z *= lipat;
    if (y < 0.07) y += 0.01 * Math.sin(9 * th + 0.7) * (1 - y / 0.07);
    x += 0.008 * Math.sin(f * 0.07 + y * 4) * w;
    pos.setXYZ(i, x, y, z * (1 + tebal));
  }
  g.computeVertexNormals();
  return g;
};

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
  sz -= 0.05 * depan * ss(0.2, 0.7, Math.abs(x));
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
  pz += 0.03 * muka * pipi;
  px += Math.sign(x) * 0.03 * pipi * muka;
  // pipi bawah sedikit cekung, garis rahang tegas
  px -= Math.sign(x) * 0.025 * g2(Math.abs(x) - 0.62, y + 0.45, 0.14, 0.12) * muka;
  px += Math.sign(x) * 0.04 * g2(Math.abs(x) - 0.62, y + 0.72, 0.18, 0.1) * ss(-0.5, 0.2, z);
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
  dalam?: string;
  kain?: string;
  sorban?: boolean;
  jenggot?: boolean;
  tangan?: Tangan;
  tunduk?: number;
  toleh?: number;
  skala?: number;
  tinggi?: number;
}> = ({x, z, rotY, f, fase = 0, jalan = 0, gamis, dalam = '#EFE3C8', kain = '#EDE2CA', sorban = true, jenggot = false, tangan = {}, tunduk = 0, toleh = 0, skala = 1, tinggi = 0}) => {
  const KULIT = '#C99468';
  const KULIT2 = '#B7825A';
  const inv = useMemo(() => new THREE.Matrix4().makeRotationY(-rotY), [rotY]);
  const toLocal = (p: V3) => new THREE.Vector3((p[0] - x) / skala, (p[1] - tinggi) / skala, (p[2] - z) / skala).applyMatrix4(inv);

  const nafas = Math.sin(f / 26);
  // gerak dari rekaman: saat jalan pakai klip jalan (mengikuti fase langkah), saat berdiri pakai klip diam (mengikuti waktu)
  const uj = uJalan(fase);
  const ud = uDiam(f);
  const diam = 1 - jalan;
  const bobY = (jalan * ambilS(KLIP.walk.pinggulY, uj) + diam * ambilS(KLIP.idle.pinggulY, ud) * 3) * 1.75 + nafas * 0.002;
  const puntir = jalan * ambilS(KLIP.walk.putar, uj) * 0.8 + diam * ambilS(KLIP.idle.putar, ud) * 2;
  const condong = jalan * 0.045 + diam * ambilS(KLIP.idle.condong, ud) * 0.6 + Math.sin(f / 91) * 0.004;
  const kepalaRek = {
    toleh: jalan * ambilS(KLIP.walk.toleh, uj) * 0.6 + diam * ambilS(KLIP.idle.toleh, ud) * 0.8,
    tunduk: jalan * ambilS(KLIP.walk.tunduk, uj) * 0.5 + diam * ambilS(KLIP.idle.tunduk, ud) * 0.8,
  };
  // posisi tangan bebas: pergelangan relatif bahu dari rekaman (satuan panjang lengan 0,56 m)
  const tanganRek = (sisi: number) => {
    const w = ambilV(sisi > 0 ? KLIP.walk.tanganKiri : KLIP.walk.tanganKanan, uj);
    const d = ambilV(sisi > 0 ? KLIP.idle.tanganKiri : KLIP.idle.tanganKanan, ud);
    const v = [0, 1, 2].map((k) => (jalan * w[k] + diam * d[k]) * 0.56);
    // jaga tangan di luar badan berjubah (tidak menembus kain)
    v[0] = sisi * Math.max(0.035, Math.abs(v[0]));
    return v;
  };

  const bahu = (sisi: number) => new THREE.Vector3(sisi * 0.2, 1.4 + nafas * 0.002, 0);
  const lengan = (sisi: number, target?: V3 | null) => {
    const S = bahu(sisi);
    const r = tanganRek(sisi);
    const T = target ? toLocal(target) : new THREE.Vector3(S.x + r[0], S.y + r[1], r[2] + 0.04);
    const hint = new THREE.Vector3(sisi * 0.55, -1, -0.45);
    const {E, W} = ik(S, T, 0.29, 0.27, hint);
    // lengan ikut badan (puntir dan condong) hanya untuk posisi bahu; target sudah dalam ruang lokal karakter
    return {S, E, W};
  };
  const kainGamis = <BahanPH nama="rough_linen" warna={false} tint={gamis} ulang={[10, 7]} normal={1} sheen={0.25} rough={0.95} />;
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

  const gJubah = useMemo(() => buatJubah(0, Math.PI * 2, 0, fase, jalan, f, 0), [fase, jalan, f]);
  const gDepan = useMemo(() => buatJubah(-0.2, 0.4, 0.006, fase, jalan, f, 0), [fase, jalan, f]);
  // lis emas keliman: pita tipis yang ikut berubah bentuk bersama jubah (tidak melayang)
  const gLis = useMemo(() => buatJubah(0, Math.PI * 2, 0.004, fase, jalan, f, 0, [[0.3235, 0.045], [0.3215, 0.075]]), [fase, jalan, f]);
  useEffect(() => () => {
    gJubah.dispose();
    gDepan.dispose();
    gLis.dispose();
  }, [gJubah, gDepan, gLis]);

  const hand = (S: {E: THREE.Vector3; W: THREE.Vector3}, sisi: number) => {
    const dir = S.W.clone().sub(S.E).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    return (
      <group position={S.W} quaternion={q}>
        {/* manset */}
        <mesh position={[0, 0.0, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.062, 0.045, 18]} />
          <meshStandardMaterial color={gamis} roughness={0.85} bumpMap={getTenun()} bumpScale={0.6} />
        </mesh>
        <mesh position={[0, -0.02, 0]}>
          <torusGeometry args={[0.058, 0.008, 8, 24]} />
          <meshStandardMaterial color="#C9A24A" metalness={0.5} roughness={0.35} />
        </mesh>
        {/* telapak dan jari */}
        <mesh position={[0, 0.06, 0]} scale={[1, 1, 0.55]} castShadow>
          <sphereGeometry args={[0.04, 16, 12]} />
          <meshStandardMaterial color={KULIT} roughness={0.7} />
        </mesh>
        {[-0.024, -0.008, 0.008, 0.024].map((fx, i) => (
          <mesh key={i} position={[fx, 0.115 - Math.abs(fx) * 0.5, 0.004]} castShadow>
            <capsuleGeometry args={[0.0075, 0.05 - Math.abs(fx) * 0.4, 4, 8]} />
            <meshStandardMaterial color={KULIT} roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[sisi * 0.04, 0.075, 0.012]} rotation={[0.3, 0, sisi * 0.9]} castShadow>
          <capsuleGeometry args={[0.009, 0.04, 4, 8]} />
          <meshStandardMaterial color={KULIT} roughness={0.7} />
        </mesh>
      </group>
    );
  };

  const lengannya = (S: {S: THREE.Vector3; E: THREE.Vector3; W: THREE.Vector3}, sisi: number) => (
    <group>
      <Ruas a={S.S} b={S.E} r1={0.062} r2={0.056} color={gamis} bahan={kainGamis} />
      <Ruas a={S.E} b={S.W} r1={0.056} r2={0.074} color={gamis} bahan={kainGamis} />
      {hand(S, sisi)}
    </group>
  );

  const kepalaY = 1.5;
  return (
    <group position={[x, tinggi, z]} rotation={[0, rotY, 0]} scale={skala}>
      <BayangKontak r={0.55} />
      {/* kaki / sandal */}
      {[kk, kr].map((k, i) => (
        <group key={i} position={k.p} rotation={[k.ang, 0, 0]}>
          <mesh position={[0, 0.02, 0.04]} scale={[1, 0.5, 2.4]} castShadow>
            <sphereGeometry args={[0.05, 14, 10]} />
            <meshStandardMaterial color={KULIT} roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.004, 0.045]} scale={[1.1, 0.35, 2.7]} castShadow>
            <sphereGeometry args={[0.05, 14, 10]} />
            <meshStandardMaterial color="#5B3B22" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* badan atas bergerak (bob, puntir, condong) */}
      <group position={[0, bobY, 0]} rotation={[condong, puntir, 0]}>
        <mesh geometry={gJubah} castShadow receiveShadow>
          <BahanPH nama="rough_linen" warna={false} tint={gamis} ulang={[10, 7]} normal={1} sheen={0.25} rough={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={gDepan}>
          <BahanPH nama="rough_linen" warna={false} tint={dalam} ulang={[3, 7]} normal={0.8} sheen={0.2} rough={0.95} side={THREE.DoubleSide} />
        </mesh>
        {/* lis emas hem dan leher */}
        <mesh geometry={gLis}>
          <meshStandardMaterial color="#C9A24A" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
        {/* sabuk */}
        <mesh position={[0, 1.03, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.78, 1]}>
          <torusGeometry args={[0.187, 0.03, 12, 40]} />
          <meshStandardMaterial color="#B88A4A" roughness={0.6} />
        </mesh>
        <mesh position={[0.07, 0.86, 0.14]} rotation={[0.1, 0, 0.12]}>
          <boxGeometry args={[0.07, 0.3, 0.02]} />
          <meshStandardMaterial color="#B88A4A" roughness={0.6} />
        </mesh>
        {/* bahu */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.185, 1.385, 0]} scale={[1, 0.7, 0.9]} castShadow>
            <sphereGeometry args={[0.068, 16, 12]} />
            {kainGamis}
          </mesh>
        ))}
        {lengannya(kanan, -1)}
        {lengannya(kiri, 1)}

        {/* leher dan kepala */}
        <mesh position={[0, 1.5, 0]} castShadow>
          <cylinderGeometry args={[0.052, 0.064, 0.12, 20]} />
          <meshStandardMaterial color={KULIT2} roughness={0.75} />
        </mesh>
        <mesh position={[0, 1.47, 0.0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.8, 1]}>
          <torusGeometry args={[0.095, 0.012, 8, 28]} />
          <meshStandardMaterial color="#C9A24A" metalness={0.5} roughness={0.35} />
        </mesh>
        <group position={[0, kepalaY + 0.03, 0]} rotation={[tunduk + kepalaRek.tunduk, toleh + kepalaRek.toleh, 0]}>
          <group position={[0, 0.1, 0.01]}>
            <mesh geometry={getKepala()} castShadow receiveShadow>
              <meshPhysicalMaterial vertexColors roughness={0.62} sheen={0.35} sheenRoughness={0.6} sheenColor="#F2B48C" clearcoat={0.08} clearcoatRoughness={0.6} />
            </mesh>
            {[-1, 1].map((s) => (
              <group key={s} position={[s * 0.088, -0.012, -0.012]} rotation={[0, s * 0.35, s * 0.08]}>
                <mesh geometry={getTelinga()} scale={[0.014, 0.05, 0.03]} rotation={[0, 0, 0]} castShadow>
                  <meshStandardMaterial color={KULIT2} roughness={0.7} />
                </mesh>
              </group>
            ))}
            <mesh geometry={getRambutG()} castShadow>
              <meshStandardMaterial color="#3E2E22" map={getRambut().map} bumpMap={getRambut().bump} bumpScale={1.5} roughness={0.85} />
            </mesh>
            {jenggot && (
              <mesh geometry={getJenggot()} castShadow>
                <meshStandardMaterial color="#4A3626" map={getRambut().map} bumpMap={getRambut().bump} bumpScale={3} roughness={0.92} />
              </mesh>
            )}
            {sorban ? (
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
            )}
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
