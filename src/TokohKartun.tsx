// Kepala tokoh gaya kartun 3D berwajah (pilihan pemilik, 26 Des 2026; contoh: pria bersyimagh merah-putih dan agal hitam).
// Dibangun bertahap dari bagian-bagian: bentuk kepala bulat berpipi penuh, mata besar berkelopak, alis melengkung,
// hidung bulat besar, senyum dengan gigi atas, kumis tebal menyambung ke jenggot pendek di garis rahang,
// syimagh dengan pinggiran terlipat yang membingkai wajah dan jatuh lurus ke bahu, agal dua lingkar.
// Hanya untuk manusia biasa. Nabi ﷺ dan malaikat tetap sosok cahaya.
// Satuan meter, titik pusat = pusat kepala. x kanan tokoh, y atas, z depan.
import React from 'react';
import * as THREE from 'three';

const g2 = (a: number, b: number, sa: number, sb: number) => Math.exp(-(a * a) / (2 * sa * sa) - (b * b) / (2 * sb * sb));
const ss = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ---------------- variasi tokoh ---------------- */
// Bentuk muka dan badan berbeda tiap tokoh. Bawaan diturunkan dari "benih" (mis. warna gamis), bisa ditimpa per tokoh.
export type Jenggot = 'pendek' | 'lebat' | 'dagu' | 'tipis' | 'tanpa';
export type Varian = {
  lebar: number; // lebar muka 0,9–1,12
  pipi: number; // kepenuhan pipi 0,4–1,6
  rahang: number; // rahang persegi (1) atau lancip (0)
  hidung: number; // ukuran hidung 0,8–1,3
  mata: number; // ukuran mata 0,85–1,15
  alis: number; // tebal alis 0,7–1,3
  jenggot: Jenggot;
  kumis: boolean;
  senyum: 'lebar' | 'tipis';
  kulit: string;
  bulu: string; // warna rambut, alis, jenggot (uban untuk orang tua)
  badan: number; // lebar badan 0,92–1,15
  ekspresi: 'senang' | 'tegang';
};
const KULIT_PILIHAN = ['#D29A6E', '#C58A5E', '#B97A50', '#DDAA80', '#A86C45', '#CF9468'];
const BULU_PILIHAN = ['#1F1712', '#2A1D14', '#1A1410', '#3A2A1E', '#24201C'];
const JENGGOT_PILIHAN: Jenggot[] = ['pendek', 'lebat', 'pendek', 'dagu', 'tipis', 'lebat'];
export const varianDari = (benih: string, timpa: Partial<Varian> = {}): Varian => {
  let h = 2166136261;
  for (const ch of benih) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  let s = (h >>> 0) % 2147483646 + 1;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const v: Varian = {
    lebar: 0.92 + r() * 0.18,
    pipi: 0.5 + r() * 1.0,
    rahang: r(),
    hidung: 0.85 + r() * 0.4,
    mata: 0.9 + r() * 0.2,
    alis: 0.8 + r() * 0.45,
    jenggot: JENGGOT_PILIHAN[Math.floor(r() * JENGGOT_PILIHAN.length)],
    kumis: r() > 0.12,
    senyum: r() > 0.45 ? 'lebar' : 'tipis',
    kulit: KULIT_PILIHAN[Math.floor(r() * KULIT_PILIHAN.length)],
    bulu: r() > 0.82 ? '#9C968E' : BULU_PILIHAN[Math.floor(r() * BULU_PILIHAN.length)],
    badan: 0.94 + r() * 0.18,
    ekspresi: 'senang',
  };
  return {...v, ...timpa};
};

