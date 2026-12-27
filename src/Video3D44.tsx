import React from 'react';
import * as THREE from 'three';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import {BaraApi, BerkasCahaya, PasirTerbang, Pendar, Sebar} from './Detail3D';
import {BukitPasir, TanahGurun, tinggiGurun} from './Terrain3D';
import {Langit3D} from './Langit3D';
import {ApiUnggun3D, JejakKaki, KemahBadui3D, Pelana3D, Sumur3D, Unta3D} from './Perkemahan3D';
import {Guci3D, Kambing3D, Lentera3D, NamaNur3D, Palem3D, SosokNur3D} from './Objek3D';
import {usePramuatPH} from './PolyHaven';
import {HadistShorts} from './HadistShorts';
import {Manusia, V3, ease, isyaratKepala, mix, mixV, sm} from './Dunia3D';
import type {Tutup} from './TokohKartun';
import type {Baju} from './Dunia3D';
import {DuniaLuar, Kanvas, SapuL, STEP, buatJalur, gerak, lw} from './Uji3D';

// VIDEO 44 VERSI 3D (Riyadus no. 9, "dua muslim bertemu dengan pedangnya").
// Teks, kartu, dan suara diambil utuh dari HadistShorts (hadist.json, index 43). Yang diganti hanya latar.
// Adab: tidak ada yang terluka atau terbunuh. Atas permintaan pemilik, adegan "bertemu dengan pedangnya" digambarkan
// sebagai dua orang beradu pedang (menebas dan menangkis, bilah saling bertemu) tanpa ada yang kena. Adegan lain: pedang di sarung.

export const DURASI_3D_44 = 1535; // 51.17 detik

type Kam = {a: V3; b: V3; la: V3; lb: V3; fov?: number; udara?: boolean};
const kamera = (k: Kam, f: number, lama: number): {pos: V3; look: V3; fov: number} => {
  const t = ease(sm(f, 0, lama));
  return {pos: mixV(k.a, k.b, t), look: mixV(k.la, k.lb, t), fov: k.fov ?? 34};
};

/* ---------- pedang bersarung di pinggang kiri ---------- */
// letak gagang (titik pelindung tangan) di badan tokoh: x + = kiri tokoh, z + = depan
const PINGGANG: V3 = [0.235, 0.97, 0.1];
const MIRING = 1.02; // ujung sarung condong ke belakang
// titik genggam di gagang (untuk tangan kanan), dalam koordinat badan
// dx: pedang digeser keluar bila memakai zirah, supaya sarung tidak tenggelam di dalam baju perang
const genggam = (dx: number): V3 => [PINGGANG[0] + dx, PINGGANG[1] + 0.075 * Math.cos(MIRING), PINGGANG[2] + 0.075 * Math.sin(MIRING)];

const Pedang3D: React.FC<{x: number; z: number; rot: number; dx?: number; kosong?: boolean}> = ({x, z, rot, dx = 0, kosong}) => {
  const kulit = <meshStandardMaterial color="#3A2416" roughness={0.62} />;
  const emas = <meshStandardMaterial color="#B98F45" metalness={0.85} roughness={0.32} />;
  const besi = <meshStandardMaterial color="#5B534C" metalness={0.8} roughness={0.4} />;
  return (
    <group userData={{cek: 'pedang'}} position={[x, 0, z]} rotation={[0, rot, 0]}>
      <group position={[PINGGANG[0] + dx, PINGGANG[1], PINGGANG[2]]}>
        <group rotation={[0, 0, 0.1]}>
          <group rotation={[MIRING, 0, 0]}>
            {/* sarung kulit */}
            <mesh position={[0, -0.36, 0]} castShadow>
              <boxGeometry args={[0.045, 0.68, 0.02]} />
              {kulit}
            </mesh>
            <mesh position={[0, -0.71, 0]} castShadow>
              <boxGeometry args={[0.05, 0.05, 0.026]} />
              {emas}
            </mesh>
            <mesh position={[0, -0.04, 0]} castShadow>
              <boxGeometry args={[0.052, 0.04, 0.026]} />
              {emas}
            </mesh>
            {/* pelindung tangan (tidak ada bila pedang sudah dihunus) */}
            {!kosong && <>
            <mesh position={[0, 0.0, 0]} castShadow>
              <boxGeometry args={[0.15, 0.018, 0.03]} />
              {besi}
            </mesh>
            {/* gagang dan pangkal */}
            <mesh position={[0, 0.075, 0]} castShadow>
              <cylinderGeometry args={[0.014, 0.016, 0.13, 10]} />
              {kulit}
            </mesh>
            <mesh position={[0, 0.148, 0]} castShadow>
              <sphereGeometry args={[0.022, 12, 10]} />
              {emas}
            </mesh>
            </>}
          </group>
        </group>
      </group>
    </group>
  );
};

