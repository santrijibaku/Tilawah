import React from 'react';
import {AbsoluteFill, Sequence, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Pendar, PasirTerbang} from './Detail3D';
import {Kantong3D, Rasul3D} from './Objek3D';
import {usePramuatPH} from './PolyHaven';
import {HadistShorts} from './HadistShorts';
import {Manusia, Ruang3D, V3, ease, mix, mixV, sm} from './Dunia3D';
import {Kanvas, SapuL, STEP, angLerp, buatJalur, gerak, lw} from './Uji3D';
import {CahayaMasjid, MasjidDalam3D, SHAF_Z} from './MasjidDalam3D';
import {Padang} from './Video3D44';
import {PohonGurun3D} from './Pohon3D';

// VIDEO 46 VERSI 3D (Riyadus no. 11: Allah mencatat kebaikan dan keburukan — hadits qudsi, dari Ibnu Abbas).
// Teks, kartu, dan suara diambil utuh dari HadistShorts (hadist.json, index 45). Yang diganti hanya latar.
// Adab: Allah tidak digambarkan dalam bentuk apa pun (cukup langit malam dan cahaya). Nabi ﷺ = Rasul3D baku.
// Tidak ada adegan mencuri: tokoh hanya mengulurkan tangan lalu menariknya kembali dan pergi (niat buruk ditinggalkan).
// "Dicatat" digambarkan sebagai lambang: bola cahaya emas naik (kebaikan), satu titik kelabu kecil (satu keburukan).

export const DURASI_3D_46 = 1929; // 64.3 detik

type Kam = {a: V3; b: V3; la: V3; lb: V3; fov?: number};
const kamera = (k: Kam, f: number, lama: number): {pos: V3; look: V3; fov: number} => {
  const t = ease(sm(f, 0, lama));
  return {pos: mixV(k.a, k.b, t), look: mixV(k.la, k.lb, t), fov: k.fov ?? 34};
};

const TOKOH = {gamis: '#5E7C6A', kain: '#EAE0CC', dalam: '#EFE6D4'};

/* ---------- lambang: bola cahaya naik ---------- */
// n bola mulai dari titik p0, muncul bergiliran (jeda), naik pelan sambil bergoyang, lalu memudar tinggi di atas
const BolaNaik: React.FC<{p0: V3; f: number; mulai: number; n?: number; jeda?: number; sebar?: number; warna?: string; besar?: number}> = ({p0, f, mulai, n = 1, jeda = 6, sebar = 0.25, warna = '#FFD78A', besar = 1}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const u = (f - mulai - i * jeda) / 120;
      if (u <= 0 || u > 1) return null;
      const a = sm(u, 0, 0.1) * (1 - sm(u, 0.7, 1));
      const r = Math.sin(i * 12.9898) * 43758.5453;
      const fr = r - Math.floor(r);
      const ang = fr * Math.PI * 2;
      const rad = sebar * Math.sqrt(fr);
      const p: V3 = [p0[0] + Math.cos(ang) * rad + Math.sin(u * 5 + i) * 0.05, p0[1] + ease(u) * 2.2, p0[2] + Math.sin(ang) * rad];
      return (
        <group key={i}>
          <mesh position={p}>
            <sphereGeometry args={[0.035 * besar, 12, 10]} />
            <meshBasicMaterial color={warna} transparent opacity={a} toneMapped={false} />
          </mesh>
          <Pendar p={p} s={0.35 * besar} opa={0.6 * a} warna={warna} />
        </group>
      );
    })}
  </>
);