/* ---------------- bentuk kepala ---------------- */
const R = {x: 0.098, y: 0.121, z: 0.1};
type Bentuk = {lebar: number; pipi: number; rahang: number};
// titik bola satuan -> permukaan kepala kartun
const pahatKartun = (x: number, y: number, z: number, b: Bentuk): [number, number, number] => {
  const depan = ss(0.1, 0.65, z);
  // pipi penuh di bawah mata, rahang membulat ke dagu (rahang persegi = lebih sedikit menyempit)
  let sx = b.lebar * (1 + 0.07 * b.pipi * g2(y + 0.3, 0, 0.28, 1));
  const u = Math.max(0, -y - 0.55) / 0.45;
  sx *= 1 - (0.3 - 0.16 * b.rahang) * u * u;
  let px = x * sx * R.x;
  const py = y * R.y;
  let pz = z * (1 - 0.1 * u * u) * R.z;
  // muka sedikit lebih datar dari bola
  pz -= 0.004 * depan * ss(0.3, 0.8, Math.abs(x));
  // pipi menonjol saat tersenyum
  const pipi = g2(Math.abs(x) - 0.45, y + 0.28, 0.17, 0.14) * depan;
  pz += 0.011 * b.pipi * pipi;
  px += Math.sign(x) * 0.004 * b.pipi * pipi;
  // ceruk mata dangkal (bola mata dipasang di sini)
  pz -= 0.007 * depan * g2(Math.abs(x) - 0.34, y - 0.1, 0.13, 0.1);
  // dagu bulat
  pz += 0.006 * g2(x, y + 0.84, 0.25, 0.1);
  return [px, py, pz];
};

const bulat = (v: number) => Math.round(v * 20) / 20; // batasi jumlah bentuk berbeda (tembolok)
const kunciB = (b: Bentuk) => `${bulat(b.lebar)}|${bulat(b.pipi)}|${bulat(b.rahang)}`;
const _kepala = new Map<string, THREE.BufferGeometry>();
const getKepalaKartun = (b0: Bentuk) => {
  const b = {lebar: bulat(b0.lebar), pipi: bulat(b0.pipi), rahang: bulat(b0.rahang)};
  const k = kunciB(b);
  if (!_kepala.has(k)) {
    const g = new THREE.SphereGeometry(1, 96, 72);
    const p = g.attributes.position;
    const warna: number[] = [];
    for (let i = 0; i < p.count; i++) {
      const [ux, uy, uz] = [p.getX(i), p.getY(i), p.getZ(i)];
      const [x, y, z] = pahatKartun(ux, uy, uz, b);
      p.setXYZ(i, x, y, z);
      // putih = warna kulit apa adanya; pipi sedikit kemerahan (dikalikan dengan warna kulit)
      const rona = 0.16 * g2(Math.abs(ux) - 0.5, uy + 0.22, 0.16, 0.13) * ss(0.2, 0.6, uz);
      warna.push(1, 1 - rona * 0.9, 1 - rona);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(warna, 3));
    g.computeVertexNormals();
    _kepala.set(k, g);
  }
  return _kepala.get(k)!;
};

// jenggot pendek rapi: garis rahang dan dagu, menyambung ke kumis di sisi mulut; pipi atas bersih
const _jenggot = new Map<string, THREE.BufferGeometry>();
const getJenggotKartun = (b0: Bentuk, jenis: Jenggot) => {
  const bt = {lebar: bulat(b0.lebar), pipi: bulat(b0.pipi), rahang: bulat(b0.rahang)};
  const kunci = kunciB(bt) + jenis;
  if (!_jenggot.has(kunci)) {
    const g = new THREE.SphereGeometry(1, 128, 96);
    const p = g.attributes.position;
    const tebalJ = jenis === 'lebat' ? 0.011 : jenis === 'tipis' ? 0.0035 : 0.0055;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const [a, b, c] = pahatKartun(x, y, z, bt);
      const ax = Math.abs(x);
      // batas atas: tinggi di samping (cambang), turun ke garis rahang di depan
      const batas = -0.05 - 0.5 * ss(0.2, 0.75, z);
      let ada = ss(batas + 0.05, batas - 0.05, y);
      // sambungan kumis-jenggot di kedua sisi mulut
      ada = Math.max(ada, ss(0.2, 0.3, ax) * ss(0.44, 0.36, ax) * ss(-0.38, -0.46, y) * ss(0.5, 0.7, z));
      // mulut dan bibir bawah tetap terbuka
      ada *= 1 - ss(0.3, 0.22, ax) * ss(-0.72, -0.64, y) * ss(0.6, 0.8, z);
      // tengkuk tidak berjenggot
      ada *= ss(-0.5, -0.1, z);
      const tebal = ada * (tebalJ + (jenis === 'lebat' ? 0.008 * ss(-0.6, -0.95, y) : 0)) - 0.003 * (1 - ada);
      const n = new THREE.Vector3(a, b, c).normalize();
      // jenggot lebat memanjang turun di dagu
      const turun = jenis === 'lebat' ? ada * 0.022 * ss(-0.65, -1, y) * ss(0.1, 0.8, z) : 0;
      p.setXYZ(i, a + n.x * tebal, b + n.y * tebal - turun, c + n.z * tebal);
    }
    g.computeVertexNormals();
    _jenggot.set(kunci, g);
  }
  return _jenggot.get(kunci)!;
};

