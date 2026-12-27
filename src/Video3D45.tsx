import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Pendar} from './Detail3D';
import {Rasul3D, SosokNur3D} from './Objek3D';
import {usePramuatPH} from './PolyHaven';
import {HadistShorts} from './HadistShorts';
import {Manusia, Rumah3D, V3, ease, mix, mixV, sm} from './Dunia3D';
import {DuniaLuar, Kanvas, SapuL, STEP, buatJalur, gerak, lw} from './Uji3D';
import {CahayaMasjid, MasjidDalam3D, SHAF_Z} from './MasjidDalam3D';
import {PohonGurun3D} from './Pohon3D';

// VIDEO 45 VERSI 3D (Riyadus no. 10: langkah ke masjid, derajat diangkat, kesalahan dihapus, malaikat mendoakan).
// Teks, kartu, dan suara diambil utuh dari HadistShorts (hadist.json, index 44). Yang diganti hanya latar.
// Adab: Nabi ﷺ = sosok cahaya standar + nama محمد. Malaikat = sosok cahaya tanpa nama, lebih redup.
// "Derajat" dan "kesalahan dihapus" hanya digambarkan sebagai lambang (cincin cahaya naik, noda gelap memudar).

export const DURASI_3D_45 = 1896; // 63.2 detik

type Kam = {a: V3; b: V3; la: V3; lb: V3; fov?: number};
// kamera isometris: sudut tetap (dari arah masjid, kanan-atas, 55 derajat ke bawah), pintu rumah terlihat, jalan tegak di layar
const ISO: V3 = [0.36, 0.82, -0.45];
const iso = (la: V3, jauh: number): V3 => [la[0] + ISO[0] * jauh, la[1] + ISO[1] * jauh, la[2] + ISO[2] * jauh];
// arah dari rumah ke masjid (penutup): sedikit lebih rendah supaya muka masjid terlihat
const ISO_BALIK: V3 = [0.3, 0.62, 0.72];
export const kamIso = (la: V3, lb: V3, ja: number, jb: number, balik = false): Kam => {
  const f = (l: V3, j: number): V3 => (balik ? [l[0] + ISO_BALIK[0] * j, l[1] + ISO_BALIK[1] * j, l[2] + ISO_BALIK[2] * j] : iso(l, j));
  return {a: f(la, ja), b: f(lb, jb), la, lb, fov: 18};
};
const kamera = (k: Kam, f: number, lama: number): {pos: V3; look: V3; fov: number} => {
  const t = ease(sm(f, 0, lama));
  return {pos: mixV(k.a, k.b, t), look: mixV(k.la, k.lb, t), fov: k.fov ?? 34};
};

/* ---------- tokoh utama berjalan ke masjid ---------- */
const JALAN = buatJalur([[0.9, 6], [0.65, 1.5], [0.5, -3.2], [0.62, -7.6], [1.5, -11.2]]);
const V = 0.03;
const TOKOH = {gamis: '#E4DCCB', kain: '#EFE8DA', dalam: '#F3EEE4', tutup: 'peci' as const};
const posisi = (g: number, t0: number) => {
  const m = gerak(g, t0, JALAN.len, V);
  const p = JALAN.at(m.d);
  return {...p, d: m.d, j: m.j, fase: (Math.PI * m.d) / STEP};
};
const Pejalan: React.FC<{g: number; t0: number; tunduk?: number}> = ({g, t0, tunduk = 0}) => {
  const p = posisi(g, t0);
  return <Manusia x={p.x} z={p.z} rotY={p.rot} f={g} fase={p.fase} jalan={p.j} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup={TOKOH.tutup} tunduk={tunduk} />;
};

// jejak langkah: tiap STEP satu telapak (kiri-kanan bergantian) di belakang tokoh
const jejak = (d: number, semua = false) => {
  const out: {x: number; z: number; rot: number; k: number; umur: number}[] = [];
  const n = Math.floor(d / STEP);
  for (let k = semua ? 0 : Math.max(0, n - 9); k <= n; k++) {
    const dd = k * STEP;
    const p = JALAN.at(dd);
    const s = k % 2 ? 1 : -1;
    out.push({x: p.x + Math.cos(p.rot) * 0.1 * s, z: p.z - Math.sin(p.rot) * 0.1 * s, rot: p.rot, k, umur: (d - dd) / V});
  }
  return out;
};