/* ---------- 1. kamar malam: berniat bersedekah ---------- */
const Kamar: React.FC<{k: Kam; lama: number; mulai: number; bola?: number; dada?: boolean}> = ({k, lama, mulai, bola = 0, dada}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  const x = 0;
  const z = 0.45;
  const rot = 0;
  // dua tangan memegang kantong di pangkuan
  const kantong = lw(x, z, rot, [0, 0.36, 0.32]);
  const kanan = lw(x, z, rot, [-0.06, 0.36, 0.3]);
  const kiri = lw(x, z, rot, [0.06, 0.36, 0.3]);
  const niat = ease(sm(f, 15, 70));
  const dadaP = lw(x, z, rot, [0, 0.72, 0.18]);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <color attach="background" args={['#140D08']} />
      <hemisphereLight args={['#6A5440', '#2A1A10', 0.9]} />
      <directionalLight position={[2, 4, 6]} intensity={0.35} color="#8FA2C8" />
      <Ruang3D f={g} />
      <Manusia x={x} z={z} rotY={rot} f={g} duduk={1} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup="sorban" tangan={{kanan, kiri}} genggam={{kanan: 0.5, kiri: 0.5}} tunduk={0.12 + 0.05 * Math.sin(g / 60)} />
      <Kantong3D p={kantong} f={g} s={0.9} />
      {(dada || bola > 0) && <Pendar p={dadaP} s={0.6 + 0.06 * Math.sin(g / 9)} opa={0.55 * niat} warna="#FFE2A0" />}
      {bola > 0 && <BolaNaik p0={dadaP} f={f} mulai={40} n={bola} />}
    </Kanvas>
  );
};

/* ---------- 2. perkemahan malam: niat buruk ditinggalkan ---------- */
// kantong orang lain di atas peti kayu; tokoh mendekat, mengulurkan tangan, menariknya kembali, lalu pergi
const PETI: V3 = [-4.2, 0, -2.6];
const DEKAT = buatJalur([[-0.6, 1.0], [-2.3, -0.9], [-3.55, -2.05]]);
const PERGI = buatJalur([[-3.55, -2.05], [-2.1, 0.0], [0.4, 2.4]]);
const T_SAMPAI = 70; // frame (waktu cerita) tokoh berhenti di depan peti
const T_ULUR = [78, 104, 118, 146] as const; // mulai ulur, puncak, mulai tarik, selesai tarik
const T_PERGI = 160;
const Peti: React.FC<{f: number}> = ({f}) => (
  <group>
    <mesh position={[PETI[0], 0.42, PETI[2]]} castShadow receiveShadow>
      <boxGeometry args={[0.6, 0.84, 0.45]} />
      <meshStandardMaterial color="#6B4A2E" roughness={0.9} />
    </mesh>
    {[-0.2, 0.2].map((dz) => (
      <mesh key={dz} position={[PETI[0], 0.42, PETI[2] + dz]} castShadow>
        <boxGeometry args={[0.62, 0.86, 0.03]} />
        <meshStandardMaterial color="#4F3520" roughness={0.9} />
      </mesh>
    ))}
    <Kantong3D p={[PETI[0] + 0.05, 1.0, PETI[2] + 0.05]} f={f} s={0.9} />
  </group>
);
const tokohNiat = (g: number) => {
  // tiba di depan peti
  const m1 = gerak(g, 0, DEKAT.len, 0.035);
  if (g < T_PERGI) {
    const p = DEKAT.at(m1.d);
    const hadapPeti = Math.atan2(PETI[0] - p.x, PETI[2] - p.z);
    const rot = angLerp(p.rot, hadapPeti, ease(sm(g, T_SAMPAI - 12, T_SAMPAI + 6)));
    const ulur = ease(sm(g, T_ULUR[0], T_ULUR[1])) * (1 - ease(sm(g, T_ULUR[2], T_ULUR[3])));
    const putarPergi = 0;
    return {x: p.x, z: p.z, rot: angLerp(rot, PERGI.at(0.2).rot, putarPergi), j: m1.j, fase: (Math.PI * m1.d) / STEP, ulur, tunduk: 0.08 + 0.12 * ease(sm(g, T_ULUR[2], T_PERGI))};
  }
  const m2 = gerak(g, T_PERGI, PERGI.len, 0.035);
  const p = PERGI.at(m2.d);
  const pAwal = DEKAT.at(DEKAT.len);
  const hadapPeti = Math.atan2(PETI[0] - pAwal.x, PETI[2] - pAwal.z);
  return {x: p.x, z: p.z, rot: angLerp(hadapPeti, p.rot, ease(sm(g, T_PERGI, T_PERGI + 16))), j: m2.j, fase: (Math.PI * (DEKAT.len + m2.d)) / STEP, ulur: 0, tunduk: 0.12 - 0.08 * ease(sm(g, T_PERGI, T_PERGI + 40))};
};
const Kemah: React.FC<{k: Kam; lama: number; mulai: number; bola?: boolean; ikut?: boolean}> = ({k, lama, mulai, bola, ikut}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const t = tokohNiat(g);
  let c = kamera(k, f, lama);
  if (ikut) {
    // kamera mengikuti dari depan-samping saat tokoh pergi
    const maju: V3 = [Math.sin(t.rot), 0, Math.cos(t.rot)];
    c = {pos: [t.x + maju[0] * 3.2 + 1.0, 1.9, t.z + maju[2] * 3.2 - 0.4], look: [t.x, 1.1, t.z], fov: 36};
  }
  const istirahat = lw(t.x, t.z, t.rot, [-0.17, 0.86, 0.07]);
  const sasaran = mixV(lw(t.x, t.z, t.rot, [-0.12, 1.0, 0.32]), [PETI[0] + 0.12, 1.02, PETI[2] + 0.2], 0.55);
  const kanan = t.ulur > 0.001 ? mixV(istirahat, sasaran, t.ulur) : null;
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Padang f={g} waktu="malam">
        <Peti f={g} />
        <Manusia x={t.x} z={t.z} rotY={t.rot} f={g} fase={t.fase} jalan={t.j} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup="sorban" tangan={{kanan}} genggam={{kanan: 0.15 * t.ulur}} tunduk={t.tunduk} />
        {bola && <BolaNaik p0={[t.x, 1.75, t.z]} f={g} mulai={T_ULUR[3] - 6} n={1} besar={1.3} />}
        <PohonGurun3D p={[-6.2, 0, 1.4]} f={g} jenis="akasia" seed={7} />
        <PohonGurun3D p={[2.6, 0, -4.2]} f={g} jenis="semak" seed={8} />
      </Padang>
    </Kanvas>
  );
};