/* ---------- padang terbuka: senja, malam, atau pagi ---------- */
export type Waktu = 'senja' | 'malam' | 'pagi';
const LANGIT: Record<Waktu, {bg: string; kabut: [number, number]; atas: string; bawah: string; hemi: number; mat: string; matI: number; matP: V3}> = {
  senja: {bg: '#E7A974', kabut: [18, 70], atas: '#F2C196', bawah: '#7A4A2C', hemi: 1.15, mat: '#FFB577', matI: 2.6, matP: [-9, 5, -10]},
  malam: {bg: '#141B2C', kabut: [12, 55], atas: '#5A70A0', bawah: '#2A2219', hemi: 0.8, mat: '#A9BFE6', matI: 1.0, matP: [6, 9, -6]},
  pagi: {bg: '#F1DDB8', kabut: [24, 90], atas: '#D6E4F0', bawah: '#E0C395', hemi: 1.45, mat: '#FFE6B8', matI: 2.9, matP: [7, 10, 6]},
};

export const Padang: React.FC<{f: number; waktu: Waktu; udara?: boolean; kemah?: boolean; children?: React.ReactNode}> = ({f, waktu, udara, kemah = true, children}) => {
  const L = LANGIT[waktu];
  const kabut: [number, number] = udara ? [L.kabut[0] + 22, L.kabut[1] + 50] : L.kabut;
  return (
    <>
      <color attach="background" args={[L.bg]} />
      <fog attach="fog" args={[L.bg, kabut[0], kabut[1]]} />
      <hemisphereLight args={[L.atas, L.bawah, L.hemi]} />
      <directionalLight position={L.matP} intensity={L.matI} color={L.mat} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9} shadow-camera-near={1} shadow-camera-far={60} shadow-bias={-0.0004} />
      <Langit3D f={f} waktu={waktu} />
      <TanahGurun warna={waktu === 'malam' ? '#8E8270' : '#E7C995'} />
      {/* bukit pasir di kejauhan */}
      {([[-14, -26, 9, 2.6, 0.2], [3, -32, 13, 3.4, -0.1], [18, -24, 8, 2.2, 0.4], [-25, -13, 7, 1.9, 0.9], [25, -10, 8, 2.3, -0.8]] as const).map(([x, z, r, h, rt], i) => (
        <BukitPasir key={i} p={[x, 0, z]} lebar={r} tinggi={h} rot={rt} warna={waktu === 'malam' ? '#7C705E' : '#E2BE85'} />
      ))}
      <Palem3D p={[-6.5, 0, -7]} f={f} seed={1} s={1.15} />
      <Palem3D p={[7.5, 0, -8.5]} f={f} seed={2} s={1.25} />
      <Palem3D p={[-9, 0, 3]} f={f} seed={3} s={1.05} />
      {/* suasana perkemahan: kemah, unta, sumur, kambing, barang bawaan, jejak kaki */}
      {kemah && <>
      <KemahBadui3D p={[-7.5, 0, -9]} rotY={0.3} f={f} />
      <KemahBadui3D p={[7.5, 0, -12.5]} rotY={-0.4} w={5} f={f} />
      <KemahBadui3D p={[12.5, 0, -3]} rotY={-1.25} w={3.6} f={f} />
      <Unta3D p={[-4.8, 0, -6.6]} rotY={0.9} f={f} />
      <Unta3D p={[9.2, 0, -6.2]} rotY={-2.2} f={f} warna="#A87C4E" seed={2} />
      <Unta3D p={[-10.5, 0, -1.5]} rotY={2.4} f={f} warna="#C29766" seed={3} />
      <Sumur3D p={[4.8, 0, -6.2]} f={f} />
      <Kambing3D p={[-8.6, tinggiGurun(-8.6, -5.4), -5.4]} rotY={0.5} f={f} seed={1} />
      <Kambing3D p={[-9.4, tinggiGurun(-9.4, -6.3), -6.3]} rotY={-0.7} f={f + 40} warna="#3A3430" seed={2} />
      <Guci3D p={[-6.1, tinggiGurun(-6.1, -7.4), -7.4]} s={1.1} />
      <Guci3D p={[-5.8, tinggiGurun(-5.8, -7.75), -7.75]} s={0.8} warna="#B9774A" />
      <Guci3D p={[5.7, tinggiGurun(5.7, -5.7), -5.7]} s={0.9} />
      <Pelana3D p={[-3.7, 0, -4.7]} rotY={0.6} />
      <Pelana3D p={[8.0, 0, -9.3]} rotY={-0.9} />
      <JejakKaki dari={[-6.5, 4.5]} ke={[-1.3, 0.5]} n={16} />
      <JejakKaki dari={[6.2, 4.0]} ke={[1.5, 0.4]} n={14} />
      <JejakKaki dari={[4.4, -5.4]} ke={[1.0, -2.2]} n={9} />
      {waktu === 'malam' && <ApiUnggun3D p={[-1.6, 0, -3.6]} f={f} />}
      </>}
      <Sebar n={110} x={[-16, 16]} z={[-16, 9]} seed={11} jenis="batu" />
      <Sebar n={40} x={[-14, 14]} z={[-14, 8]} seed={12} jenis="rumput" />
      {waktu === 'malam' ? (
        <>
          <Pendar p={[9, 14, -30]} s={5} opa={0.9} warna="#E8EEFF" />
          <Pendar p={[9, 14, -30]} s={16} opa={0.18} warna="#9FB4E0" />
          {kemah && <Lentera3D p={[-2.3, 0, -1.6]} f={f} />}
          <PasirTerbang f={f} pusat={[0, 0, 0]} sebar={[14, 0.5, 10]} n={90} warna="#8C8272" angin={0.03} />
          {kemah && <BaraApi f={f} p={[-1.6, tinggiGurun(-1.6, -3.6), -3.6]} />}
        </>
      ) : (
        <>
          <PasirTerbang f={f} pusat={[0, 0, 0]} sebar={[16, 0.6, 12]} />
          <BerkasCahaya p={[-3, 4, -3]} rot={[0.1, 0.5, -0.45]} w={3} h={9} opa={0.1} />
        </>
      )}
      {children}
    </>
  );
};