// telapak bercahaya emas di tanah, memudar pelan
// semua: seluruh jejak dari rumah tetap menyala redup (dipakai gambar isometris)
const JejakEmas: React.FC<{d: number; semua?: boolean}> = ({d, semua}) => (
  <>
    {jejak(d, semua).map((j) => {
      const a = (semua ? Math.max(0.55, 1 - j.umur / 140) : Math.max(0, 1 - j.umur / 140)) * sm(j.umur, 0, 6);
      if (a <= 0) return null;
      return (
        <group key={j.k} position={[j.x, 0.012, j.z]} rotation={[0, j.rot, 0]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[0.6, 1.25, 1]}>
            <circleGeometry args={[0.07, 20]} />
            <meshBasicMaterial color="#FFD27A" transparent opacity={0.85 * a} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
          <Pendar p={[0, 0.03, 0]} s={0.5} opa={0.45 * a} warna="#FFD58A" />
        </group>
      );
    })}
  </>
);

// "diangkat satu derajat": cincin cahaya naik dari tiap langkah
const CincinNaik: React.FC<{d: number}> = ({d}) => (
  <>
    {jejak(d).map((j) => {
      const u = j.umur / 50;
      if (u > 1) return null;
      const a = sm(u, 0, 0.12) * (1 - sm(u, 0.6, 1));
      return (
        <mesh key={j.k} position={[j.x, 0.05 + ease(u) * 1.5, j.z]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.16 + u * 0.08, 0.2 + u * 0.08, 40]} />
          <meshBasicMaterial color="#FFDA8C" transparent opacity={0.9 * a} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      );
    })}
  </>
);

// "dihapus satu kesalahan": noda gelap kecil lepas dari tokoh tiap langkah lalu lenyap
const NodaLenyap: React.FC<{d: number; x: number; z: number}> = ({d, x, z}) => (
  <>
    {jejak(d).map((j) =>
      [0, 1, 2].map((i) => {
        const u = j.umur / 36;
        if (u > 1) return null;
        const r = Math.sin(j.k * 12.9898 + i * 78.233) * 43758.5453;
        const fr = r - Math.floor(r);
        const ang = fr * Math.PI * 2;
        const px = x + Math.cos(ang) * (0.38 + u * 0.4);
        const pz = z + Math.sin(ang) * (0.38 + u * 0.4);
        const s = 0.02 * (1 - u);
        return (
          <mesh key={`${j.k}-${i}`} position={[px, 0.7 + i * 0.3 + u * 0.5, pz]} scale={s / 0.035}>
            <sphereGeometry args={[0.035, 10, 8]} />
            <meshBasicMaterial color="#2A2420" transparent opacity={0.55 * (1 - u)} depthWrite={false} />
          </mesh>
        );
      }),
    )}
  </>
);

const Luar: React.FC<{g: number; jamaah?: boolean; palem?: boolean; children: React.ReactNode}> = ({g, jamaah = false, palem = true, children}) => (
  <DuniaLuar tg={g} kisah={false} jamaah={jamaah} lapang={false} palem={palem}>
    {/* pohon dan semak gurun di awal jalan (latar saat kamera melihat ke belakang tokoh) */}
    <PohonGurun3D p={[4.6, 0, 13.6]} f={g} jenis="akasia" seed={1} />
    <PohonGurun3D p={[-4.9, 0, 9.6]} f={g} jenis="bidara" seed={2} rotY={1.2} />
    <PohonGurun3D p={[-2.7, 0, 5.4]} f={g} jenis="semak" seed={3} />
    {/* rumah tokoh di awal jalan, pintu menghadap masjid */}
    <group position={[2.3, 0, 6.9]} rotation={[0, Math.PI, 0]}>
      <Rumah3D />
    </group>
    <PohonGurun3D p={[-2.2, 0, 1.2]} f={g} jenis="semak" seed={4} rotY={2} />
    <PohonGurun3D p={[-0.8, 0, 13]} f={g} jenis="akasia" seed={5} s={1.2} />
    {children}
  </DuniaLuar>
);