/* ---------- 3. memberi sedekah di depan kemah ---------- */
const Memberi: React.FC<{lama: number}> = ({lama}) => {
  const f = useCurrentFrame();
  const c = kamera({a: [2.2, 1.5, 3.4], b: [1.9, 1.45, 3.0], la: [0.05, 1.05, 0], lb: [0.05, 1.1, 0], fov: 32}, f, lama);
  const A = {x: 0.55, z: 0, rot: -Math.PI / 2};
  const B = {x: -0.42, z: 0, rot: Math.PI / 2};
  const serah = ease(sm(f, 10, 40));
  const terima = ease(sm(f, 30, 50));
  const lepas = ease(sm(f, 58, 80));
  const temu: V3 = [0.07, 1.0, 0.02];
  const kA = mixV(mixV(lw(A.x, A.z, A.rot, [0, 0.98, 0.3]), temu, serah), lw(A.x, A.z, A.rot, [-0.17, 0.86, 0.07]), lepas);
  const kB = mixV(lw(B.x, B.z, B.rot, [-0.17, 0.86, 0.07]), [temu[0] - 0.02, temu[1] - 0.04, temu[2] + 0.03], terima);
  const kBpeluk = mixV(kB, lw(B.x, B.z, B.rot, [0, 1.05, 0.28]), lepas);
  const kantong: V3 = f < 58 ? (serah < 1 ? mixV(lw(A.x, A.z, A.rot, [0, 0.98, 0.3]), temu, serah) : temu) : mixV(temu, lw(B.x, B.z, B.rot, [0, 1.05, 0.28]), lepas);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <Padang f={f + 400} waktu="malam">
        <Manusia x={A.x} z={A.z} rotY={A.rot} f={f} gamis={TOKOH.gamis} kain={TOKOH.kain} dalam={TOKOH.dalam} jenggot wajah tutup="sorban" tangan={{kanan: kA, kiri: lw(A.x, A.z, A.rot, [0.06, 0.98, 0.28])}} genggam={{kanan: 0.6 * (1 - lepas), kiri: 0.4}} tunduk={0.1} />
        <Manusia x={B.x} z={B.z} rotY={B.rot} f={f + 50} gamis="#9C8B6E" baju="kerja" kain="#D9CDB6" wajah tutup="ikat" tangan={{kanan: kBpeluk, kiri: mixV(lw(B.x, B.z, B.rot, [0.17, 0.86, 0.07]), lw(B.x, B.z, B.rot, [0.05, 1.03, 0.29]), lepas)}} genggam={{kanan: 0.6 * terima, kiri: 0.4 * lepas}} tunduk={0.14} />
        <Kantong3D p={kantong} f={f} s={0.9} />
        {/* sepuluh, lalu berlipat-lipat: aliran bola cahaya */}
        <BolaNaik p0={[0.07, 1.15, 0.25]} f={f} mulai={64} n={10} jeda={5} sebar={0.3} />
        <BolaNaik p0={[0.07, 1.15, 0.25]} f={f} mulai={118} n={28} jeda={1.6} sebar={0.4} />
      </Padang>
    </Kanvas>
  );
};