/* ---------- tokoh bersenjata (pedang di pinggang) ---------- */
type Tokoh = {putar?: number; hunus?: boolean; gK?: number; gKi?: number; rollK?: number; baju?: Baju; tegang?: boolean; tutup?: Tutup; x: number; z: number; rot: number; gamis: string; kain?: string; sorban?: boolean; jenggot?: boolean; pegang?: number; tunduk?: number; toleh?: number; fase?: number; jalan?: number; kanan?: V3 | null; kiri?: V3 | null};
const Bersenjata: React.FC<{t: Tokoh; f: number}> = ({t, f}) => {
  // pegang 0..1: tangan kanan berpindah dari sisi badan ke gagang pedang
  const sisi = lw(t.x, t.z, t.rot, [-0.17, 0.86, 0.07]);
  const baju = t.baju ?? (t.tegang ? 'perang' : 'gamis');
  const dx = baju === 'perang' ? 0.065 : 0;
  const gagang = lw(t.x, t.z, t.rot, genggam(dx));
  // tangan kiri memegang mulut sarung (lengan tidak menabrak pedang yang tergantung)
  const kiriSarung = lw(t.x, t.z, t.rot, [PINGGANG[0] + dx + 0.03, 0.92, 0.13]);
  const pg = ease(t.pegang ?? 0);
  const kanan = t.kanan !== undefined ? t.kanan : pg > 0 ? mixV(sisi, gagang, pg) : null;
  // jari menggenggam gagang / tangan saudara; pinggang berputar ke arah pedang supaya lengan tidak memotong badan
  const gg = {kanan: t.kanan !== undefined ? t.gK ?? 0 : pg, kiri: t.kiri !== undefined ? t.gKi ?? 0 : 0.7};
  const rollK = t.kanan !== undefined ? t.rollK ?? 0 : ROLL_GAGANG * pg;
  return (
    <>
      <Manusia x={t.x} z={t.z} rotY={t.rot} f={f} fase={t.fase} jalan={t.jalan} gamis={t.gamis} kain={t.kain} sorban={t.sorban} jenggot={t.jenggot} tunduk={t.tunduk} toleh={t.toleh} tangan={{kanan, kiri: t.kiri !== undefined ? t.kiri : kiriSarung}} genggam={gg} putar={t.putar ?? 0.38 * pg} putarTangan={{kanan: rollK, kiri: ROLL_SARUNG}} wajah baju={baju} tutup={t.tutup ?? 'syimagh'} varian={t.tegang ? TEGANG : undefined} />
      <Pedang3D x={t.x} z={t.z} rot={t.rot} dx={dx} kosong={t.hunus} />
    </>
  );
};