/* 1. Langkah (hook) dan niat: kamera rendah mengikuti dari samping */
const Langkah: React.FC<{lama: number; t0: number; mulai: number; dekat?: boolean; belakang?: boolean; cincin?: boolean; noda?: boolean}> = ({lama, t0, mulai, dekat, belakang, cincin, noda}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const p = posisi(g, t0);
  const kiri = [Math.cos(p.rot), 0, -Math.sin(p.rot)];
  const maju = [Math.sin(p.rot), 0, Math.cos(p.rot)];
  const t = ease(sm(f, 0, lama));
  // kamera tetap di lorong jalan (kiri-kanan jalan penuh rumah, pohon, kolam): di depan tokoh, atau di belakangnya
  const depan = belakang ? -mix(2.6, 2.3, t) : dekat ? mix(2.2, 1.9, t) : mix(3.9, 3.5, t);
  const samping = belakang ? 0.55 : dekat ? 0.4 : 0.7;
  const tinggi = belakang ? 1.65 : dekat ? 1.6 : mix(2.25, 2.0, t);
  const pos: V3 = [p.x + kiri[0] * samping + maju[0] * depan, tinggi, p.z + kiri[2] * samping + maju[2] * depan];
  const lihat = belakang ? 4 : -0.6;
  const look: V3 = [p.x + maju[0] * lihat, belakang ? 1.45 : dekat ? 1.45 : 0.8, p.z + maju[2] * lihat];
  const niat = dekat ? ease(sm(f, 10, 60)) : 0;
  const dada = lw(p.x, p.z, p.rot, [0, 1.18, 0.3]);
  return (
    <Kanvas pos={pos} look={look} fov={dekat ? 30 : 36}>
      <Luar g={g}>
        <Pejalan g={g} t0={t0} />
        <JejakEmas d={p.d} />
        {cincin && <CincinNaik d={p.d} />}
        {noda && <NodaLenyap d={p.d} x={p.x} z={p.z} />}
        {niat > 0 && <Pendar p={dada} s={0.7 + 0.08 * Math.sin(g / 9)} opa={0.6 * niat} warna="#FFE2A0" />}
      </Luar>
    </Kanvas>
  );
};

/* 2. Tempat wudhu: pancuran batu, tangan menadah air */
const WX = -0.5;
const WZ = -6.8;
const Wudhu: React.FC<{lama: number}> = ({lama}) => {
  const f = useCurrentFrame();
  const c = kamera({a: [-3.3, 1.6, -8.9], b: [-3.0, 1.55, -8.6], la: [-0.7, 1.08, -6.8], lb: [-0.7, 1.08, -6.8], fov: 30}, f, lama);
  const gosok = Math.sin(f / 5) * 0.02;
  const kanan = lw(WX, WZ, -Math.PI / 2, [-0.045, 1.1 + gosok, 0.43]);
  const kiri = lw(WX, WZ, -Math.PI / 2, [0.045, 1.1 - gosok, 0.43]);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Luar g={f + 300}>
        {/* bak batu + pancuran */}
        <mesh position={[-1.13, 0.35, WZ]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.7, 1.4]} />
          <meshStandardMaterial color="#BFA27A" roughness={0.85} />
        </mesh>
        <mesh position={[-1.13, 0.67, WZ]}>
          <boxGeometry args={[0.4, 0.02, 1.3]} />
          <meshStandardMaterial color="#7FA9BC" roughness={0.1} metalness={0.2} />
        </mesh>
        <mesh position={[-1.32, 0.75, WZ]} castShadow>
          <boxGeometry args={[0.16, 1.5, 0.3]} />
          <meshStandardMaterial color="#B39468" roughness={0.9} />
        </mesh>
        <mesh position={[-1.13, 1.32, WZ]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.025, 0.025, 0.4, 10]} />
          <meshStandardMaterial color="#8A6A48" roughness={0.6} />
        </mesh>
        {/* aliran air: dari pancuran ke telapak, lalu menetes ke bak */}
        <mesh position={[-0.93, 1.22, WZ]}>
          <cylinderGeometry args={[0.012, 0.016, 0.2, 10]} />
          <meshStandardMaterial color="#DCEFF7" transparent opacity={0.55} roughness={0.05} />
        </mesh>
        {[0, 1, 2, 3].map((k) => {
          const u = ((f / 9 + k / 4) % 1);
          return (
            <mesh key={k} position={[-0.92 + Math.sin(k * 3) * 0.03, 1.05 - u * 0.38, WZ + Math.cos(k * 2) * 0.04]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshStandardMaterial color="#E6F4FA" transparent opacity={0.7 * (1 - u)} roughness={0.05} />
            </mesh>
          );
        })}
        <Manusia x={WX} z={WZ} rotY={-Math.PI / 2} f={f} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup={TOKOH.tutup} tangan={{kanan, kiri}} genggam={{kanan: 0.35, kiri: 0.35}} putarTangan={{kanan: 1.2, kiri: -1.2}} tunduk={0.25} />
      </Luar>
    </Kanvas>
  );
};