/* ---------- 4. masjid: sabda Nabi ﷺ ---------- */
const JX = [-3.4, -2.4, -0.6, 0.6, 2.4, 3.4];
const WARNA = ['#D9CDB4', '#8FA6A0', '#C9B48A', '#EFE6D2', '#B7C5BE', '#A88F6E'];
export const Sabda: React.FC<{lama: number}> = ({lama}) => {
  const f = useCurrentFrame();
  const c = kamera({a: [-1.4, 1.5, -1.4], b: [-1.1, 1.4, -2.6], la: [0, 1.05, -9], lb: [0, 1.1, -9]}, f, lama);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov}>
      <CahayaMasjid />
      <MasjidDalam3D f={f} />
      <Rasul3D p={[0, 0, -9.1]} f={f} kuat={mix(0.85, 1, ease(sm(f, 0, 30)))} />
      {[1, 2].map((r) =>
        JX.map((x, i) => {
          const z = SHAF_Z[r];
          return <Manusia key={`${r}-${i}`} x={x} z={z} rotY={Math.PI} f={f + i * 17 + r * 40} duduk={1} gamis={WARNA[(i + r) % 6]} jenggot={i % 3 !== 1} wajah tutup={(['sorban', 'peci', 'ghutra'] as const)[(i + r) % 3]} tangan={{kanan: lw(x, z, Math.PI, [-0.14, 0.27, 0.3]), kiri: lw(x, z, Math.PI, [0.14, 0.27, 0.3])}} tunduk={0.08} />;
        }),
      )}
    </Kanvas>
  );
};

/* ---------- 5. langit malam di atas perkemahan ---------- */
const Langit: React.FC<{k: Kam; lama: number; mulai: number; banyak?: boolean; noda?: boolean}> = ({k, lama, mulai, banyak, noda}) => {
  const f = useCurrentFrame();
  const g = f + mulai;
  const c = kamera(k, f, lama);
  return (
    <Kanvas pos={c.pos} look={c.look} fov={c.fov} blur={1}>
      <Padang f={g} waktu="malam">
        <PohonGurun3D p={[-3.2, 0, 2.5]} f={g} jenis="akasia" seed={9} s={1.1} />
        <PohonGurun3D p={[3.6, 0, 1.2]} f={g} jenis="bidara" seed={10} />
        {banyak && <BolaNaik p0={[-0.6, 1.2, -1]} f={f} mulai={6} n={60} jeda={1.4} sebar={1.6} />}
        {noda && (
          // satu titik kelabu kecil yang tidak bertambah
          <group position={[1.1, 1.9 + 0.03 * Math.sin(g / 20), -1.2]}>
            <mesh>
              <sphereGeometry args={[0.03, 12, 10]} />
              <meshBasicMaterial color="#5A5550" transparent opacity={0.85 * ease(sm(f, 6, 30))} />
            </mesh>
          </group>
        )}
        <PasirTerbang f={g} pusat={[0, 0, 0]} sebar={[10, 0.4, 8]} n={50} warna="#8C8272" angin={0.03} />
      </Padang>
    </Kanvas>
  );
};