const TEGANG = {ekspresi: 'tegang' as const};
const ROLL_GAGANG = 0;
const ROLL_SARUNG = 0;
const ROLL_JABAT = Math.PI / 2;
// arah menghadap: rot 0 = menghadap +z
const HADAP_KANAN = Math.PI / 2; // menghadap +x
const HADAP_KIRI = -Math.PI / 2; // menghadap -x

/* ---------- 1. pembuka: dua kelompok berhadapan di padang senja ---------- */
const KELOMPOK_A = [
  {x: -2.6, z: 0, gamis: '#7A5C42', jenggot: true, tutup: 'helm' as Tutup},
  {x: -3.5, z: -1.0, gamis: '#8A7448', tutup: 'sorban' as Tutup},
  {x: -3.6, z: 0.9, gamis: '#6B4E36', jenggot: true, tutup: 'helm' as Tutup},
];
const KELOMPOK_B = [
  {x: 2.6, z: 0, gamis: '#3F6A7C', jenggot: true, tutup: 'sorban' as Tutup},
  {x: 3.5, z: 0.95, gamis: '#4F6E5C', tutup: 'helm' as Tutup},
  {x: 3.6, z: -0.9, gamis: '#5B5F7A', jenggot: true, tutup: 'sorban' as Tutup},
];
const DuaKelompok: React.FC<{k: Kam; lama: number; mulai: number}> = ({k, lama, mulai}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const pegang = sm(g, 30, 70);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} blur={k.udara ? 1 : 3}>
      <Padang f={g} waktu="senja" udara={k.udara}>
        {KELOMPOK_A.map((p, i) => (
          <Bersenjata key={`a${i}`} f={g + i * 23} t={{...p, rot: HADAP_KANAN, pegang: i === 0 ? pegang : 0, tegang: true}} />
        ))}
        {KELOMPOK_B.map((p, i) => (
          <Bersenjata key={`b${i}`} f={g + 40 + i * 17} t={{...p, rot: HADAP_KIRI, pegang: i === 0 ? pegang : 0, tegang: true}} />
        ))}
      </Padang>
    </Kanvas>
  );
};

/* ---------- 2. sabda: dua orang berhadapan di malam hari, tangan di gagang ---------- */
const DuaMalam: React.FC<{k: Kam; lama: number; mulai: number; fokus?: number}> = ({k, lama, mulai, fokus}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const pegang = sm(g, 20, 60);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} fokus={fokus}>
      <Padang f={g} waktu="malam">
        <Bersenjata f={g} t={{x: -0.9, z: 0, rot: HADAP_KANAN, gamis: '#7A5C42', jenggot: true, pegang, tegang: true, tutup: 'helm'}} />
        <Bersenjata f={g + 60} t={{x: 0.9, z: 0, rot: HADAP_KIRI, gamis: '#3F6A7C', jenggot: true, pegang, tutup: 'sorban', tegang: true}} />
      </Padang>
    </Kanvas>
  );
};