// rambut pendek di bawah peci/sorban atau tanpa penutup kepala
const _rambutK = new Map<string, THREE.BufferGeometry>();
const getRambutKartun = (b0: Bentuk) => {
  const bt = {lebar: bulat(b0.lebar), pipi: bulat(b0.pipi), rahang: bulat(b0.rahang)};
  const k = kunciB(bt);
  if (!_rambutK.has(k)) {
    const g = new THREE.SphereGeometry(1, 96, 72);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const [a, b, c] = pahatKartun(x, y, z, bt);
      const belakang = ss(0.1, -0.6, z);
      const garis = 0.52 * ss(-0.1, 0.5, z) + 0.1 * (1 - belakang) - 0.55 * belakang;
      const ada = ss(garis - 0.05, garis + 0.05, y);
      const tebal = ada * 0.007 - 0.003 * (1 - ada);
      const n = new THREE.Vector3(a, b, c).normalize();
      p.setXYZ(i, a + n.x * tebal, b + n.y * tebal, c + n.z * tebal);
    }
    g.computeVertexNormals();
    _rambutK.set(k, g);
  }
  return _rambutK.get(k)!;
};

/* ---------------- bahan ---------------- */
const KULIT = '#D29A6E';
const KULIT_GELAP = '#B97E55';
const RAMBUT = '#1F1712';

let _bulu: THREE.CanvasTexture | null = null;
// tekstur halus berserat untuk alis, kumis, dan jenggot (supaya tidak tampak plastik)
const getBulu = () => {
  if (!_bulu) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    x.fillStyle = '#808080';
    x.fillRect(0, 0, 256, 256);
    let s = 7;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 2600; i++) {
      const px = r() * 256, py = r() * 256, l = 4 + r() * 8;
      x.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.35)';
      x.lineWidth = 0.8;
      x.beginPath();
      x.moveTo(px, py);
      x.lineTo(px + (r() - 0.5) * 2, py + l);
      x.stroke();
    }
    _bulu = new THREE.CanvasTexture(c);
    _bulu.wrapS = _bulu.wrapT = THREE.RepeatWrapping;
  }
  return _bulu;
};

// kain syimagh: motif kotak-kotak merah halus di atas putih, plus pinggiran bergaris
let _kain: THREE.CanvasTexture | null = null;
const getKainSyimagh = () => {
  if (!_kain) {
    const N = 256;
    const c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d')!;
    x.fillStyle = '#F5F0E7';
    x.fillRect(0, 0, N, N);
    const k = N / 16;
    for (let i = 0; i < 16; i++)
      for (let j = 0; j < 16; j++) {
        const cx = i * k, cy = j * k;
        x.fillStyle = '#B3202A';
        if ((i + j) % 2 === 0) {
          // belah ketupat kecil
          x.beginPath();
          x.moveTo(cx + k / 2, cy + 2);
          x.lineTo(cx + k - 2, cy + k / 2);
          x.lineTo(cx + k / 2, cy + k - 2);
          x.lineTo(cx + 2, cy + k / 2);
          x.closePath();
          x.fill();
        } else {
          // tanda tambah tipis
          x.fillRect(cx + k / 2 - 1, cy + 4, 2, k - 8);
          x.fillRect(cx + 4, cy + k / 2 - 1, k - 8, 2);
        }
      }
    _kain = new THREE.CanvasTexture(c);
    _kain.wrapS = _kain.wrapT = THREE.RepeatWrapping;
    _kain.colorSpace = THREE.SRGBColorSpace;
    _kain.anisotropy = 4;
  }
  return _kain;
};
const kainRepeat = (rx: number, ry: number) => {
  const t = getKainSyimagh().clone();
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
};
let _kainCap: THREE.Texture | null = null;
let _kainTirai: THREE.Texture | null = null;