/* ---------- susunan gambar (frame video kisah; teks dari hadist.json) ---------- */
type Shot = {dari: number; sampai: number; isi: (lama: number) => React.ReactNode};
const SHOT: Shot[] = [
  // 0–4,2 dtk: "Baru berniat baik saja, sudah dicatat pahala."
  {dari: 0, sampai: 127, isi: (l) => <Kamar lama={l} mulai={0} bola={1} k={{a: [0.5, 1.15, 3.2], b: [0.35, 1.05, 2.6], la: [0, 0.75, 0.4], lb: [0, 0.8, 0.4]}} />},
  // 4,2–7,5: "Bahkan niat buruk yang ditinggalkan pun."
  {dari: 127, sampai: 225, isi: (l) => <Kemah lama={l} mulai={60} k={{a: [-7.4, 1.75, 0.6], b: [-7.0, 1.7, 0.2], la: [-3.6, 0.95, -2.1], lb: [-3.6, 0.95, -2.1], fov: 42}} />},
  // 7,5–13,7: sabda dari Rabb-nya
  {dari: 225, sampai: 412, isi: (l) => <Sabda lama={l} />},
  // 13,7–18,9: Allah mencatat kebaikan dan keburukan — langit malam (tanpa sosok)
  {dari: 412, sampai: 568, isi: (l) => <Langit lama={l} mulai={0} k={{a: [0, 1.4, 6], b: [0, 1.6, 5.4], la: [0, 2.2, -6], lb: [0, 6.5, -10]}} />},
  // 18,9–26,9: bacaan Arab — perkemahan malam dari udara
  {dari: 568, sampai: 807, isi: (l) => <Langit lama={l} mulai={200} k={{a: [12, 11, 12], b: [10.5, 10, 10.5], la: [0, 0.5, -3], lb: [-0.5, 0.6, -3.5], fov: 30}} />},
  // 26,9–33: berniat baik belum dilakukan — satu kebaikan sempurna
  {dari: 807, sampai: 989, isi: (l) => <Kamar lama={l} mulai={200} bola={1} k={{a: [1.4, 1.3, 2.6], b: [1.1, 1.2, 2.2], la: [0, 0.8, 0.4], lb: [0, 0.85, 0.4]}} />},
  // 33–38,8: dilakukan — sepuluh hingga tujuh ratus kali lipat
  {dari: 989, sampai: 1164, isi: (l) => <Memberi lama={l} />},
  // 38,8–45,1: niat buruk tidak jadi — satu kebaikan sempurna
  {dari: 1164, sampai: 1354, isi: (l) => <Kemah lama={l} mulai={0} bola k={{a: [-7.5, 1.8, 0.7], b: [-7.1, 1.75, 0.3], la: [-3.5, 1.05, -2.0], lb: [-3.5, 1.1, -2.0], fov: 42}} />},
  // 45,1–49,2: jika dilakukan — hanya satu keburukan
  {dari: 1354, sampai: 1476, isi: (l) => <Langit lama={l} mulai={400} noda k={{a: [2.4, 1.8, 1.6], b: [2.2, 1.85, 1.2], la: [1.1, 1.9, -1.2], lb: [1.1, 1.9, -1.2], fov: 30}} />},
  // 49,2–52,1: niat baik itu sudah berharga
  {dari: 1476, sampai: 1563, isi: (l) => <Kamar lama={l} mulai={400} dada k={{a: [0.6, 1.12, 3.1], b: [0.5, 1.08, 2.8], la: [0, 0.75, 0.45], lb: [0, 0.77, 0.45], fov: 30}} />},
  // 52,1–55,8: kebaikan dilipatgandakan, keburukan tidak
  {dari: 1563, sampai: 1672, isi: (l) => <Langit lama={l} mulai={500} banyak noda k={{a: [0.4, 1.5, 5.5], b: [0.3, 1.7, 5.0], la: [0.2, 2.4, -1], lb: [0.2, 2.8, -1]}} />},
  // 55,8–58,7: menahan diri dari dosa pun berpahala
  {dari: 1672, sampai: 1761, isi: (l) => <Kemah lama={l} mulai={T_PERGI + 10} ikut k={{a: [0, 0, 0], b: [0, 0, 0], la: [0, 0, 0], lb: [0, 0, 0]}} />},
  // 58,7–64,3: penutup — perkemahan malam dari udara, menjauh
  {dari: 1761, sampai: DURASI_3D_46, isi: (l) => <Langit lama={l} mulai={700} k={{a: [8, 6, 8], b: [14, 11, 14], la: [0, 0.8, -3], lb: [0, 0.8, -3]}} />},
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

export const Latar3D46: React.FC = () => (
  <AbsoluteFill style={{background: '#120c08'}}>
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
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,5,0,0.4) 100%)'}} />
  </AbsoluteFill>
);

export const Hadist3D46: React.FC = () => {
  const siap = usePramuatPH();
  if (!siap) return <AbsoluteFill style={{background: '#120c08'}} />;
  return (
    <AbsoluteFill>
      <Latar3D46 />
      <HadistShorts index={45} tanpaLatar />
    </AbsoluteFill>
  );
};

void THREE;