/* ---------- 2b. "bertemu dengan pedangnya": beradu pedang (menebas, menangkis), tidak ada yang kena ---------- */
// pedang terhunus di tangan kanan: kepalan di p, bilah searah d (dunia)
const PedangHunus: React.FC<{p: V3; d: V3}> = ({p, d}) => {
  const D = new THREE.Vector3(...d).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), D);
  return (
    <group position={p} quaternion={q}>
      <mesh position={[0, 0.0, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.016, 0.13, 10]} />
        <meshStandardMaterial color="#3A2416" roughness={0.62} />
      </mesh>
      <mesh position={[0, -0.075, 0]} castShadow>
        <sphereGeometry args={[0.022, 12, 10]} />
        <meshStandardMaterial color="#B98F45" metalness={0.85} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.075, 0]} castShadow>
        <boxGeometry args={[0.15, 0.018, 0.03]} />
        <meshStandardMaterial color="#5B534C" metalness={0.8} roughness={0.4} />
      </mesh>
      {/* bilah lurus bermata dua, meruncing di ujung */}
      <mesh position={[0, 0.075 + 0.37, 0]} scale={[1, 1, 0.18]} castShadow>
        <cylinderGeometry args={[0.018, 0.024, 0.74, 4]} />
        <meshStandardMaterial color="#C9CDD2" metalness={0.95} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.075 + 0.74 + 0.035, 0]} scale={[1, 1, 0.18]}>
        <coneGeometry args={[0.018, 0.07, 4]} />
        <meshStandardMaterial color="#C9CDD2" metalness={0.95} roughness={0.2} />
      </mesh>
    </group>
  );
};
const arah = (rot: number, l: V3): V3 => lw(0, 0, rot, l);
const nrm = (v: V3): V3 => {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
};
const SIAGA = {t: [-0.27, 1.12, 0.42] as V3, d: [0.05, 0.8, 0.6] as V3};
const ANGKAT = {t: [-0.14, 1.66, 0.06] as V3, d: [0.25, 0.5, -0.83] as V3};
// pose satu petarung: a = siaga→angkat (0..1), b = tebas/tangkis ke titik temu (0..1)
const posePetarung = (x: number, rot: number, a: number, b: number, temu: V3, tinggiTangan: number) => {
  const tS = lw(x, 0, rot, SIAGA.t);
  const tA = lw(x, 0, rot, ANGKAT.t);
  const tB = lw(x, 0, rot, [-0.08, tinggiTangan, 0.4]);
  const dS = arah(rot, SIAGA.d);
  const dA = arah(rot, ANGKAT.d);
  const t0 = mixV(tS, tA, a);
  const d0 = nrm(mixV(dS, dA, a));
  const tangan = mixV(t0, tB, b);
  const dB = nrm([temu[0] - tangan[0], temu[1] - tangan[1], temu[2] - tangan[2]]);
  const d = nrm(mixV(d0, dB, b));
  // kepalan di tangan; bilah dimulai dari kepalan
  return {tangan, d};
};
const DUEL_X = 0.86;
// bilah setengah tebal + jarak aman: bilah saling menempel di titik temu, tidak saling menembus
const SENTUH = 0.006;
const R_BILAH = 0.022;
export const poseDuel = (f: number) => {
  // babak 1: A mengangkat dan menebas, B menangkis; babak 2: B menebas, A menangkis
  const aA = ease(sm(f, 22, 46)) * (1 - ease(sm(f, 52, 64)));
  const bA = ease(sm(f, 52, 64)) * (1 - ease(sm(f, 108, 132))) + ease(sm(f, 160, 174));
  const aB = ease(sm(f, 130, 154)) * (1 - ease(sm(f, 160, 174)));
  const bB = ease(sm(f, 54, 66)) * (1 - ease(sm(f, 108, 132))) + ease(sm(f, 160, 174));
  // titik temu bilah, sedikit bergeser saat saling menekan
  const tekan = Math.sin(f / 7) * 0.012;
  const temu1: V3 = [0.02 + tekan, 1.6, 0.0];
  const temu2: V3 = [-0.02 - tekan, 1.52, 0.02];
  const temu = f < 120 ? temu1 : temu2;
  // langkah kecil: maju saat menebas, mundur saat lepas
  const xA = -DUEL_X + 0.08 * ease(sm(f, 50, 64)) * (1 - ease(sm(f, 110, 134))) + 0.03 * ease(sm(f, 158, 172));
  const xB = DUEL_X - 0.03 * ease(sm(f, 52, 66)) * (1 - ease(sm(f, 110, 134))) - 0.08 * ease(sm(f, 158, 172));
  const hA = f < 120 ? 1.38 : 1.22;
  const hB = f < 120 ? 1.22 : 1.38;
  // putaran pertama: arah bilah kasar; lalu geser titik temu masing-masing ke sisi berlawanan (tegak lurus kedua bilah)
  const A0 = posePetarung(xA, HADAP_KANAN, aA, bA, temu, hA);
  const B0 = posePetarung(xB, HADAP_KIRI, aB, bB, temu, hB);
  const n = new THREE.Vector3(...A0.d).cross(new THREE.Vector3(...B0.d));
  if (n.lengthSq() < 1e-6) n.set(0, 0, 1);
  n.normalize();
  // tebal bilah ke arah n (penampang belah ketupat: lebar 0,021, tebal 0,18 x lebar) -> jarak sumbu = jumlah tebal + celah kecil
  const tebal = (d: V3) => {
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
    const ax = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
    const az = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    return Math.max(R_BILAH * Math.abs(ax.dot(n)), R_BILAH * 0.18 * Math.abs(az.dot(n)));
  };
  // selama ayunan datang, tiap bilah tetap di sisinya sendiri (baru merapat saat benar-benar beradu)
  const jA = tebal(A0.d) + SENTUH + 0.08 * (1 - bA);
  const jB = tebal(B0.d) + SENTUH + 0.08 * (1 - bB);
  const tA: V3 = [temu[0] + n.x * jA, temu[1] + n.y * jA, temu[2] + n.z * jA];
  const tB: V3 = [temu[0] - n.x * jB, temu[1] - n.y * jB, temu[2] - n.z * jB];
  const A = posePetarung(xA, HADAP_KANAN, aA, bA, tA, hA);
  const B = posePetarung(xB, HADAP_KIRI, aB, bB, tB, hB);
  return {aA, bA, aB, bB, xA, xB, A, B, temu};
};
const Duel: React.FC<{k: Kam; lama: number}> = ({k, lama}) => {
  const f = useCurrentFrame();
  const c = kamera(k, f, lama);
  const {aA, bA, aB, bB, xA, xB, A, B, temu} = poseDuel(f);
  // kilau kecil di titik temu saat bilah beradu, pudar pelan (tidak berkedip)
  const kilau = Math.max(0, 1 - Math.abs(f - 66) / 14) + Math.max(0, 1 - Math.abs(f - 175) / 14);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Padang f={f + 376} waktu="malam" kemah={false}>
        <ApiUnggun3D p={[-3.2, 0, -3.4]} f={f} />
        <KemahBadui3D p={[-6.5, 0, -7.5]} rotY={0.5} f={f} />
        <Bersenjata f={f + 376} t={{x: xA, z: 0, rot: HADAP_KANAN, gamis: '#7A5C42', jenggot: true, tegang: true, tutup: 'helm', hunus: true, kanan: A.tangan, gK: 0.9, rollK: 0, putar: 0.3 + 0.2 * aA + 0.1 * bA, tunduk: -0.08 * aA + 0.06 * bA}} />
        <PedangHunus p={A.tangan} d={A.d} />
        <Bersenjata f={f + 436} t={{x: xB, z: 0, rot: HADAP_KIRI, gamis: '#3F6A7C', jenggot: true, tutup: 'sorban', tegang: true, hunus: true, kanan: B.tangan, gK: 0.9, rollK: 0, putar: 0.3 + 0.2 * aB + 0.1 * bB, tunduk: -0.08 * aB + 0.06 * bB}} />
        <PedangHunus p={B.tangan} d={B.d} />
        {kilau > 0 && <Pendar p={temu} s={0.35 * kilau} opa={0.6 * kilau} warna="#FFE2A0" />}
      </Padang>
    </Kanvas>
  );
};