/* 3. Dalam masjid */
const JAMAAH_X = [-3.4, -2.4, -0.6, 0.6, 2.4, 3.4];
const WARNA = ['#D9CDB4', '#8FA6A0', '#C9B48A', '#EFE6D2', '#B7C5BE', '#A88F6E', '#E4DCCB', '#7B6A52'];
const tangkupLutut = (x: number, z: number, rot: number) => ({kanan: lw(x, z, rot, [-0.14, 0.27, 0.3]), kiri: lw(x, z, rot, [0.14, 0.27, 0.3])});

const Duduk: React.FC<{x: number; z: number; f: number; i: number; tunduk?: number; utama?: boolean}> = ({x, z, f, i, tunduk = 0.08, utama}) => {
  const rot = Math.PI;
  const t = tangkupLutut(x, z, rot);
  return utama ? (
    <Manusia x={x} z={z} rotY={rot} f={f} duduk={1} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup={TOKOH.tutup} tangan={t} tunduk={tunduk} />
  ) : (
    <Manusia x={x} z={z} rotY={rot} f={f + i * 17} duduk={1} gamis={WARNA[i % WARNA.length]} jenggot={i % 3 !== 1} wajah tutup={(['peci', 'sorban', 'ghutra', 'peci'] as const)[i % 4]} tangan={t} tunduk={tunduk} />
  );
};

const Dalam: React.FC<{k: Kam; lama: number; mulai: number; nabi?: boolean; shaf?: number[]; malaikat?: number; sendiri?: boolean; doa?: boolean}> = ({k, lama, mulai, nabi, shaf = [], malaikat = 0, sendiri, doa}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const m = malaikat * ease(sm(f, 4, 40));
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <CahayaMasjid />
      <MasjidDalam3D f={g} />
      {nabi && (
        <>
          <Rasul3D p={[0, 0, -9.1]} f={g} kuat={0.95} />
        </>
      )}
      {shaf.map((r) => JAMAAH_X.map((x, i) => <Duduk key={`${r}-${i}`} x={x} z={SHAF_Z[r]} f={g} i={r * 6 + i} />))}
      {sendiri && <Duduk x={0} z={-8.3} f={g} i={0} utama tunduk={doa ? 0.16 : 0.1} />}
      {m > 0 && (
        <>
          <SosokNur3D p={[-0.85, 0, -7.4]} rotY={Math.PI + 0.4} f={g} kuat={0.55 * m} />
          <SosokNur3D p={[0.85, 0, -7.4]} rotY={Math.PI - 0.4} f={g + 40} kuat={0.55 * m} />
        </>
      )}
      {doa &&
        Array.from({length: 14}).map((_, i) => {
          const u = ((g / 110 + i / 14) % 1);
          const a = Math.sin(u * Math.PI);
          return <Pendar key={i} p={[Math.sin(i * 2.3) * 1.2, 0.8 + u * 2.4, -8.0 + Math.cos(i * 1.7) * 0.6]} s={0.12} opa={0.7 * a * m} warna="#FFE3A6" />;
        })}
    </Kanvas>
  );
};

/* 4. Masuk lewat pintu samping, lalu menuju shaf */
const MASUK = buatJalur([[9.5, -3.75], [6.5, -3.75], [3.0, -3.9], [0.2, -4.6]]);
const Masuk: React.FC<{lama: number}> = ({lama}) => {
  const f = useCurrentFrame();
  const m = gerak(f, 0, MASUK.len, 0.03);
  const p = MASUK.at(m.d);
  const c = kamera({a: [-2.6, 1.55, -5.6], b: [-2.2, 1.5, -5.3], la: [5.6, 1.4, -3.8], lb: [3.6, 1.25, -3.9], fov: 34}, f, lama);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <CahayaMasjid />
      <MasjidDalam3D f={f} />
      {/* terang di luar pintu */}
      <mesh position={[12, 2, -3.75]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[12, 8]} />
        <meshBasicMaterial color="#FFF1D2" toneMapped={false} />
      </mesh>
      <Manusia x={p.x} z={p.z} rotY={p.rot} f={f} fase={(Math.PI * m.d) / STEP} jalan={m.j} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup={TOKOH.tutup} />
      {[0, 1].map((r) => [2, 3].map((i) => <Duduk key={`${r}-${i}`} x={JAMAAH_X[i]} z={SHAF_Z[r]} f={f} i={r * 6 + i} />))}
    </Kanvas>
  );
};