let _lis: THREE.CanvasTexture | null = null;
const getLis = () => {
  if (!_lis) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const x = c.getContext('2d')!;
    x.fillStyle = '#F5F0E7';
    x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#B3202A';
    x.fillRect(0, 40, 64, 10);
    x.fillRect(0, 12, 64, 3);
    _lis = new THREE.CanvasTexture(c);
    _lis.wrapS = _lis.wrapT = THREE.RepeatWrapping;
    _lis.repeat.set(30, 1);
    _lis.colorSpace = THREE.SRGBColorSpace;
  }
  return _lis;
};

/* ---------------- syimagh: tirai kain dengan bukaan muka ---------------- */
const BUKA = 0.74; // setengah lebar bukaan muka (radian dari depan)
const Y_ATAS = 0.048; // tepi atas tirai (di bawah tutup kepala)
const Y_BAWAH = -0.27; // ujung kain di bahu
const jariTirai = (v: number, phi: number) => {
  // v 0 = atas, 1 = bawah. Mengikuti pipi lalu melebar ke bahu; bagian belakang sedikit lebih jauh
  const belakang = 0.5 - 0.5 * Math.cos(phi);
  return 0.116 + 0.004 * belakang + 0.008 * ss(0.25, 0.55, v) + (0.07 + 0.03 * Math.pow(Math.sin(phi), 2) + 0.012 * belakang) * Math.pow(ss(0.25, 1, v), 1.25);
};
let _tirai: THREE.BufferGeometry | null = null;
const getTirai = () => {
  if (!_tirai) {
    const NU = 64, NV = 24;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= NV; j++) {
      const v = j / NV;
      for (let i = 0; i <= NU; i++) {
        const u = i / NU;
        const phi = BUKA + u * (Math.PI * 2 - 2 * BUKA);
        const r = jariTirai(v, phi) + 0.007 * Math.pow(v, 1.4) * Math.sign(Math.sin(phi * 9 + 0.6)) * Math.pow(Math.abs(Math.sin(phi * 9 + 0.6)), 0.7);
        // lipatan lembut memanjang di kain yang jatuh
        const lipat = 0.003 * Math.sin(phi * 9) * ss(0.4, 1, v);
        const y = Y_ATAS + (Y_BAWAH - Y_ATAS) * v;
        pos.push((r + lipat) * Math.sin(phi), y, (r + lipat) * Math.cos(phi) - 0.004);
        uv.push(u, 1 - v);
      }
    }
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = j * (NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    _tirai = g;
  }
  return _tirai;
};
// pinggiran terlipat: dari ujung kain kanan naik, melintas di atas dahi, lalu turun di kiri
let _lisG: THREE.BufferGeometry | null = null;
const getLisDepan = () => {
  if (!_lisG) {
    const pts: THREE.Vector3[] = [];
    const tepi = (v: number, phi: number) => {
      const r = jariTirai(v, phi) + 0.003;
      return new THREE.Vector3(r * Math.sin(phi), Y_ATAS + (Y_BAWAH - Y_ATAS) * v, r * Math.cos(phi) - 0.004);
    };
    for (let k = 10; k >= 0; k--) pts.push(tepi(k / 10, -BUKA));
    // melintas di atas dahi, sedikit memuncak di tengah
    for (let k = 1; k < 12; k++) {
      const t = k / 12;
      const phi = -BUKA + 2 * BUKA * t;
      const r = 0.112;
      pts.push(new THREE.Vector3(r * Math.sin(phi), Y_ATAS + 0.006 + 0.014 * Math.pow(Math.sin(Math.PI * t), 3), r * Math.cos(phi) + 0.002 + 0.006 * Math.pow(Math.sin(Math.PI * t), 3)));
    }
    for (let k = 0; k <= 10; k++) pts.push(tepi(k / 10, BUKA));
    const kurva = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    _lisG = new THREE.TubeGeometry(kurva, 160, 0.0075, 10, false);
  }
  return _lisG;
};