/* ---------- 3. Abu Bakrah bertanya kepada Rasulullah ﷺ di depan masjid ---------- */
const Bertanya: React.FC<{k: Kam; lama: number}> = ({k, lama}) => {
  const f = useCurrentFrame();
  const c = kamera(k, f, lama);
  // tangan kanan sedikit terangkat saat bertanya, kepala memiring
  const x = 1.75, z = -10.2, rot = Math.PI;
  const sisi = lw(x, z, rot, [-0.17, 0.86, 0.07]);
  const tanya = lw(x, z, rot, [-0.16, 1.08, 0.3]);
  const angkat = ease(sm(f, 20, 45)) - ease(sm(f, 120, 150));
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <DuniaLuar tg={f + 400} kisah={false} lapang bayangLebar={12}>
        <SosokNur3D p={[2, 0, -11.55]} f={f} kuat={0.95} />
        <NamaNur3D p={[2, 1.2, -11.55]} lebar={0.3} />
        <Pendar p={[2, 2.0, -12.2]} s={9} opa={0.2} warna="#FFE7B0" />
        <Manusia x={x} z={z} rotY={rot} f={f} gamis="#6E5A44" jenggot wajah tutup="sorban" tangan={{kanan: angkat > 0 ? mixV(sisi, tanya, angkat) : null}} toleh={0.04 * angkat} tunduk={0.04 + 0.03 * Math.sin(f / 20) * angkat} />
      </DuniaLuar>
    </Kanvas>
  );
};

/* ---------- 4. niat yang tersembunyi: satu orang sendirian, menggenggam gagang ---------- */
const NiatTersembunyi: React.FC<{k: Kam; lama: number}> = ({k, lama}) => {
  const f = useCurrentFrame();
  const c = kamera(k, f, lama);
  const pegang = 0.35 + 0.65 * sm(f, 10, 50);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Padang f={f} waktu="malam">
        <Bersenjata f={f} t={{x: 0, z: 0, rot: 0.35, gamis: '#3F6A7C', jenggot: true, tutup: 'sorban', tegang: true, pegang, tunduk: 0.12 * ease(sm(f, 30, 90))}} />
        {/* bara merah redup di dada: niat buruk yang disimpan */}
        <Pendar p={lw(0, 0, 0.35, [0.02, 1.22, 0.16])} s={0.5 + 0.1 * Math.sin(f / 9)} opa={0.35 * ease(sm(f, 40, 100))} warna="#C2412B" />
      </Padang>
    </Kanvas>
  );
};