/* 5. Gambar udara: kampung dan masjid, jamaah berdatangan */
// turun: kamera mengikuti tokoh sambil turun pelan dari sudut isometris tinggi ke sejajar tokoh (rumah di belakangnya)
// awal tinggi dari samping kanan (jauh dari kubah masjid), akhir rendah di depan tokoh; jarak ke kubah dicek >= 2 m (scratchpad simkam.py)
const DIR_TINGGI: V3 = [0.7, 0.65, -0.2];
const DIR_RENDAH: V3 = [0.35, 0.2, -0.92];
export const kameraTurun = (g: number, f: number, lama: number) => {
  const t = ease(sm(f, 20, lama - 10));
  const p = posisi(g, 0);
  // arah: dari ISO ke rendah (dinormalkan), jarak memendek, lensa sedikit melebar (bingkai tokoh tetap)
  const d = mixV(DIR_TINGGI, DIR_RENDAH, t);
  const n = Math.hypot(d[0], d[1], d[2]);
  const jauh = mix(24, 8.5, t);
  // titik bidik: awal di depan pintu rumah, lalu menempel pada tokoh (dihaluskan)
  const ikut = ease(sm(f, 0, 60));
  // tokoh dijaga di bawah kartu teks (bagian tengah-bawah layar): bidik di atas/di depan tokoh
  // geser bidik menjauhi kamera (arah datar) supaya tokoh turun ke bawah kartu
  const h = Math.hypot(d[0], d[2]) || 1;
  const geser = mix(2.6, 0.5, t);
  const ox = (-d[0] / h) * geser, oz = (-d[2] / h) * geser;
  const bidik: V3 = [mix(0.9 + ox, p.x + ox, ikut), mix(0.3, 2.05, t), mix(6.4 + oz, p.z + oz, ikut)];
  return {pos: [bidik[0] + (d[0] / n) * jauh, bidik[1] + (d[1] / n) * jauh, bidik[2] + (d[2] / n) * jauh] as V3, look: bidik, fov: mix(18, 30, t)};
};
export const Udara: React.FC<{k: Kam; lama: number; mulai: number; turun?: boolean; jejak?: boolean}> = ({k, lama, mulai, turun, jejak = true}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = turun ? kameraTurun(g, f, lama) : kamera(k, f, lama);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} blur={1}>
      <Luar g={g} jamaah palem={false}>
        <Pejalan g={g} t0={0} />
        {jejak && <JejakEmas d={posisi(g, 0).d} semua />}
      </Luar>
    </Kanvas>
  );
};