export const SyimaghKartun: React.FC<{f: number; jalan: number; putih?: boolean; zirah?: boolean}> = ({f, jalan, putih, zirah}) => {
  if (!_kainCap) _kainCap = kainRepeat(5, 2);
  if (!_kainTirai) _kainTirai = kainRepeat(9, 3);
  const ayun = Math.sin(f / 23) * 0.012 + jalan * 0.02;
  return (
    <group userData={{cek: 'penutup'}}>
      {/* tutup kepala */}
      {zirah && (
        <group>
          {/* topi baja berujung runcing */}
          <mesh position={[0, 0.02, -0.003]} scale={[0.122, 0.14, 0.126]} castShadow>
            <sphereGeometry args={[1, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
            <meshStandardMaterial color="#9EA4AA" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.172, -0.003]} castShadow>
            <coneGeometry args={[0.022, 0.06, 16]} />
            <meshStandardMaterial color="#9EA4AA" metalness={0.85} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.072, -0.003]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1.05, 1]}>
            <torusGeometry args={[0.112, 0.008, 8, 40]} />
            <meshStandardMaterial color="#7A6A50" metalness={0.6} roughness={0.4} />
          </mesh>
        </group>
      )}
      <mesh visible={!zirah} position={[0, 0.0, -0.003]} scale={[0.116, 0.13, 0.12]} castShadow>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.37]} />
        <meshStandardMaterial map={putih ? null : _kainCap} color={putih ? '#F4F2EC' : '#FFFFFF'} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {/* tirai: sisi muka, belakang, jatuh ke bahu */}
      <group rotation={[ayun, 0, 0]} scale={zirah ? [1.1, 1, 1.12] : 1}>
        <mesh geometry={getTirai()} castShadow>
          {zirah ? (
            <meshStandardMaterial map={getZirah()} bumpMap={getZirah()} bumpScale={2} color="#D8DCE0" metalness={0.75} roughness={0.42} side={THREE.DoubleSide} />
          ) : (
            <meshStandardMaterial map={putih ? null : _kainTirai} color={putih ? '#F4F2EC' : '#FFFFFF'} roughness={0.85} side={THREE.DoubleSide} />
          )}
        </mesh>
        <mesh geometry={getLisDepan()} castShadow visible={!zirah}>
          <meshStandardMaterial map={putih ? null : getLis()} color={putih ? '#EDEAE2' : '#FFFFFF'} roughness={0.8} />
        </mesh>
      </group>
      {/* agal: dua lingkar tali hitam tebal, condong ke belakang */}
      {!zirah && [0, 1].map((i) => (
        <mesh key={i} position={[0, 0.07 + i * 0.017, -0.012]} rotation={[Math.PI / 2 + 0.16, 0, 0]} scale={[1, 1.08, 1]} castShadow>
          <torusGeometry args={[0.1 - i * 0.006, 0.0085, 12, 48]} />
          <meshStandardMaterial color="#141212" roughness={0.55} />
        </mesh>
      ))}
    </group>
  );
};