/* ---------- 5. berdamai: dua saudara saling mendekat dan berjabat tangan ---------- */
const jA = buatJalur([[-1.45, 0.0], [-0.9, 0.02], [-0.4, 0.0]]);
const jB = buatJalur([[1.45, 0.0], [0.9, -0.02], [0.4, 0.0]]);
const JABAT0 = 120; // frame (sejak adegan mulai) tangan mulai terulur
const Berdamai: React.FC<{k: Kam; lama: number; mulai: number}> = ({k, lama, mulai}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const gA = gerak(g, 10, jA.len, 0.02);
  const gB = gerak(g, 16, jB.len, 0.02);
  const pA = jA.at(gA.d);
  const pB = jB.at(gB.d);
  // tangan kanan bertemu di tengah, sedikit di depan dada
  const temu: V3 = [mix(pA.x, pB.x, 0.5), 1.0, 0.03];
  const uluran = ease(sm(g, JABAT0, JABAT0 + 25));
  const goyang = uluran * Math.sin(Math.max(0, g - JABAT0 - 25) / 6) * 0.025 * (1 - sm(g, JABAT0 + 60, JABAT0 + 80));
  const tA = mixV(lw(pA.x, pA.z, HADAP_KANAN, [-0.17, 0.86, 0.07]), [temu[0] - 0.012, temu[1] + goyang, 0.008], uluran);
  const tB = mixV(lw(pB.x, pB.z, HADAP_KIRI, [-0.17, 0.86, 0.07]), [temu[0] + 0.012, temu[1] + goyang, -0.008], uluran);
  // tangan kiri menyentuh lengan saudaranya setelah berjabat
  const peluk = ease(sm(g, JABAT0 + 45, JABAT0 + 75));
  const kiriA = peluk > 0 ? mixV(lw(pA.x, pA.z, HADAP_KANAN, [0.17, 0.86, 0.07]), lw(pB.x, pB.z, HADAP_KIRI, [-0.2, 1.18, 0.02]), peluk * 0.85) : null;
  const angguk = isyaratKepala('angguk', g - (JABAT0 + 30));
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} blur={k.udara ? 1 : 3}>
      <Padang f={g} waktu="pagi" udara={k.udara}>
        <Bersenjata f={g} t={{x: pA.x, z: pA.z, rot: HADAP_KANAN, gamis: '#7A5C42', jenggot: true, baju: 'polos', fase: (Math.PI * gA.d) / STEP, jalan: gA.j, kanan: uluran > 0 ? tA : null, gK: uluran * 0.6, rollK: ROLL_JABAT * uluran, kiri: kiriA, gKi: peluk * 0.5, tunduk: angguk.tunduk, toleh: angguk.toleh}} />
        <Bersenjata f={g + 60} t={{x: pB.x, z: pB.z, rot: HADAP_KIRI, gamis: '#3F6A7C', jenggot: true, tutup: 'sorban', fase: (Math.PI * gB.d) / STEP, jalan: gB.j, kanan: uluran > 0 ? tB : null, gK: uluran * 0.6, rollK: ROLL_JABAT * uluran, tunduk: angguk.tunduk * 0.8, toleh: -angguk.toleh * 0.8}} />
        {/* saudara ketiga yang mendamaikan, berdiri di belakang */}
        <Manusia x={0.1} z={-1.5} rotY={0} f={g + 30} gamis="#EFEBE2" baju="bisht" luar="#3A2E24" kain="#E4D7BC" jenggot wajah tutup="ghutra" toleh={0.15 * Math.sin(g / 70)} />
      </Padang>
    </Kanvas>
  );
};