/* ---------- susunan gambar (frame video kisah; teks dari hadist.json) ---------- */
type Shot = {dari: number; sampai: number; isi: (lama: number) => React.ReactNode};
const SHOT: Shot[] = [
  // 0–3,9 dtk: "Setiap langkah ke masjid ternyata dihitung." — jejak emas
  {dari: 0, sampai: 117, isi: (l) => <Langkah lama={l} t0={-150} mulai={0} />},
  // 3,9–6,3: "Asal niatnya benar." — dekat, cahaya di dada
  {dari: 117, sampai: 189, isi: (l) => <Langkah lama={l} t0={-150} mulai={109} dekat />},
  // 6,3–14: sabda Nabi ﷺ — jamaah duduk mendengarkan
  {dari: 189, sampai: 419, isi: (l) => <Dalam lama={l} mulai={0} nabi shaf={[1, 2]} k={{a: [1.2, 1.55, 0.2], b: [0.9, 1.45, -1.2], la: [0, 1.0, -9], lb: [0, 1.05, -9]}} />},
  // 14–17,4: berwudhu dengan baik
  {dari: 419, sampai: 522, isi: (l) => <Wudhu lama={l} />},
  // 17,4–21,1: lalu ke masjid, hanya untuk shalat (dari belakang, masjid di depan)
  {dari: 522, sampai: 633, isi: (l) => <Langkah lama={l} t0={-125} mulai={0} belakang />},
  // 21,1–29,2: bacaan Arab — gambar udara
  {dari: 633, sampai: 876, isi: (l) => <Udara lama={l} mulai={0} turun k={kamIso([0.9, 0.3, 7.6], [0.6, 0.3, 0.6], 24, 25)} />},
  // 29,2–34,8: tiap langkah diangkat satu derajat
  {dari: 876, sampai: 1043, isi: (l) => <Langkah lama={l} t0={-60} mulai={0} cincin />},
  // 34,8–37,8: dan dihapus satu kesalahan
  {dari: 1043, sampai: 1133, isi: (l) => <Langkah lama={l} t0={-60} mulai={167} dekat noda />},
  // 37,8–41,7: selama di tempat shalatnya, malaikat mendoakannya
  {dari: 1133, sampai: 1252, isi: (l) => <Dalam lama={l} mulai={0} sendiri malaikat={1} k={{a: [2.6, 1.5, -9.55], b: [2.3, 1.45, -9.5], la: [0.1, 0.85, -8.1], lb: [0.1, 0.85, -8.1], fov: 44}} />},
  // 41,7–47,4: "Ya Allah, rahmatilah dia..."
  {dari: 1252, sampai: 1421, isi: (l) => <Dalam lama={l} mulai={119} sendiri malaikat={1} doa k={{a: [0.6, 1.2, -9.65], b: [0.5, 1.15, -9.62], la: [0, 0.82, -8.2], lb: [0, 0.85, -8.2], fov: 36}} />},
  // 47,4–50,4: berangkat ke masjid hanya untuk shalat — masuk lewat pintu
  {dari: 1421, sampai: 1511, isi: (l) => <Masuk lama={l} />},
  // 50,4–54,2: naik derajat, hapus kesalahan
  {dari: 1511, sampai: 1627, isi: (l) => <Langkah lama={l} t0={-260} mulai={0} cincin noda />},
  // 54,2–57,3: malaikat mendoakan yang menunggu
  {dari: 1627, sampai: 1719, isi: (l) => <Dalam lama={l} mulai={300} shaf={[1]} sendiri malaikat={1} k={{a: [3.0, 2.2, -1.2], b: [2.6, 2.0, -1.8], la: [0, 0.8, -7.8], lb: [0, 0.8, -7.8]}} />},
  // 57,3–63,2: penutup — gambar udara menjauh
  {dari: 1719, sampai: DURASI_3D_45, isi: (l) => <Udara lama={l} mulai={440} k={kamIso([0.8, 1.4, -9.5], [1.2, 1.9, -11.8], 30, 38, true)} />},
];

const AWAL = 8;
const SAPU = 9; // sapuan emas dipercepat (dulu 14)
const Lapis: React.FC<{dari: number; sampai: number; akhir: boolean; children: React.ReactNode}> = ({dari, sampai, akhir, children}) => {
  const mulai = Math.max(0, dari - AWAL);
  const g = 4;
  const lama = sampai - mulai + (akhir ? 0 : SAPU - g);
  const isi = <AbsoluteFill>{children}</AbsoluteFill>;
  return (
    <Sequence from={mulai} durationInFrames={lama} layout="none">
      {akhir ? isi : <SapuL a={sampai - mulai - g} b={sampai - mulai - g + SAPU}>{isi}</SapuL>}
    </Sequence>
  );
};

export const Latar3D45: React.FC = () => (
  <AbsoluteFill style={{background: '#2a1d12'}}>
    <AbsoluteFill style={{filter: 'saturate(1.05) contrast(1.04)'}}>
      {[...SHOT].reverse().map((s, i) => {
        const mulai = Math.max(0, s.dari - AWAL);
        return (
          <Lapis key={s.dari} dari={s.dari} sampai={s.sampai} akhir={i === 0}>
            {s.isi(s.sampai - mulai)}
          </Lapis>
        );
      })}
    </AbsoluteFill>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,150,0.10) 0%, rgba(255,255,255,0) 45%, rgba(40,20,0,0.10) 100%)', mixBlendMode: 'soft-light'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.35) 100%)'}} />
  </AbsoluteFill>
);

export const Hadist3D45: React.FC = () => {
  const siap = usePramuatPH();
  if (!siap) return <AbsoluteFill style={{background: '#2a1d12'}} />;
  return (
    <AbsoluteFill>
      <Latar3D45 />
      <HadistShorts index={44} tanpaLatar />
    </AbsoluteFill>
  );
};