/* ---------------- bagian wajah ---------------- */
const Mata: React.FC<{s: number; kedip: number; v: Varian}> = ({s, kedip, v}) => (
  <group position={[s * 0.034 * v.lebar, 0.012, 0.074]} rotation={[0, s * 0.18, 0]} scale={v.mata}>
    {/* bola mata (lonjong tegak) */}
    <mesh scale={[1, 1.12, 0.85]}>
      <sphereGeometry args={[0.022, 32, 24]} />
      <meshPhysicalMaterial color="#FBF8F3" roughness={0.18} clearcoat={0.8} clearcoatRoughness={0.1} />
    </mesh>
    {/* iris coklat besar, pupil, kilau */}
    <group position={[0, -0.001, 0.0178]}>
      <mesh scale={[1, 1.05, 0.35]}>
        <sphereGeometry args={[0.0128, 24, 16]} />
        <meshPhysicalMaterial color="#6B4325" roughness={0.3} clearcoat={1} />
      </mesh>
      <mesh position={[0, 0, 0.0035]} scale={[1, 1.05, 0.3]}>
        <sphereGeometry args={[0.0066, 16, 12]} />
        <meshStandardMaterial color="#0C0806" roughness={0.3} />
      </mesh>
      <mesh position={[0.0035, 0.0045, 0.006]}>
        <sphereGeometry args={[0.0023, 10, 8]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
    </group>
    {/* kelopak atas tebal (menutup sepertiga atas; turun saat berkedip) */}
    <group rotation={[-0.47 + 1.6 * kedip, 0, 0]} scale={[1.06, 1.16, 0.92]}>
      <mesh>
        <sphereGeometry args={[0.0232, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.42]} />
        <meshPhysicalMaterial color={v.kulit} roughness={0.5} sheen={0.4} sheenColor="#F6C3A0" side={THREE.DoubleSide} />
      </mesh>
      {/* garis bulu mata mengikuti tepi kelopak */}
      <mesh position={[0, 0.0232 * Math.cos(Math.PI * 0.42), 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.0232 * Math.sin(Math.PI * 0.42), 0.0012, 6, 32, Math.PI]} />
        <meshStandardMaterial color={RAMBUT} />
      </mesh>
    </group>
    {/* kelopak bawah lembut */}
    <mesh rotation={[-0.45, 0, 0]} scale={[1.05, 1.1, 0.9]}>
      <sphereGeometry args={[0.0228, 32, 8, 0, Math.PI * 2, Math.PI * 0.8, Math.PI * 0.2]} />
      <meshStandardMaterial color={v.kulit} roughness={0.55} side={THREE.DoubleSide} />
    </mesh>
    {/* alis tebal melengkung, sedikit terangkat (wajah gembira) */}
    <mesh position={[s * 0.002, v.ekspresi === 'tegang' ? 0.0 : 0.006, 0.019]} rotation={[-0.3, 0, Math.PI / 2 - 0.85 - s * (v.ekspresi === 'tegang' ? -0.38 : 0.12)]} scale={[1, 1, 0.6]}>
      <torusGeometry args={[0.026, 0.0048 * v.alis, 10, 24, 1.7]} />
      <meshStandardMaterial color={v.bulu} roughness={0.95} bumpMap={getBulu()} bumpScale={2} />
    </mesh>
  </group>
);

const bentukMulut = (lebar: number, atas: (t: number) => number, bawah: (t: number) => number) => {
  const sh = new THREE.Shape();
  const N = 24;
  for (let i = 0; i <= N; i++) {
    const t = -1 + (2 * i) / N;
    if (i === 0) sh.moveTo(t * lebar, atas(t));
    else sh.lineTo(t * lebar, atas(t));
  }
  for (let i = N; i >= 0; i--) {
    const t = -1 + (2 * i) / N;
    sh.lineTo(t * lebar, bawah(t));
  }
  return sh;
};
let _mulut: {dalam: THREE.ExtrudeGeometry; gigi: THREE.ExtrudeGeometry; bibir: THREE.TubeGeometry} | null = null;
const getMulut = () => {
  if (!_mulut) {
    const L = 0.026;
    const atas = (t: number) => -0.001 + 0.007 * t * t;
    const bawah = (t: number) => -0.017 + 0.023 * t * t;
    const ek = {depth: 0.003, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 3, curveSegments: 12};
    const dalam = new THREE.ExtrudeGeometry(bentukMulut(L, atas, bawah), ek);
    const gigi = new THREE.ExtrudeGeometry(bentukMulut(L * 0.82, (t) => atas(t) - 0.0006, (t) => atas(t) - 0.0065 + 0.001 * t * t), {...ek, depth: 0.0035});
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const t = -0.92 + (1.84 * i) / 20;
      pts.push(new THREE.Vector3(t * L, bawah(t) - 0.0018, 0.0045 - 0.004 * t * t));
    }
    const bibir = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0032, 8, false);
    // lengkungkan mengikuti muka (tanpa ini ujung mulut menonjol saat dilihat dari samping)
    for (const g of [dalam, gigi, bibir]) {
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 16 * p.getX(i) * p.getX(i));
      g.computeVertexNormals();
    }
    _mulut = {dalam, gigi, bibir};
  }
  return _mulut;
};

const Mulut: React.FC<{v: Varian}> = ({v}) => {
  const m = getMulut();
  if (v.senyum === 'tipis' || v.ekspresi === 'tegang')
    return (
      <group position={[0, -0.06, 0.0905]} rotation={[-0.32, 0, 0]}>
        <mesh geometry={m.bibir} scale={[v.ekspresi === 'tegang' ? 0.75 : 0.95, v.ekspresi === 'tegang' ? 0.12 : 0.55, 1]} position={[0, v.ekspresi === 'tegang' ? 0.012 : 0.006, 0]}>
          <meshStandardMaterial color="#6E2F25" roughness={0.6} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.026, 0.004, -0.002]} rotation={[0, 0, s * -0.5]}>
            <capsuleGeometry args={[0.0016, 0.007, 4, 8]} />
            <meshStandardMaterial color={KULIT_GELAP} roughness={0.7} />
          </mesh>
        ))}
      </group>
    );
  return (
    <group position={[0, -0.056, 0.084]} rotation={[-0.32, 0, 0]}>
      <mesh geometry={m.dalam}>
        <meshStandardMaterial color="#4A1712" roughness={0.6} />
      </mesh>
      <mesh geometry={m.gigi} position={[0, 0, 0.0012]}>
        <meshPhysicalMaterial color="#F7F3EA" roughness={0.25} clearcoat={0.5} />
      </mesh>
      <mesh geometry={m.bibir}>
        <meshPhysicalMaterial color="#B76A55" roughness={0.45} clearcoat={0.3} />
      </mesh>
      {/* lesung senyum di kedua sudut */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.029, 0.006, -0.002]} rotation={[0, 0, s * -0.5]}>
          <capsuleGeometry args={[0.0018, 0.008, 4, 8]} />
          <meshStandardMaterial color={KULIT_GELAP} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};