/* ---------- susunan gambar (frame video kisah; teks dari hadist.json) ---------- */
type Shot = {dari: number; sampai: number; isi: (lama: number) => React.ReactNode; redup?: boolean};
const SHOT: Shot[] = [
  // 0–5,58 dtk: pembuka — dari balik bahu kelompok kiri (rendah), lalu gambar udara isometrik
  {dari: 0, sampai: 100, isi: (l) => <DuaKelompok lama={l} mulai={0} k={{a: [-6.2, 0.6, 2.9], b: [-5.6, 0.66, 2.6], la: [2.8, 1.2, -0.3], lb: [2.8, 1.15, -0.3]}} />},
  {dari: 100, sampai: 167, isi: (l) => <DuaKelompok lama={l} mulai={92} k={{udara: true, fov: 20, a: [-15, 15, 2.4], b: [-14.4, 14.2, 4.2], la: [0, 0.6, 0], lb: [0, 0.6, 0]}} />},
  // 5,58–25,2 dtk: sabda di malam hari (mundur, lalu dekat ke tangan di gagang)
  {dari: 167, sampai: 543, redup: true, isi: (l) => <DuaMalam lama={l} mulai={0} k={{a: [-2.2, 1.45, 4.4], b: [-2.9, 1.65, 5.8], la: [0, 1.75, 0], lb: [0, 1.7, 0]}} />},
  {dari: 543, sampai: 756, redup: true, isi: (l) => <Duel lama={l} k={{a: [2.9, 1.75, 3.9], b: [2.5, 1.7, 3.6], la: [0, 1.75, 0], lb: [0, 1.72, 0], fov: 40}} />},
  // 25,2–30,64 dtk: Abu Bakrah bertanya (dari samping)
  {dari: 756, sampai: 919, redup: true, isi: (l) => <Bertanya lama={l} k={{a: [5.6, 1.7, -7.5], b: [5.2, 1.7, -7.2], la: [1.9, 1.35, -10.9], lb: [1.9, 1.35, -10.9]}} />},
  // 30,64–36,08 dtk: niat tersembunyi (kamera maju pelan)
  {dari: 919, sampai: 1082, redup: true, isi: (l) => <NiatTersembunyi lama={l} k={{a: [1.0, 1.4, 3.6], b: [0.7, 1.3, 2.4], la: [0, 1.15, 0], lb: [0, 1.15, 0]}} />},
  // 36,08–45,2 dtk: pelajaran — berdamai (geser, rendah, memutar)
  {dari: 1082, sampai: 1189, redup: true, isi: (l) => <Berdamai lama={l} mulai={0} k={{a: [-3.4, 1.6, 5.0], b: [-1.6, 1.6, 5.6], la: [0, 1.75, 0], lb: [0, 1.75, 0]}} />},
  {dari: 1189, sampai: 1260, redup: true, isi: (l) => <Berdamai lama={l} mulai={107} k={{a: [0.9, 0.8, 3.3], b: [0.8, 0.85, 3.0], la: [0, 1.6, 0], lb: [0, 1.6, 0]}} />},
  {dari: 1260, sampai: 1356, redup: true, isi: (l) => <Berdamai lama={l} mulai={178} k={{a: [2.6, 1.45, 2.6], b: [1.6, 1.45, 3.2], la: [0, 1.7, 0], lb: [0, 1.7, 0]}} />},
  // 45,2 dtk–akhir: penutup — gambar udara isometrik, naik pelan
  {dari: 1356, sampai: DURASI_3D_44, redup: true, isi: (l) => <Berdamai lama={l} mulai={274} k={{udara: true, fov: 16, a: [-12, 12.5, 10], b: [-12.6, 14, 9.2], la: [0, 0.7, 0], lb: [0, 0.6, 0]}} />},
];

const Redup: React.FC = () => <AbsoluteFill style={{background: '#1A140F', opacity: 0.35}} />;

const AWAL = 8;
const SAPU = 9; // sapuan emas dipercepat (dulu 14)
const Lapis: React.FC<{dari: number; sampai: number; akhir: boolean; children: React.ReactNode; redup?: boolean}> = ({dari, sampai, akhir, children, redup}) => {
  const mulai = Math.max(0, dari - AWAL);
  const g = 4;
  const lama = sampai - mulai + (akhir ? 0 : SAPU - g);
  const isi = (
    <AbsoluteFill>
      {children}
      {redup && <Redup />}
    </AbsoluteFill>
  );
  return (
    <Sequence from={mulai} durationInFrames={lama} layout="none">
      {akhir ? isi : <SapuL a={sampai - mulai - g} b={sampai - mulai - g + SAPU}>{isi}</SapuL>}
    </Sequence>
  );
};

export const Latar3D44: React.FC = () => (
  <AbsoluteFill style={{background: '#1a100a'}}>
    <AbsoluteFill style={{filter: 'saturate(1.06) contrast(1.05)'}}>
      {[...SHOT].reverse().map((s, i) => {
        const mulai = Math.max(0, s.dari - AWAL);
        return (
          <Lapis key={s.dari} dari={s.dari} sampai={s.sampai} akhir={i === 0} redup={s.redup}>
            {s.isi(s.sampai - mulai)}
          </Lapis>
        );
      })}
    </AbsoluteFill>
    <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(255,214,150,0.10) 0%, rgba(255,255,255,0) 45%, rgba(40,20,0,0.10) 100%)', mixBlendMode: 'soft-light'}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,8,0,0.4) 100%)'}} />
  </AbsoluteFill>
);

export const Hadist3D44: React.FC = () => {
  const siap = usePramuatPH();
  if (!siap) return <AbsoluteFill style={{background: '#1a100a'}} />;
  return (
    <AbsoluteFill>
      <Latar3D44 />
      <HadistShorts index={43} tanpaLatar />
    </AbsoluteFill>
  );
};