const Hidung: React.FC<{v: Varian}> = ({v}) => {
  const kulit = <meshPhysicalMaterial color={v.kulit} roughness={0.45} sheen={0.45} sheenColor="#F8C8A8" />;
  return (
    <group position={[0, -0.02, 0.09]} scale={v.hidung}>
      {/* batang hidung: dari sela mata turun ke ujung, menyatu ke muka */}
      <mesh position={[0, 0.008, 0.003]} rotation={[0.35, 0, 0]} scale={[0.85, 1.7, 0.7]}>
        <sphereGeometry args={[0.011, 24, 16]} />
        {kulit}
      </mesh>
      {/* ujung hidung lonjong membulat, sedikit kemerahan */}
      <mesh position={[0, -0.007, 0.012]} scale={[0.95, 1.28, 0.9]}>
        <sphereGeometry args={[0.0165, 28, 20]} />
        <meshPhysicalMaterial color={v.kulit} roughness={0.4} sheen={0.5} sheenColor="#F8C0A0" clearcoat={0.15} emissive="#802010" emissiveIntensity={0.04} />
      </mesh>
      {/* cuping */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.0155, -0.013, 0.004]} scale={[1, 0.8, 0.9]}>
          <sphereGeometry args={[0.0095, 18, 14]} />
          {kulit}
        </mesh>
      ))}
    </group>
  );
};

const Kumis: React.FC<{v: Varian}> = ({v}) => (
  <group position={[0, -0.046, 0.101]}>
    {[-1, 1].map((s) => (
      <group key={s}>
        <mesh position={[s * 0.012, 0.001, 0]} rotation={[0.2, s * 0.35, s * (Math.PI / 2 - 0.28)]} scale={[1.15, 1, 0.75]}>
          <capsuleGeometry args={[0.0068, 0.016, 6, 12]} />
          <meshStandardMaterial color={v.bulu} roughness={0.95} bumpMap={getBulu()} bumpScale={2} />
        </mesh>
        <mesh position={[s * 0.027, -0.009, -0.008]} rotation={[0.1, s * 0.6, s * 0.55]} scale={[1, 1, 0.75]}>
          <capsuleGeometry args={[0.005, 0.012, 6, 10]} />
          <meshStandardMaterial color={v.bulu} roughness={0.95} bumpMap={getBulu()} bumpScale={2} />
        </mesh>
      </group>
    ))}
  </group>
);

// jenggot dagu (goatee) di bawah bibir
const Dagu: React.FC<{v: Varian}> = ({v}) => (
  <mesh position={[0, -0.094, 0.082]} rotation={[0.5, 0, 0]} scale={[1.2, 0.8, 0.7]}>
    <sphereGeometry args={[0.016, 20, 14]} />
    <meshStandardMaterial color={v.bulu} roughness={0.95} bumpMap={getBulu()} bumpScale={2} />
  </mesh>
);

/* ---------------- kepala lengkap ---------------- */
// Tekstur zirah rantai: cincin kecil berselang-seling (dipakai warna dan tonjolan)
let _zirah: THREE.CanvasTexture | null = null;
export const getZirah = () => {
  if (_zirah) return _zirah;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3A3D42';
  g.fillRect(0, 0, 128, 128);
  for (let j = 0; j < 9; j++)
    for (let i = 0; i < 9; i++) {
      const x = i * 16 + (j % 2) * 8;
      const y = j * 15;
      g.strokeStyle = '#C9CDD2';
      g.lineWidth = 3;
      g.beginPath();
      g.ellipse(x, y, 6, 5, 0, 0, Math.PI * 2);
      g.stroke();
    }
  _zirah = new THREE.CanvasTexture(c);
  _zirah.wrapS = _zirah.wrapT = THREE.RepeatWrapping;
  _zirah.repeat.set(10, 5);
  _zirah.colorSpace = THREE.SRGBColorSpace;
  return _zirah;
};
export type Tutup = 'syimagh' | 'ghutra' | 'helm' | 'ikat' | 'sorban' | 'peci' | 'tanpa';
export const KepalaKartun: React.FC<{f: number; fase?: number; jalan?: number; v: Varian; tutup: Tutup}> = ({f, fase = 0, jalan = 0, v, tutup}) => {
  // kedip pelan sesekali (tiap ±5 detik, tidak serempak antar tokoh karena f sudah digeser per tokoh)
  const siklus = ((f % 157) + 157) % 157;
  const kedip = siklus < 6 ? Math.sin((siklus / 6) * Math.PI) : 0;
  const b = {lebar: v.lebar, pipi: v.pipi, rahang: v.rahang};
  const bulu = <meshStandardMaterial color={v.bulu} roughness={0.95} bumpMap={getBulu()} bumpScale={2.5} />;
  return (
    <group>
      <mesh geometry={getKepalaKartun(b)} castShadow receiveShadow>
        <meshPhysicalMaterial color={v.kulit} vertexColors roughness={0.5} sheen={0.45} sheenRoughness={0.5} sheenColor="#F6C3A0" clearcoat={0.12} clearcoatRoughness={0.5} />
      </mesh>
      <Mata s={-1} kedip={kedip} v={v} />
      <Mata s={1} kedip={kedip} v={v} />
      <Hidung v={v} />
      <Mulut v={v} />
      {v.kumis && <Kumis v={v} />}
      {v.jenggot !== 'tanpa' && v.jenggot !== 'dagu' && (
        <mesh geometry={getJenggotKartun(b, v.jenggot)} castShadow>
          {bulu}
        </mesh>
      )}
      {v.jenggot !== 'tanpa' && <Dagu v={v} />}
      {tutup === 'syimagh' || tutup === 'ghutra' || tutup === 'helm' ? (
        <SyimaghKartun f={f + fase} jalan={jalan} putih={tutup === 'ghutra'} zirah={tutup === 'helm'} />
      ) : (
        <>
          <mesh geometry={getRambutKartun(b)} castShadow>
            {bulu}
          </mesh>
          {tutup === 'ikat' && (
            <group>
              {/* kain ikat kepala sederhana dengan simpul di belakang */}
              <mesh position={[0, 0.045, -0.006]} rotation={[Math.PI / 2 - 0.12, 0, 0]} scale={[0.99, 1.04, 1]}>
                <torusGeometry args={[0.096, 0.012, 10, 44]} />
                <meshStandardMaterial color="#B9A37E" roughness={0.95} />
              </mesh>
              <mesh position={[0.01, 0.03, -0.108]} rotation={[0.3, 0, 0.4]} scale={[1, 1.6, 0.6]}>
                <sphereGeometry args={[0.014, 12, 10]} />
                <meshStandardMaterial color="#B9A37E" roughness={0.95} />
              </mesh>
            </group>
          )}
          {/* telinga kartun */}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.097 * v.lebar, -0.005, -0.008]} rotation={[0, s * 0.4, 0]} scale={[0.45, 1, 0.75]}>
              <sphereGeometry args={[0.026, 16, 12]} />
              <meshPhysicalMaterial color={v.kulit} roughness={0.5} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
};

// kerah tegak putih gamis (seperti contoh)
export const KerahKartun: React.FC = () => (
  <group>
    <mesh position={[0, 0, 0]}>
      <cylinderGeometry args={[0.064, 0.07, 0.05, 32, 1, true]} />
      <meshStandardMaterial color="#F4F1EA" roughness={0.8} side={THREE.DoubleSide} />
    </mesh>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, -0.035 - i * 0.03, 0.08 + i * 0.006]}>
        <sphereGeometry args={[0.0045, 10, 8]} />
        <meshStandardMaterial color="#E8E2D4" roughness={0.5} />
      </mesh>
    ))}
  </group>
);
